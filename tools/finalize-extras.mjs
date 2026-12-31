// 汉兜静态扩展页（2026-12-25，第三轮 UI 归一）
// 生成 dist/cards/index.html、dist/packs/index.html 与 dist/404.html：
// 统一走 diuci-core 的 renderStandalonePage / renderNotFoundPage，
// 带全站顶栏、页脚、移动底栏、主题与大字模式；不再手写 :root 与主题脚本（旧 public/cards、public/packs 已删除）。
// 在 `vite build` 之后运行（public/vendor 已被 vite 复制到 dist/vendor）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderStandalonePage, renderNotFoundPage } from '../vendor/diuci-core/render/static.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const ORIGIN = 'https://handle.diuci.com'
const CORE = '/vendor/diuci-core'
const stylesheets = [`${CORE}/styles/tokens.css`, `${CORE}/styles/chrome.css`, `${CORE}/styles/ui.css`]
const scripts = [`<script type="module">import { mountChrome } from "${CORE}/runtime/navigation.mjs"; mountChrome()</script>`]
const favicon = '/favicon.svg'

if (!fs.existsSync(path.join(DIST, 'vendor', 'diuci-core', 'render', 'static.mjs'))) {
  console.error('[!!] dist/vendor/diuci-core 不存在：先运行 vite build')
  process.exit(1)
}

const cardsStyle = `<style>
.hc-page{max-width:1080px}
.hc-head{max-width:760px;margin-left:0}
.hc-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:2px 0 10px}
.hc-tabs{display:flex;gap:8px;flex-wrap:wrap}
.hc-tab{min-height:46px;padding:0 20px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-family:var(--round);font-size:15px;cursor:pointer;transition:border-color .18s,color .18s,background-color .18s}
.hc-tab:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.hc-tab[aria-selected="true"]{background:var(--cinnabar);border-color:var(--cinnabar);color:var(--on-accent)}
.hc-search{flex:1;min-width:200px;min-height:46px;padding:8px 18px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);font-size:16px}
.hc-search:focus{outline:2px solid var(--cinnabar);outline-offset:1px;border-color:var(--cinnabar)}
.hc-count{color:var(--ink-soft);font-size:14.5px;margin:0 0 12px}
.hc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.hc-card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px 18px 16px;box-shadow:var(--shadow);transition:transform .15s ease,border-color .15s ease}
.hc-card:hover{transform:translateY(-2px);border-color:var(--cinnabar)}
.hc-card h2{font-family:var(--round);font-size:23px;font-weight:400;line-height:1.3;margin:0 0 4px;letter-spacing:.03em;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.hc-tag{display:inline-block;font-family:var(--sans);font-size:12.5px;line-height:1.5;color:var(--celadon);border:1px solid currentColor;border-radius:999px;padding:0 9px}
.hc-py{color:var(--ink-soft);font-family:ui-monospace,Consolas,monospace;font-size:14.5px;margin-bottom:4px}
.hc-card p{margin:4px 0 0;font-size:15px;line-height:1.75;color:var(--ink-soft)}
.hc-more{display:block;margin:24px auto 0}
@media(max-width:640px){.hc-grid{grid-template-columns:1fr}.hc-tab{min-height:44px;padding:0 16px}}
</style>`

const cardsMain = `<section class="dc-container dc-page-in hc-page">
  <header class="dc-content-head hc-head">
    <span class="dc-kicker">汉兜 · 字词卡</span>
    <h1>字词卡</h1>
    <p class="dc-deck">精选真正有多个读音的多音字卡，以及容易看混的形近字卡。多音字卡逐张核校读音、给出常见读音对照；形近字卡写清两字部件差别，不写套话。</p>
  </header>
  <div class="hc-toolbar">
    <div class="hc-tabs" role="tablist" aria-label="字词卡类型">
      <button class="hc-tab" role="tab" aria-selected="true" id="tab-py" type="button">多音字卡</button>
      <button class="hc-tab" role="tab" aria-selected="false" id="tab-xj" type="button">形近字卡</button>
    </div>
    <input class="hc-search" type="search" id="q" placeholder="搜索字词、拼音或提示…" aria-label="搜索字词卡">
  </div>
  <p class="hc-count" id="count"></p>
  <div class="hc-grid" id="grid"></div>
  <button class="dc-button hc-more" id="more" type="button" hidden>显示更多</button>
</section>`

const cardsScript = `<script>
let data = null, tab = 'py', limit = 60, q = '';
const grid = document.getElementById('grid'), count = document.getElementById('count'), more = document.getElementById('more'), search = document.getElementById('q');
function esc(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function items(){
  if(!data) return [];
  const list = tab === 'py' ? data.polyphoneCards : data.shapeCards;
  const k = q.trim().toLowerCase();
  if(!k) return list;
  return list.filter(x => JSON.stringify(x).toLowerCase().includes(k));
}
function render(){
  const list = items(), show = list.slice(0, limit);
  count.textContent = '共 ' + list.length + ' 张' + (list.length > show.length ? '，已显示前 ' + show.length + ' 张' : '');
  grid.innerHTML = show.map(x => tab === 'py'
    ? '<article class="hc-card"><h2>' + esc(x.phrase) + '<span class="hc-tag">' + esc(x.char) + '</span></h2><div class="hc-py">' + esc(x.pinyin) + '</div><p>' + esc(x.note) + '</p></article>'
    : '<article class="hc-card"><h2>' + esc(x.title) + '</h2><div class="hc-py">' + esc(x.structure) + '</div><p>' + esc(x.tip) + '</p></article>'
  ).join('');
  more.hidden = list.length <= show.length;
}
function setTab(t){tab=t;limit=60;document.getElementById('tab-py').setAttribute('aria-selected',t==='py');document.getElementById('tab-xj').setAttribute('aria-selected',t==='xj');render()}
document.getElementById('tab-py').addEventListener('click',()=>setTab('py'));
document.getElementById('tab-xj').addEventListener('click',()=>setTab('xj'));
search.addEventListener('input',()=>{q=search.value;limit=60;render()});
more.addEventListener('click',()=>{limit+=100;render()});
fetch('/hanzi-cards.json').then(r=>r.json()).then(d=>{data=d;document.getElementById('tab-py').textContent='多音字卡 '+d.polyphoneCards.length;document.getElementById('tab-xj').textContent='形近字卡 '+d.shapeCards.length;render()}).catch(()=>{grid.innerHTML='<p>字词卡加载失败，请刷新重试。</p>'});
</script>`

const packsStyle = `<style>
.pk-page{max-width:1080px}
.pk-head{max-width:760px;margin-left:0}
.pk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.pk-card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px 18px 16px;box-shadow:var(--shadow)}
.pk-card h2{font-family:var(--round);font-weight:400;font-size:23px;line-height:1.3;margin:0 0 10px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.pk-card h2 small{font-family:var(--sans);font-size:13.5px;color:var(--ink-soft);font-weight:400}
.pk-words{display:flex;flex-wrap:wrap;gap:8px}
.pk-w{font-family:var(--serif);font-size:15.5px;line-height:1.5;border:1px solid var(--line);border-radius:999px;padding:4px 13px;background:var(--surface-hi)}
.pk-more{margin:22px 0 0;font-size:15px}
@media(max-width:640px){.pk-grid{grid-template-columns:1fr}}
</style>`

const packsMain = `<section class="dc-container dc-page-in pk-page">
  <header class="dc-content-head pk-head">
    <span class="dc-kicker">汉兜 · 主题词包</span>
    <h1>主题词包</h1>
    <p class="dc-deck">12 个主题，每个主题 60 条四字成语词形，可用于猜字、分类积累与主题练习。</p>
    <p class="dc-meta"><a href="/cards/">字词卡 →</a></p>
  </header>
  <div class="pk-grid" id="packs"><p>加载中…</p></div>
</section>`

const packsScript = `<script>
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
fetch('/word-packs.json').then(r => r.json()).then(d => {
  document.getElementById('packs').innerHTML = d.packs.map(p => '<section class="pk-card"><h2>' + esc(p.name) + '<small>' + p.count + ' 词</small></h2><div class="pk-words">' + p.words.map(w => '<span class="pk-w">' + esc(w) + '</span>').join('') + '</div></section>').join('');
}).catch(() => { document.getElementById('packs').textContent = '主题词包加载失败，请刷新重试。'; });
</script>`

function write(rel, html) {
  const file = path.join(DIST, rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
  console.log(`[handle] ${rel} ${html.length} 字节`)
}

write('cards/index.html', renderStandalonePage({
  title: '字词卡 · 汉兜 | 丢词夺理',
  description: '汉兜字词卡：精选多音字卡与形近易错字卡，附读音对照、词例与逐条部件辨析提示。',
  canonical: `${ORIGIN}/cards/`,
  type: 'article',
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '汉兜 · 字词卡', url: `${ORIGIN}/cards/`, inLanguage: 'zh-CN', isPartOf: { '@type': 'WebSite', name: '丢词夺理', url: 'https://diuci.com/' } },
  currentSite: 'handle',
  headHtml: cardsStyle,
  mainClass: 'handle-cards',
  mainHtml: cardsMain,
  stylesheets,
  scripts: [...scripts, cardsScript],
  favicon
}))

write('packs/index.html', renderStandalonePage({
  title: '主题词包 · 汉兜 | 丢词夺理',
  description: '汉兜 12 个主题成语词包：季节、颜色、数字、动物、山水、人物、情感、学习、言行、器物、美食、天气。',
  canonical: `${ORIGIN}/packs/`,
  type: 'article',
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '汉兜 · 主题词包', url: `${ORIGIN}/packs/`, inLanguage: 'zh-CN', isPartOf: { '@type': 'WebSite', name: '丢词夺理', url: 'https://diuci.com/' } },
  currentSite: 'handle',
  headHtml: packsStyle,
  mainClass: 'handle-packs',
  mainHtml: packsMain,
  stylesheets,
  scripts: [...scripts, packsScript],
  favicon
}))

write('404.html', renderNotFoundPage({
  currentSite: 'handle',
  title: '这页还没收好',
  description: '链接可能写错了，或者内容已经搬家。可以从下面几个入口继续逛，也可以直接搜索。',
  canonical: `${ORIGIN}/404.html`,
  homeHref: `${ORIGIN}/`,
  extraLinks: [
    { href: 'https://k12.diuci.com/', label: '学语文 · 古诗文' },
    { href: 'https://ciju.diuci.com/', label: '积累馆 · 好词好句' },
    { href: 'https://jiagu.diuci.com/', label: '画甲骨 · 字源故事' },
    { href: 'https://play.diuci.com/', label: '游戏乐园' }
  ],
  stylesheets,
  scripts,
  favicon
}))
console.log('[handle] 静态扩展页与 404 已生成')