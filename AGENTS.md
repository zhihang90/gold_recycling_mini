# AGENTS.md

`gold_recycling_mini` 的协作规则。只保留长期约束；命令与目录见 `README.md`。

## 1. 项目边界

- 业务：黄金回收（在线估价 → 预约/邮寄 → 检测 → 报价确认 → 结算）。
- 只做 H5 演示原型：不接真实接口、支付与实名，不落真实订单；登录页仅作界面演示。

## 2. 兼容基线

微信内置浏览器（iOS / Android）与 PC 浏览器（≥900px）共用一套布局，设计基准 375。

| 项 | 约定 |
| --- | --- |
| 构建目标 | `es2019 / safari13 / chrome79`，不抬高 |
| `@layer` | 保留 `postcss.config.mjs` 的 cascade-layers 插件 |
| 视口高度 | 只用 `.app-h` / `.app-min-h`，不写 `100vh` / `100dvh` |
| 路由 | 只用 `HashRouter` |
| 服务端 | 不引入 SSR、Service Worker、后端接口 |
| 缓存 | 保留 `index.html` 的 no-cache meta 与 build-stamp |

## 3. 设计与组件复用

- 颜色、字号、圆角、阴影、动效只取 `src/theme/tokens.css`；禁止裸 hex 与任意值（如 `text-[15px]`、`bg-[#fff]`）。
- 业务页与组件只用语义色：`primary / primary-active / primary-soft / primary-border / primary-foreground / destructive / price`；色阶只用于色板样张。
- 字号只用 `text-*` role，不写 px。
- 页面纯白底，分区用卡片 + `ring-border-subtle`；金额、克重、倒计时加 `tabular`。
- 主色只用于行动、选中、关键数字；金色只做信息强调，不作按钮底色。
- **组件库优先**：`src/components/` 已有对应组件时必须复用，禁止在页面重写同功能组件或另起一套样式；现有组件缺能力时，先扩展组件再在页面使用。
- 组件从 `@/components` barrel 统一导入（`import { X } from '@/components'`），禁止页面 / 业务文件深路径直导 `@/components/X`（`eslint no-restricted-imports` 拦截；仅组件库内部文件之间可相对引用）。
- 面向用户的界面按真实业务表达：不出现「演示 / 模拟 / 无需支付」等原型字样，mock 只存在于数据层与代码注释。

## 4. 页面结构

- 一级页 `TabPage`、二级页 `DetailPage`、列表页 `ListPage`；不手拼外层与间距。
- 独立全屏结果页（提交成功 / 失败、完成态等）必须单独在 `src/routes/modules/<域>.ts` 注册路由，不得在流程页内用 `submitted` 之类的状态切换整页；跨页数据写入 sessionStorage 快照，直达 / 刷新时给空态兜底。
- Tab 标签、Tab 顺序与桌面左栏菜单只由 `routes.config.ts` 派生。
- 所有有独立路由的页面都必须出现在桌面左栏菜单中（评审不漏页）；带动态参数的路由用 `menuPath` 指定可用的示例入口；分组按业务流程归类，不把订单、账户混在同一组；同时必须在对应模块文档 `docs/spec/content/<module>.md` 的 front matter `routes` 中登记（`spec:check` 校验，漏登会阻断构建）。
- 依赖前置数据的页面支持 `?demo=<scene>` 直达样例状态（`useDemoScene`），左栏 `menuPath` 直接带上该参数；demo 首屏只读样例，不依赖上一步留下的存储。
- 桌面评审状态：页面内可切换的运行时状态（登录 / 认证 / 空态 / 订单状态 / 弹层态等）与路由**同域登记**在 `src/routes/modules/<域>.ts` 的 `states`（`reviewStates.ts` 只负责合并与少量派生别名），页面用 `useReviewState('route.id')` 读取；仅桌面端生效（手机端回落到组默认值），通过 `rv_<group>` URL 参数与 sessionStorage 驱动，状态间互斥用 `disabledWhen` 声明。新页面有可切换状态时走这套机制，不要在页面内自造状态开关。
- 按钮只用 `Button`（primary / secondary / tertiary / text / danger；lg / md / sm / icon）、`buttonStyles()` 与 `IconButton`；卡片只用 `Card` 的内边距档位；分类 / 筛选用 `Chip`，不用 `Button` 覆写胶囊。
- 订单状态色只在 `src/mocks/<flow>.ts` 定义 tone（`SALES_STATUS_TONE` / `RECYCLE_STATUS_TONE`），展示统一取 `ORDER_STATUS_TONE_CLASS`，胶囊底色 `ORDER_STATUS_BADGE_TONE`、状态图标 `ORDER_STATUS_ICON` 同源，均集中在 `src/lib/statusTone.ts`，页面不另建映射。
- 表单只用 `FormField`、`SelectField`、`PickerSheet`、`ChoiceGroup`、`SwitchField`、`AgreementCheck`、`LocationField`、`PasteRecognizeBox`。
- 吸底 CTA 用 `BottomActionBar`，弹层用 `BottomSheet`，图片用 `MediaVisual` / `Gallery`。
- 新页面按 `docs/workflow/screenshot-to-page.md`：优先执行 `npm run new:page -- --module=<域> --id=<route.id> --title=<标题> --path=<路径> --group=<分组> [--section=<二级分组>] [--doc=<文档模块>] [--with-state]`，一次生成页面、路由、评审状态占位与文档路由登记；生成后补页面内容与 mock。路由与评审状态同写在 `src/routes/modules/<域>.ts`（`manifest.ts` 只汇总，不改）；页面间跳转用 `routePath('route.id')`，不再改 `paths.ts`。
- `?demo=` 场景只允许在 `src/routes/scenarios.ts` 登记，页面用 `useDemoScene('route.id')` 读取；未登记的 key 自动忽略，禁止再在页面里散写 `demo === 'xxx'`。mock 放 `src/mocks/<flow>.ts`，图片地址只放 `src/assets/images.ts`。

## 5. 反模式

- 页面直接写图片 URL、长 mock 数组，或自造按钮/输入框/卡片。
- 页面手写 `<input>` / `<select>` / `<textarea>` 或“标签在上”的字段样式；必须用 `FormField` / `SelectField` / `PickerField`（`ui:check` 拦截，确需原生控件登记白名单）。
- 页面硬编码路由字符串（`navigate('/...')`、`href="/..."`）；必须用 `routePath('route.id')`（`ui:check` 拦截）。
- 用 `submitted` 等状态在同一路由内渲染整页成功页 / 结果页。
- 用 toast 或浏览器弹窗代替页面内状态。
- 为 PC 另写一套布局。
- 为「看起来能跑」删除兼容处理。

## 6. 交付自检

`npm run verify`（typecheck + lint + ui:check + routes:check + **spec:check** + build）、`npm run visual:check`、`npm run verify:full`。

- **文档 ↔ 原型一致性（`spec:check`，硬阻断）**：文档是唯一事实源，任何业务 / 路由 / 状态变更先改 `docs/spec/content/*.md`（front matter `routes` + 正文），再同步原型；禁止「原型先改、文档回头再说」。`spec:check` 在构建前阻断两类漂移：① 文档声明的路由原型不存在；② 原型存在的路由未被任何文档声明（白名单除外）。新增页面必须在对应模块文档登记 `routes`；刻意不写业务文档的页面（登录、style-guide）加入共享脚本 `../scripts/check-spec-sync.mjs` 的 `ALLOWLIST`，不得用白名单掩盖真实漏文档。
- `ui:check` 例外只允许单行 `// ui-allow`；视觉基线变更确认后再 `visual:update`。
- `ui:check` 额外拦截：`Button` 内 `rounded-full` / 金色实底、`bg-gold-800|900`、页面本地 `const *STATUS_TONE`、页面手写表单控件、页面硬编码路由、页面手写“标签在上”字段。
- 产物抽查：`dist/assets/*.css` 中 `@layer` 为 0 次；`dist/index.html` 含 `build-stamp` 与 `?v=`。
- 375 宽无横向溢出，≥900px 显示设备框。
- 每次代码更新后直接发布到固定公网资源，以线上地址作为评审入口；**浏览器验证只在花生壳公网地址进行：先发布，再验证，不启动本地 dev / preview 服务做页面验收**（本地只跑静态检查与构建）。
- 固定资源 ID `1794994157918333951`、固定域名 `https://lxli9w.kicp.fun`，**不得更换域名、不得新建资源、不得用 `--reuse`**（会新建资源并换域名）。发布状态记在 `.trae/hsk-publish/state.json`，凭据只存 `~/.hsk/api_key.json` / `~/.hsk/auth.json`，禁止写入仓库或提交到 Git。具体发布命令、`?cb=` 破缓存、入口哈希核对与公网回归路由清单见项目技能 `.trae/skills/project-verify-publish/SKILL.md`。
