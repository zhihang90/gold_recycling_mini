/**
 * 新建原型页面：一次生成页面文件、路由条目、评审状态占位与文档路由登记。
 *
 * 用法：
 *   npm run new:page -- --module=wallet --id=me.wallet.demo --title=示例页面 \
 *     --path=/me/wallet/demo --group="我的 Tab" --section=钱包 \
 *     --audience=individual --page=WalletDemo --doc=wallet --with-state
 *
 * 必填：module / id / title / path / group
 * 可选：section / audience（默认 common）/ page（默认由 id 推导）/ doc / with-state
 *
 * 只负责把“固定改动点”收敛成一条命令；生成后仍需补页面内容与 mock，
 * 最后执行 `npm run verify`。
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const MODULES = join(ROOT, 'src', 'routes', 'modules')
const PAGES = join(ROOT, 'src', 'pages')
const DOCS = join(ROOT, 'docs', 'spec', 'content')

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, ...rest] = arg.replace(/^--/, '').split('=')
    return [key, rest.join('=') || 'true']
  }),
)

const required = ['module', 'id', 'title', 'path', 'group']
const missing = required.filter((key) => !args[key])
if (missing.length) {
  console.error(`缺少参数：${missing.map((k) => `--${k}`).join(' ')}`)
  console.error(
    '示例：npm run new:page -- --module=wallet --id=me.wallet.demo --title=示例页面 --path=/me/wallet/demo --group="我的 Tab"',
  )
  process.exit(1)
}

const moduleFile = join(MODULES, `${args.module}.ts`)
if (!existsSync(moduleFile)) {
  const available = readdirSync(MODULES)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => f.replace(/\.ts$/, ''))
  console.error(`模块不存在：${args.module}。可选：${available.join('、')}`)
  process.exit(1)
}

const moduleSrc = readFileSync(moduleFile, 'utf8')
const routeStart = moduleSrc.indexOf('export const routes')
const routeEnd = moduleSrc.indexOf('] as const satisfies')
if (routeStart < 0 || routeEnd < 0) {
  console.error(`${moduleFile} 未找到 routes 数组，请检查模块结构`)
  process.exit(1)
}
const routeSection = moduleSrc.slice(routeStart, routeEnd)

function escape(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

const id = escape(args.id)
const path = escape(args.path)
if (new RegExp(`id:\\s*'${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`).test(routeSection)) {
  console.error(`路由 id 已存在：${args.id}`)
  process.exit(1)
}
if (routeSection.includes(`path: '${path}'`)) {
  console.error(`路由 path 已存在：${args.path}`)
  process.exit(1)
}

/** 页面组件名：优先 --page，否则取 id 最后一段转 PascalCase */
function pascal(value) {
  return value
    .split(/[.\-_/]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}
const pageName = pascal(args.page || args.id.split('.').pop())
const pageFile = join(PAGES, `${pageName}.tsx`)

if (existsSync(pageFile)) {
  console.error(`页面文件已存在：src/pages/${pageName}.tsx`)
  process.exit(1)
}

const pageTitle = escape(args.title)
writeFileSync(
  pageFile,
  `import { DetailPage } from '@/components'

export function ${pageName}Page() {
  return (
    <DetailPage title="${pageTitle}">
      <p className="p-4 text-body text-muted-foreground">页面内容待补充</p>
    </DetailPage>
  )
}
`,
)

const routeBlock = `  {
    id: '${id}',
    audience: '${escape(args.audience || 'common')}',
    path: '${path}',
    label: '${escape(args.title)}',
    group: '${escape(args.group)}',${args.section ? `\n    section: '${escape(args.section)}',` : ''}
    page: '${pageName}',
  },
`

let nextSrc = moduleSrc.slice(0, routeEnd) + routeBlock + moduleSrc.slice(routeEnd)

if (args['with-state']) {
  const stateBlock = `  '${id}': [
    {
      id: 'state',
      label: '页面状态',
      hint: '补充该页可切换的形态',
      defaultValue: 'auto',
      options: [{ value: 'auto', label: '跟随真实' }],
    },
  ],
`
  const statesMarker = 'export const states: Record<string, ReviewStateGroup[]> = {'
  const statesStart = nextSrc.indexOf(statesMarker)
  if (statesStart >= 0) {
    const insertAt = nextSrc.lastIndexOf('\n}')
    nextSrc = nextSrc.slice(0, insertAt + 1) + stateBlock + nextSrc.slice(insertAt + 1)
  } else {
    nextSrc +=
      `\n/** ${args.module} 模块页面内的评审状态 */\n` + `${statesMarker}\n${stateBlock}}\n`
  }
}

writeFileSync(moduleFile, nextSrc)

let docNote =
  '未登记文档路由：请在对应 docs/spec/content/<module>.md 的 routes.user 下补充 ' + args.path
if (args.doc) {
  const docFile = join(DOCS, `${args.doc}.md`)
  if (!existsSync(docFile)) {
    console.error(`文档不存在：docs/spec/content/${args.doc}.md`)
    process.exit(1)
  }
  const lines = readFileSync(docFile, 'utf8').split('\n')
  const start = lines.findIndex((line) => line.trim() === 'routes.user:')
  if (start < 0) {
    console.error(`docs/spec/content/${args.doc}.md 未找到 routes.user，请手动登记 ${args.path}`)
  } else {
    let end = start + 1
    while (end < lines.length && lines[end].startsWith('  - ')) end++
    if (!lines.slice(start + 1, end).some((line) => line.trim() === `- ${args.path}`)) {
      lines.splice(end, 0, `  - ${args.path}`)
      writeFileSync(docFile, lines.join('\n'))
    }
    docNote = `已登记文档路由：docs/spec/content/${args.doc}.md → ${args.path}`
  }
}

console.log('生成完成：')
console.log(`  页面     src/pages/${pageName}.tsx`)
console.log(`  路由     src/routes/modules/${args.module}.ts（${args.id} → ${args.path}）`)
console.log(
  `  评审状态 ${args['with-state'] ? '已插入占位，请补充选项' : '未创建（需要时加 --with-state）'}`,
)
console.log(`  文档     ${docNote}`)
console.log('下一步：补充页面内容与 mock，然后执行 npm run verify')
