# 女菩萨 NVPUSA

把 [nv-pu-sa.pages.dev](https://nv-pu-sa.pages.dev/) 的公开 X 创作者归档，重做成一台本地静态的「手气机」：能翻完整花名册，也能点一下 **今天冲哪个？**，让卡带转到谁，就点 **就冲她了** 去她的 X。

界面采用受 [TrueJPEG](https://truejpeg.com/) 启发的「暗房点阵联系表」方向：炭黑底色（`#111110`）、浮起硬件窗口（`#161615`）、点阵展示字标、3×3 像素状态 LED、精密刻度标尺、点线引导参数表与网点渐变按钮；交互保留「定池子 → 摇 → 换一个 / 回看 / 往前 → 确认」完整闭环。

| 桌面端首页 | 手机端抽选结果 |
| --- | --- |
| ![桌面端首页](docs/preview-desktop.png) | <img src="docs/preview-mobile.png" width="300" alt="手机端抽选结果"> |

## 已实现

- **完整归档**：1,191 位创作者，948 位在线、327 位蓝标、243 位赛博坟场；头像、封面、简介、关注者、人气与归档日期全部随项目静态发布。
- **今天冲哪个？**：首屏按钮、顶部按钮、花名册入口、键盘 `R` 都能开摇；约 1.5 秒快速翻牌后落定一张档案卡。
- **定池子再摇**：全部在线 / 蓝标 / 50万+ / 10–50万 / 10万以下；再叠一个昵称、账号或简介关键词；空池会拦截并提示。
- **结果操作**：**就冲她了** 直接打开对应 X 主页；**换一个** 重摇且不连续重复；**回看 / 往前 / 今晚翻过** 支持在本次结果之间来回看。
- **手机摇一摇**：触屏设备支持 `devicemotion` 加速度检测；iOS 会提示授权体感权限；一次晃动只触发一次，避免连摇。
- **档案花名册**：24 位一页加载更多，搜索（`/`）、在线/人气/蓝标/50万+/10万+/最近归档/赛博坟场筛选、六种排序、完整档案弹层、X 外链。
- **空封面也有脸**：无封面或图片失败时生成本地暗房点阵首字母海报，不出现破图。
- **可访问性**：原生 `dialog` 焦点圈定、Esc 关闭、可见焦点环、`aria-live` 抽选播报、触屏目标 ≥42px、支持 `prefers-reduced-motion`（直接落定 + 停止跑马灯）。
- **本地优先**：数据、图片、字体都在本地静态资源中；没有后端，没有远程图片依赖。

## 本地运行

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # 产物在 dist/
npm run preview      # 预览 dist，默认 http://127.0.0.1:4173
```

需要 Node 20.19+ 或 22.12+（开发时使用 Node 24）。当前项目使用 Vite 8 + React 19 + TypeScript。

## 测试

```bash
npm test             # Vitest：17 个单元/数据完整性测试
npm run test:e2e     # Playwright：桌面 + 移动端 7 条端到端流程
```

端到端测试使用本机已安装的 Google Chrome（Playwright `channel: 'chrome'`），预览服务由测试配置自动启动。覆盖：完整档案加载与筛选、详情弹层、摇一摇到 X 跳转、回看/往前、蓝标池、关键词空池、键盘 `R`/`/`/Esc、减少动态效果、移动端首屏 CTA 可见与无横向溢出。

## 刷新归档

源站首页当前的 `/data/archive.json` 只是开源示例；完整数据在它公开的 CDN 归档地址。项目已把这两个地址做成可覆盖环境变量：

```bash
npm run sync:archive
# 或指定自己的镜像：
NVPUSA_SOURCE_ARCHIVE="https://your-archive.example/data/archive.json" \
NVPUSA_SOURCE_MEDIA="https://your-media.example" \
npm run sync:archive
npm run build
```

同步脚本只下载缺失的媒体，并重写 `public/data/creators.json` 与 `public/data/meta.json`；状态为 `is_suspended = 1/2` 的账号只进入赛博坟场，不会进入抽选池。

## 数据与目录

```text
nvpusa/
├── public/
│   ├── data/creators.json      # 归一化后的 1,191 条档案（约 0.6 MB）
│   ├── data/meta.json          # 快照统计
│   ├── media/avatars/          # 1,183 个头像
│   └── media/covers/           # 972 张封面
├── scripts/sync-archive.mjs    # 归档 + 媒体同步脚本
├── src/
│   ├── components/             # Hero / Archive / PickDeck / CreatorModal 等
│   ├── lib/archive.ts          # 筛选、排序、候选池、随机、每日样本
│   ├── lib/shake.ts            # 独立可测的摇一摇检测器
│   ├── App.tsx                 # 抽选状态机与弹层编排
│   └── styles.css              # 设计令牌 + 响应式样式
├── tests/app.spec.ts           # Playwright 端到端
├── PRODUCT.md                  # 产品定位与原则
└── DESIGN.md                   # 视觉系统
```

数据快照时间：**2026-12-21**（来自源站公开归档；页面底部也有标注）。

## 快捷键

| 键 | 作用 |
| --- | --- |
| `/` | 聚焦花名册搜索框 |
| `R` | 打开「今天冲哪个？」；已在结果页时再摇一个 |
| `Esc` | 关闭手气现场或档案弹层 |

## 部署

`npm run build` 后把 `dist/` 整个目录上传到任意静态托管即可（Cloudflare Pages、Netlify、GitHub Pages、Vercel 等）。项目使用相对 `base: './'`，放在子路径也能正常取到数据、媒体和字体；`public/.nojekyll` 已为 GitHub Pages 准备好。

## 说明

- 本站是公开资料的静态归档与随机索引。头像、封面与简介的版权归原作者，点击外链会跳转至 X；归档状态为快照，不代表实时账号状态。
- 页面面向 18 岁以上成年用户；随机池默认只包含快照中在线的账号。
- 源数据里 `clicks = 0` 是原始归档的实际值，不代表无效；人气榜只展示 `clicks > 0` 的 335 位。
