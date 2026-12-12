# 汉兜 · 丢词夺理复刻站

![汉兜](./public/og.png)

**线上地址：[handle.diuci.com](https://handle.diuci.com/)**

汉字版 [Wordle](https://www.powerlanguage.co.uk/wordle/)：每天一个成语，用声母、韵母、声调的颜色提示，十次机会猜出来。

本站在成语之外还有两个玩法：**五言**（五个字的诗句）与**七言**（七个字的诗句），
题目取自[丢词夺理 K12 诗词库](https://github.com/diuci/chinese-language-k12)。页面顶部切换玩法，
也可以用 `?mode=wuyan` / `?mode=qiyan` 直接进入。

本站是 [丢词夺理](https://diuci.com/) 的**非官方复刻**，玩法与词库来自开源项目
[汉兜 Handle](https://github.com/antfu/handle)（© Anthony Fu，MIT）。
许可与署名见 **[NOTICE](./NOTICE)**，上游许可原文见 [LICENSE](./LICENSE)（未作修改）。

请勿剧透。

> **注意**
> 汉兜的答案库至 2023 年 2 月 28 日为止不再更新；之后的题目从过往一年的题目中随机抽取（`seedrandom('day-N')`）。
> 这条机制沿自上游，本站未改，也**不需要**为上线新题。

## 开发

```bash
npm install
npm run dev      # http://localhost:4444
npm run build    # 产物在 dist/
npm run test     # vitest --run
```

需要 Node.js >= 20。包管理用 npm（不是 pnpm）。

加 `?dev=hey` 可以翻看任意一天的题目，用于自测。

## 成语与词库

唯一真源在 [diuci/chinese-language-k12](https://github.com/diuci/chinese-language-k12) 的 `lexicon/`：

- `idioms.md`：成语列表；
- `polyphones.md`：特殊发音；
- `t2s.md`：繁体输入归一词典。

本站只保存派生快照：

```bash
npm run sync:lexicon   # 从 ../chinese-language-k12/data/lexicon.json 同步
npm run check:lexicon  # CI 漂移检查
```

不要直接编辑 `src/data/idioms.txt`、`polyphones.json` 或 `t2s.json`；内容变更应提交到内容仓。

## 五言 / 七言

题目来自内容仓 [diuci/chinese-language-k12](https://github.com/diuci/chinese-language-k12)，
本站只带快照，不带上游仓库：

`bash
npm run sync:poems    # 从本地 ../chinese-language-k12 抽取（--remote 则现拉内容仓）
npm run build:verse   # 拆联 → 去重 → 追加进词库 → 生成钉死读音
npm run audit:verse   # 多音字裁决进度（--report 写报告，--check 供 CI）
npm run check:verse   # 已提交产物的自洽体检，含「历史答案没被动过」
`

规则：十字联拆成两个五言、十四字联拆成两个七言，其它长度跳过；词库**只追加**，
`verse-pool.json` 里的 `frozen` 前缀哈希一变就拒绝构建——昨天的答案今天不会变。
答案的读音走 `verse-readings.json`（人工裁决过的多音字），不走运行时字典。
细节见 [src/data/README.md](./src/data/README.md)。

## 技术栈

- [Vue 3](https://v3.vuejs.org/) + [Vite](https://vitejs.dev/)
- [UnoCSS](https://unocss.dev/)（`presetWind3`，dark 走 class）
- [VueUse](https://vueuse.org/)
- 骨架沿自 [Vitesse Lite](https://github.com/antfu/vitesse-lite)
- 视觉语言与 [diuci.com](https://diuci.com/) / [k12.diuci.com](https://k12.diuci.com/) 共用一套

## 许可

- 上游代码：[MIT](./LICENSE) © 2021-PRESENT [Anthony Fu](https://github.com/antfu)
- 本站的改动与站点内容：同样按 MIT 分发，署名与来源见 [NOTICE](./NOTICE)
- 五言 / 七言的题目内容：诗文原文属公有领域；选篇编排与注音来自
  [chinese-language-k12](https://github.com/diuci/chinese-language-k12)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权
