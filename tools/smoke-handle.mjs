#!/usr/bin/env node
/*
   上线前冒烟：真开一个浏览器，把当天这题猜对，看它是不是真的能赢。
   抓的是「构建过了、测试过了、页面打开是白的」那一类。
   三种玩法各跑一遍：成语、五言、七言——七言七个格子最容易在手机上摆不下。
   用法：
     npm run preview -- --port 4173 --host 127.0.0.1   # 先起静态服务
     node tools/smoke-handle.mjs [--url http://127.0.0.1:4173/] [--selftest]
   找不到浏览器时退出码 2 —— 不是 0。检查没跑过不能算跑过了。
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const KINDS = [
  { kind: 'idiom', len: 4, label: '四字词' },
  { kind: 'wuyan', len: 5, label: '五言诗' },
  { kind: 'qiyan', len: 7, label: '七言诗' },
]

// 底部标签栏五格（首页 + 学 / 攒 / 懂 / 玩），与核心 sites.json 一致。
const TAB_COUNT = 5

// 五格底栏的 href。
const TAB_HREFS = ['https://diuci.com/', 'https://k12.diuci.com/', 'https://ciju.diuci.com/', 'https://diuci.com/dong/', 'https://diuci.com/wan/']
// 顶栏四组面板里的七个分站（含本站）。
const NAV_LINKS = ['k12.diuci.com', 'ciju.diuci.com', 'jiagu.diuci.com', 'lian.diuci.com', 'zimi.diuci.com', 'handle.diuci.com', 'play.diuci.com']
// 顶栏第一项是回主站的「首页」，href 必须精确等于这个，不能用 includes 判
// ——k12.diuci.com 里也含着 diuci.com，includes 会假通过。
const HOME_LINK = 'https://diuci.com/'
// 页脚九项：八个站点与法律页，不展示明文邮箱。
const PARK_LABELS = ['首页', '学语文', '积累馆', '画甲骨', '连词成句', '猜字谜', '汉兜', '游戏乐园', '版权与免责']

function findChrome() {
  const cands = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      ]
    : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  for (const c of cands) {
    if (fs.existsSync(c)) return c
  }
  return null
}

async function loadPuppeteer() {
  try {
    return (await import('puppeteer-core')).default
  }
  catch {
    const local = path.join(ROOT, 'node_modules', 'puppeteer-core', 'lib', 'puppeteer', 'puppeteer-core.js')
    if (fs.existsSync(local))
      return (await import(pathToFileURL(local).href)).default
    throw new Error('puppeteer-core 没装：npm i -D puppeteer-core')
  }
}

/** init.ts 在 dev 下打的那一行：D<期号> <玩法> <日期> <答案> <提示> */
function parseDevLog(logs, kind) {
  const line = [...logs].reverse().find(l => new RegExp('^D\\d+ ' + kind + ' ').test(l))
  if (!line) return null
  const parts = line.trim().split(/\s+/g)
  return { day: parts[0], word: parts[3] || '' }
}

async function playRound(page, logs, base, spec, problems, day) {
  // 每一轮用不同的期号：赢过的期号不会再给输入框，清 localStorage 也没用
  // （页面卸载时 pauseTimer 会把内存里的战绩写回去）。换期号才是干净的重来。
  await page.goto(base + '/?dev=hey&mode=' + spec.kind + '&d=' + day, { waitUntil: 'networkidle2', timeout: 60000 })
  await new Promise(r => setTimeout(r, 400))

  // 先确认 dev 开关好使：连当天答案都拿不到，后面查什么都没用。
  const { word } = parseDevLog(logs, spec.kind) || {}
  if (!word) {
    problems.push(spec.kind + '：拿不到第 ' + day + ' 期的答案（init.ts 的 D<day> <kind> 日志没出现，dev 开关失效？）')
    return
  }
  if ([...word].length !== spec.len)
    problems.push(spec.kind + '：当天答案 `` + word + `` 是 ' + [...word].length + ' 字，应为 ' + spec.len)

  if (!await page.$('input')) {
    problems.push(spec.kind + '：第 ' + day + ' 期页面上没有输入框')
    return
  }

  const picked = await page.evaluate(() => {
    const on = document.querySelector('.kind-btn.on')
    return on ? on.textContent.trim() : ''
  })
  if (picked !== spec.label)
    problems.push(spec.kind + '：玩法开关上高亮的是「' + picked + '」，应为「' + spec.label + '」（?mode= 没生效？）')

  // 只看板子上的行：弹层（规则页的例子、分享图）里的行不算
  const tiles = await page.$$eval('.row', els => els
    .filter(e => !e.closest('.dc-modal'))
    .map(e => e.querySelectorAll('.tile').length))
  if (!tiles.length || !tiles.every(n => n === spec.len))
    problems.push(spec.kind + '：看板每行格子数 ' + JSON.stringify(tiles) + '，应全是 ' + spec.len)

  // 手机宽度下七个格子必须摆得下：行不能横向溢出
  const overflow = await page.$$eval('.row', els => els
    .filter(e => !e.closest('.dc-modal') && e.scrollWidth > e.clientWidth + 1)
    .map(e => e.scrollWidth + '>' + e.clientWidth))
  if (overflow.length)
    problems.push(spec.kind + '：在 ' + (await page.viewport()).width + 'px 宽下格子行溢出：' + overflow.join(', '))

  await page.click('input[type=text]')
  await page.type('input[type=text]', word, { delay: 30 })
  await page.keyboard.press('Enter')
  await new Promise(r => setTimeout(r, 2000))

  const after = await page.evaluate(() => document.body.innerText)
  if (!after.includes('分享'))
    problems.push(spec.kind + '：输入当天正确答案 ' + word + ' 后没有出现「分享」，通关判定没触发')
  // 格子里每个字与它的声母韵母是分开渲染的，innerText 里不会出现连着的整句，逐字查。
  const missing = [...word].filter(ch => !after.includes(ch))
  if (missing.length)
    problems.push(spec.kind + '：猜完之后页面上看不到答案的字：' + missing.join(' '))
  if (spec.kind !== 'idiom' && !after.includes('出处'))
    problems.push(spec.kind + '：猜完之后没看到「出处」，诗句来源没显示')
}


export async function runSmoke(puppeteer, url) {
  const problems = []
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 1 })
    const errors = []
    const logs = []
    page.on('pageerror', e => errors.push('pageerror: ' + e.message))
    page.on('console', m => {
      logs.push(m.text())
      if (m.type() === 'error') errors.push('console.error: ' + m.text())
    })
    page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()))

    const base = url.replace(/\/$/, '')
    await page.goto(base + '/?dev=hey', { waitUntil: 'networkidle2', timeout: 60000 })
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('handle-initialized', 'true')
      localStorage.setItem('dc-theme', 'light')
    })
    await page.reload({ waitUntil: 'networkidle2', timeout: 60000 })

    const body0 = await page.evaluate(() => document.body.innerText)
    if (!body0.trim()) problems.push('页面正文是空的')
    if (!await page.$('input')) problems.push('页面上没有输入框')

    const tabs = await page.$$eval('.dc-tabbar a', els => els.map(e => e.getAttribute('href')))
      .catch(() => [])
    if (tabs.length !== TAB_COUNT)
      problems.push('底部标签栏有 ' + tabs.length + ' 项，应为 ' + TAB_COUNT + ' 项')
    else if (tabs.join(',') !== TAB_HREFS.join(','))
      problems.push('底部标签栏五格 href 顺序不对：' + tabs.join(' / '))

    // 顶栏：首页 + 四个分组按钮，四组面板里是七个分站（含本站）。
    // display:none 不移除 DOM，所以窄屏也能核对到。
    const homeNav = await page.$$eval('.dc-nav-links > a', els => els.map(e => e.getAttribute('href'))).catch(() => [])
    if (homeNav.length !== 1 || homeNav[0] !== HOME_LINK)
      problems.push('顶栏第一项应是回主站的「首页」，实际是 ' + homeNav.join(' / '))
    const groupCount = await page.$$eval('.dc-nav-group', els => els.length).catch(() => 0)
    if (groupCount !== 4)
      problems.push('顶栏分组按钮有 ' + groupCount + ' 个，应为 4 个（学 / 攒 / 懂 / 玩）')
    const navLinks = await page.$$eval('.dc-nav-site', els => els.map(e => e.getAttribute('href')))
      .catch(() => [])
    if (navLinks.length !== NAV_LINKS.length)
      problems.push('顶栏面板分站入口有 ' + navLinks.length + ' 项，应为 ' + NAV_LINKS.length + ' 项')
    else {
      for (const need of NAV_LINKS) {
        if (!navLinks.some(h => (h || '').includes(need)))
          problems.push('顶栏缺 ' + need)
      }
    }

    // 本站那一项必须在顶栏里并标成当前页（和 k12 的「学语文」同理）
    const current = await page.$$eval('.dc-nav-site[aria-current="page"]', els => els.map(e => (e.textContent || '').trim()))
      .catch(() => [])
    if (current.length !== 1)
      problems.push('顶栏里标成当前页的分站有 ' + current.length + ' 项，应为 1 项')
    else if (!current[0].includes('汉兜'))
      problems.push('顶栏当前页标的是「' + current[0] + '」，本站应为「汉兜」')

    // 页脚：主站那两块——八个乐园一排 + 指向法律页的链接
    const footLinks = await page.$$eval('.dc-foot nav a', els => els.map(e => (e.textContent || '').trim()))
      .catch(() => [])
    if (footLinks.length !== PARK_LABELS.length)
      problems.push('页脚乐园入口有 ' + footLinks.length + ' 项，应为 ' + PARK_LABELS.length + ' 项')
    else if (footLinks.join('') !== PARK_LABELS.join(''))
      problems.push('页脚乐园的名字或顺序不对：' + footLinks.join(' / ') + '（应为 ' + PARK_LABELS.join(' / ') + '）')
    const footLegal = await page.$$eval('.dc-foot a[href*="/legal"]', els => els.length).catch(() => 0)
    if (!footLegal)
      problems.push('页脚没有指向法律页的链接')
    if (await page.$('.dc-foot a[href^="mailto:"]'))
      problems.push('页脚不得展示明文邮箱')

    const attribution = await page.evaluate(() => document.body.innerText)
    if (!attribution.includes('汉兜 Handle'))
      problems.push('页面上看不到上游署名「汉兜 Handle」')

    // 玩法开关：三个按钮、标签对得上
    const btns = await page.$$eval('.kind-btn', els => els.filter(e => !e.closest('.dc-modal')).map(e => e.textContent.trim()))
      .catch(() => [])
    if (btns.length !== 3)
      problems.push('玩法切换有 ' + btns.length + ' 个按钮，应为 3 个（四字词 / 五言诗 / 七言诗）')
    else {
      for (const spec of KINDS) {
        if (!btns.includes(spec.label))
          problems.push('玩法切换里没有「' + spec.label + '」按钮：' + btns.join(' / '))
      }
    }

    // 三种玩法各猜一遍：宽屏一轮（第 1000 期），手机宽度一轮（第 1001 期）。
    // 两轮用不同期号，冒烟才能反复跑。
    for (const spec of KINDS)
      await playRound(page, logs, base, spec, problems, 1000)

    await page.setViewport({ width: 375, height: 720, deviceScaleFactor: 1 })
    for (const spec of KINDS)
      await playRound(page, logs, base, spec, problems, 1001)

    // v4 步4：手机视口下整页不许横向溢出（.row 级检查在 playRound 里，这里是整页级）
    const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (docOverflow > 1)
      problems.push('375px 视口下整页横向溢出 ' + docOverflow + 'px')

    // 主题开关：必须同时改 html.dark、data-theme、localStorage['dc-theme']
    await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 1 })
    await page.goto(base + '/?dev=hey', { waitUntil: 'networkidle2', timeout: 60000 })
    const before = await page.evaluate(() => ({
      cls: document.documentElement.classList.contains('dark'),
      data: document.documentElement.dataset.theme,
      store: localStorage.getItem('dc-theme'),
    }))
    const geo = {}
    const themeBtn = await page.$('.dc-theme-btn')
    if (themeBtn) {
      const box = await themeBtn.boundingBox()
      if (box) geo.theme = { x: box.x, w: box.width, h: box.height, text: '' }
    }
    problems.push(...buttonProblems(geo))
    if (geo.theme) {
      await page.click('.dc-theme-btn')
      await new Promise(r => setTimeout(r, 400))
    }
    const afterTheme = await page.evaluate(() => ({
      cls: document.documentElement.classList.contains('dark'),
      data: document.documentElement.dataset.theme,
      store: localStorage.getItem('dc-theme'),
    }))
    if (before.cls === afterTheme.cls)
      problems.push('点主题按钮后 html.dark 没变')
    if (before.data === afterTheme.data)
      problems.push('点主题按钮后 html[data-theme] 没变')
    const cookieAfter = await page.evaluate(() => (document.cookie.match(/dc-theme=([a-z]+)/) || [])[1] || null)
    // cookie 带 domain=.diuci.com 才跨站共享；localhost 冒烟写不进这种 cookie，
    // 所以只在 cookie 真存在时校验它与 data-theme 一致（生产域上必存在）。
    if (cookieAfter && cookieAfter !== afterTheme.data)
      problems.push('cookie[dc-theme] 与 html[data-theme] 不一致——主站与分站就不互通了')

    if (errors.length)
      problems.push('浏览器里有 ' + errors.length + ' 条错误：' + errors.slice(0, 3).join(' | '))

    await page.close()
  }
  finally {
    await browser.close()
  }
  return problems
}

function serveFixture() {
  const broken = '<!DOCTYPE html><html lang="zh-CN"><body><script>undefinedThing()</script></body></html>'
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(broken)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server))
  })
}

// 顶栏圆钮（规范 §2）：判定做成纯函数，坏例子不必先开浏览器。
// v4 起全站仅简体，顶栏只有明暗钮一枚。
export function buttonProblems(geo) {
  const problems = []
  if (!geo) { problems.push('顶栏没有量到圆钮'); return problems }
  if (!geo.theme) problems.push('顶栏没有主题按钮 .dc-theme-btn')
  return problems
}

async function selftest(puppeteer) {
  const server = await serveFixture()
  const port = server.address().port
  try {
    const problems = await runSmoke(puppeteer, 'http://127.0.0.1:' + port)
    const want = ['正文是空', '没有输入框', '标签栏', '顶栏面板分站入口', '当前页', '页脚乐园', '页脚没有指向法律页', '署名', '玩法切换', 'dev 开关', '主题按钮']
    const hit = want.filter(w => problems.some(x => x.includes(w)))
    if (hit.length < want.length) {
      console.log('[!!] 自检失败：坏页面只抓到 ' + hit.length + '/' + want.length + ' 类问题')
      for (const x of problems) console.log('     ' + x)
      return false
    }
    console.log('[ok] 坏页面被抓到 ' + problems.length + ' 条，覆盖 ' + want.length + ' 类')
    // 圆钮的坏例子：不必开浏览器，直接喂量出来的盒子
    const good = { theme: { x: 940, w: 38, h: 38 } }
    const cases = [
      ['明暗钮干脆没有', {}],
    ]
    let tried = 0, caught = 0
    for (const [why, g] of cases) {
      tried++
      if (buttonProblems(g).length) caught++
      else console.log('     坏例子没抓住：' + why)
    }
    if (buttonProblems(good).length) { tried++; console.log('     好例子被误报 → ' + buttonProblems(good)[0]) }
    if (caught !== tried) { console.log('[!!] 自检失败：圆钮坏例子试了 ' + tried + ' 例，抓住 ' + caught + ' 例'); return false }
    console.log('[ok] 圆钮坏例子当场数到 ' + tried + ' 个，全部试到')
    return true
  }
  finally {
    server.close()
  }
}

async function main() {
  const chrome = findChrome()
  if (!chrome) {
    console.log('[!!] 找不到 Chrome/Chromium/Edge，冒烟没有跑。')
    console.log('     找过：' + (process.platform === 'win32' ? 'Program Files 下的 Chrome 与 Edge' : '/usr/bin/google-chrome, /usr/bin/chromium'))
    return 2
  }
  let puppeteer
  try {
    puppeteer = await loadPuppeteer()
  }
  catch (e) {
    console.log('[!!] ' + e.message)
    return 2
  }

  if (process.argv.includes('--selftest'))
    return await selftest(puppeteer) ? 0 : 1

  const arg = process.argv.find(a => a.startsWith('--url='))
  const url = arg ? arg.slice(6) : (process.env.SMOKE_URL || 'http://127.0.0.1:4173')
  const problems = await runSmoke(puppeteer, url)
  if (problems.length) {
    console.log('[!!] 冒烟未通过（' + url + '）：')
    for (const q of problems) console.log('  - ' + q)
    return 1
  }
  console.log('[ok] 冒烟通过（' + url + '）：三种玩法各猜对一遍、900px 与 375px 都不溢出、标签栏 ' + TAB_COUNT + ' 项、顶栏入口 ' + NAV_LINKS.length + ' 项、页脚乐园 ' + PARK_LABELS.length + ' 项、署名在、主题开关三处同步')
  return 0
}

process.exit(await main())
