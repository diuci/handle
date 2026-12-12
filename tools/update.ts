/* eslint-disable no-console */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import c from 'ansis'
import { toZhuyin } from '@hankit/tools'
import { normalizePinyin } from './utils'
import { getWordInfoFromZDict } from './zdict'

const require = createRequire(import.meta.url)
const CONTENT_ROOT = path.resolve(process.env.CONTENT_ROOT || '../chinese-language-k12')
const LEXICON = path.join(CONTENT_ROOT, 'lexicon')
const INBOX = path.join(LEXICON, 'inbox')

function fenced(pathname: string, language: string) {
  const text = fs.readFileSync(pathname, 'utf8')
  const match = new RegExp('```' + language + '\\s*\\n([\\s\\S]*?)\\n```').exec(text)
  if (!match) throw new Error(`缺少 ${language} 内容块：${pathname}`)
  return match[1]
}

function replaceFenced(pathname: string, language: string, value: string) {
  const text = fs.readFileSync(pathname, 'utf8')
  const pattern = new RegExp('(```' + language + '\\s*\\n)[\\s\\S]*?(\\n```)')
  if (!pattern.test(text)) throw new Error(`缺少 ${language} 内容块：${pathname}`)
  fs.writeFileSync(pathname, text.replace(pattern, (_match, start: string, end: string) => start + value + end), 'utf8')
}

function readQueue(name: string) {
  const file = path.join(INBOX, name)
  if (!fs.existsSync(file)) return []
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).map(item => item.trim()).filter(Boolean)
}

function writeQueue(name: string, values: Set<string>) {
  fs.mkdirSync(INBOX, { recursive: true })
  fs.writeFileSync(path.join(INBOX, name), [...values].join('\n'), 'utf8')
}

const polyphones = JSON.parse(fenced(path.join(LEXICON, 'polyphones.md'), 'json')) as Record<string, string>
const idioms = new Set(fenced(path.join(LEXICON, 'idioms.md'), 'text').split(/\r?\n/).map(item => item.trim()).filter(Boolean))
const newOnes = new Set(readQueue('new.txt'))
const unknown = new Set(readQueue('unknown.txt'))

async function getPinyinWeb(word: string) {
  const pinyin = require('pinyin/lib/web-pinyin.js') as typeof import('pinyin')
  return pinyin(word, { style: pinyin.STYLE_TONE2 }).map((item: any) => item[0]).join(' ')
}

async function validPinyin(word: string, value: string) {
  if (!value.match(/^[a-z0-9 ]+$/))
    return console.log(c.red(`[${word}] invalid char`), c.yellow(value))
  if (!value.match(/[0-9]/))
    return console.log(c.red(`[${word}] invalid tone`), c.magenta(value))
  const parts = value.split(/\s+/g)
  if (parts.length !== 4)
    return console.log(c.red(`[${word}] invalid length`), c.blue(parts.length))
  for (const [index, part] of parts.entries()) {
    const match = /^([a-z]+)([0-4])?$/.exec(part)
    if (!match) {
      console.error(c.red(`[${word}] invalid pinyin [${index}]`), c.blue(part), '->', c.green(await getPinyinWeb(word[index])))
      continue
    }
    if (!toZhuyin(match[1]))
      console.error(c.red(`[${word}] invalid pinyin [${index}]`), c.blue(part), '->', c.green(await getPinyinWeb(word[index])))
  }
}

async function getPinyinZDict(word: string) {
  console.log(`\n[${word}] fetching`)
  const data = await getWordInfoFromZDict(word)
  const value = normalizePinyin(data?.pinyin || '')
  console.log(value ? `[${word}] got ${value}` : `[${word}] missed`)
  return value
}

function save() {
  console.log('\n---SAVING CONTENT SOURCE---')
  const sortedPolyphones = Object.fromEntries(Object.entries(polyphones).sort(([a], [b]) => a.localeCompare(b)))
  replaceFenced(path.join(LEXICON, 'polyphones.md'), 'json', JSON.stringify(sortedPolyphones, null, 2))
  replaceFenced(path.join(LEXICON, 'idioms.md'), 'text', [...idioms].sort().join('\n'))
  writeQueue('new.txt', newOnes)
  writeQueue('unknown.txt', unknown)
}

async function run() {
  console.log(newOnes.size, 'new items')
  console.log(Object.keys(polyphones).length, 'polyphones')
  console.log(idioms.size, 'idioms')

  for (const word of Object.keys(polyphones)) {
    if (!polyphones[word]) polyphones[word] = await getPinyinZDict(word)
    const computed = await getPinyinWeb(word)
    if (!polyphones[word] || computed === polyphones[word]) {
      console.log(`\n[${word}] removed from polyphones`)
      delete polyphones[word]
      idioms.add(word)
    } else {
      await validPinyin(word, polyphones[word])
      idioms.delete(word)
    }
  }

  const items = [...newOnes]
  for (const [index, word] of items.entries()) {
    if (!unknown.has(word)) {
      delete polyphones[word]
      const value = await getPinyinZDict(word)
      newOnes.delete(word)
      if (value) {
        const computed = await getPinyinWeb(word)
        if (!value || computed === value) {
          delete polyphones[word]
          idioms.add(word)
        } else {
          console.log(`[${word}] Polyphones! ${computed} -> ${value}`)
          polyphones[word] = value
        }
      } else {
        unknown.add(word)
      }
    }
    if (index && index % 10 === 0) {
      save()
      console.log(`${index + 1} / ${items.length} (${((index + 1) / items.length * 100).toFixed(1)}%)`)
    }
  }

  save()
  if (unknown.size) console.log(unknown.size, 'missed items, please check manually')
  console.log('内容仓 Markdown 已更新；请在内容仓运行 npm run build，再在站点仓运行 npm run sync:lexicon。')
}

run()
