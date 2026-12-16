#!/usr/bin/env node
/**
 * Writes lib/og-titles.json: every docs page's title, the only titles
 * /api/og will draw. The route used to draw any ?title= it was given, and
 * the Node ImageResponse must never see visitor text (GHSA-vcvr-r3jv-pc5j,
 * remote code execution through next/og before Next 16.3.6).
 *
 * Runs as `prebuild`, so every build lists the pages it ships. The file is
 * also committed, so dev and the type check have it without a build.
 *
 * Titles are read the way scripts/generate-llms.mjs reads them: the
 * frontmatter `title:` line, outer quotes stripped. Every page under
 * content/ has one (118 of 118 on 2026-12-16). A page without one falls
 * back to its first heading, and the page itself to 'Advizr Docs', so
 * both are listed too.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = path.join(ROOT, 'content')
const OUT = path.join(ROOT, 'lib', 'og-titles.json')

async function walk(dir) {
  const out = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walk(full)))
    else if (entry.name.endsWith('.mdx')) out.push(full)
  }
  return out
}

function frontmatterTitle(src) {
  const match = src.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return null
  for (const line of match[1].split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i > 0 && line.slice(0, i).trim() === 'title') {
      return line.slice(i + 1).trim().replace(/^["']|["']$/g, '') || null
    }
  }
  return null
}

function firstHeading(src) {
  const m = src.match(/^#\s+(.+)$/m)
  return m ? m[1].trim() : null
}

const titles = new Set(['Advizr Docs'])
for (const file of await walk(CONTENT)) {
  const src = await fs.readFile(file, 'utf8')
  const title = frontmatterTitle(src) || firstHeading(src)
  if (title) titles.add(title)
}

const list = [...titles].sort()
await fs.writeFile(OUT, JSON.stringify(list, null, 2) + '\n')
console.log(`og-titles: ${list.length} titles -> lib/og-titles.json`)
