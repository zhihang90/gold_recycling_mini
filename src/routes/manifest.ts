/** 桌面演示菜单的顶层分组，同时决定左栏卡片顺序 */
export const ROUTE_GROUPS = [
  '登录与协议',
  '我的 Tab',
  '首页 Tab',
  '行情 Tab',
  '买金与购物车 Tab',
  '公共组件库',
] as const

export type RouteGroup = (typeof ROUTE_GROUPS)[number]

/** 页面服务的用户角色：个人 / 企业 / 公共（两种角色共用同一个页面） */
export type RouteAudience = 'individual' | 'enterprise' | 'common'

export const ROUTE_AUDIENCE_LABEL: Record<RouteAudience, string> = {
  individual: '个人',
  enterprise: '企业',
  common: '公共',
}

/** 底部 Tab 图标名：在这里只存字符串，真正的图标组件由 routes.config 映射 */
export type TabIconName = 'home' | 'chart' | 'gold' | 'cart' | 'user'

export interface TabMeta {
  label: string
  icon: TabIconName
  order: number
}

/**
 * 路由清单：路径与页面元数据的唯一来源。
 * 新增页面只需在这里加一条记录并新建页面；路由注册、左栏菜单、底部 Tab、视觉基线自动派生。
 */
export interface RouteMeta {
  /** 唯一标识，用点分层级；默认也用作视觉基线文件名（点转横线） */
  id: string
  path: string
  /**
   * 页面服务的角色：个人 / 企业 / 公共。
   * 同名但角色不同的页面是两条独立路由，用该字段区分，避免菜单与入口混淆。
   */
  audience: RouteAudience
  /** 桌面左栏展示用的名称 */
  label: string
  /** 页面自身标题（浏览器标题用它）；缺省回落到 label */
  pageTitle?: string
  group: RouteGroup
  /** 左栏二级分组；缺省时页面直接挂在顶层分组下 */
  section?: string
  /** 左栏排序，越小越靠前；缺省排在组尾 */
  order?: number
  /** 左栏演示入口；带动态参数的页面填一个可用的示例路径，缺省用 path */
  menuPath?: string
  /** 底部 Tab 元数据；有 tab 的就是一级页 */
  tab?: TabMeta
  /**
   * src/pages 下的模块路径（不含扩展名）。
   * 业务页约定导出「文件名 + Page」，组件库页约定导出「文件名 + GuidePage」。
   */
  page: string
  /** 视觉基线文件名；缺省由 id 生成。基线已存在时不要随意改动 */
  shot?: string
  /** 是否参与视觉回归；缺省参与。依赖交互状态、首屏不稳定的页面设为 false */
  visual?: boolean
  /** 视觉回归时追加的查询串，用于通过 ?demo= 直达确定性演示状态 */
  visualQuery?: string
  /** 路由存在但从演示菜单隐藏（如从列表进入的真实详情页） */
  hidden?: boolean
  /** 依赖前置流程状态的步骤页：左栏通过 menuPath 提供可独立评审的示例入口 */
  flowStep?: boolean
}

import { routes as tradeRoutes } from './modules/trade'
import { routes as marketRoutes } from './modules/market'
import { routes as authRoutes } from './modules/auth'
import { routes as pickupRoutes } from './modules/pickup'
import { routes as meRoutes } from './modules/me'
import { routes as walletRoutes } from './modules/wallet'
import { routes as kycRoutes } from './modules/kyc'
import { routes as accountsRoutes } from './modules/accounts'
import { routes as supportRoutes } from './modules/support'
import { routes as styleGuideRoutes } from './modules/styleGuide'

const ROUTE_DEFINITIONS = [
  ...tradeRoutes,
  ...marketRoutes,
  ...authRoutes,
  ...pickupRoutes,
  ...meRoutes,
  ...walletRoutes,
  ...kycRoutes,
  ...accountsRoutes,
  ...supportRoutes,
  ...styleGuideRoutes,
] as const satisfies readonly RouteMeta[]

export type RouteId = (typeof ROUTE_DEFINITIONS)[number]['id']

/** 对消费方暴露完整元数据类型，避免可选字段在字面量联合类型上不可访问。 */
export const ROUTE_MANIFEST: readonly RouteMeta[] = ROUTE_DEFINITIONS

/**
 * 路由级默认返回目标：页面未显式传 onBack 时，PageHeader 按这里返回。
 * 用固定业务父页面代替 navigate(-1)，避免直接进入页面 / WebView 中退到站外，
 * 也避免企业页面回跳到个人页面。未列出的路由按 audience 回到对应首页。
 */
const ROUTE_BACK_TARGETS: Partial<Record<RouteId, RouteId>> = {
  // 投资金销售（个人）
  'buy.detail': 'buy',
  checkout: 'buy',
  'checkout.success': 'orders',
  'orders.detail': 'orders',
  'orders.buy.afterSaleApply': 'orders',
  'orders.buy.afterSaleDetail': 'orders',
  'orders.buy.entry': 'me',

  // 投资金销售（企业）
  'buy.enterprise.checkout': 'buy.enterprise',
  'buy.enterprise.success': 'orders.enterprise',
  'buy.enterprise.agreement': 'buy.enterprise',
  'orders.enterprise': 'buy.enterprise',
  'orders.enterprise.detail': 'orders.enterprise',

  // 公共模块
  'market.news': 'market',
  'market.newsDetail': 'market.news',
  login: 'home',
  'login.agreement.service': 'login',
  'login.agreement.privacy': 'login',
  orders: 'me',
  messages: 'me',
  'messages.detail': 'messages',
  'me.profile': 'me',
  'me.about': 'me',
  'me.memberLevel': 'me',

  // 发票
  'me.invoices': 'me',
  'me.invoices.detail': 'me.invoices',
  'me.invoices.apply': 'me.invoices',

  // 钱包
  'me.wallet': 'me',
  'me.wallet.open': 'me',
  'me.wallet.open.identity': 'me.wallet.open',
  'me.wallet.open.bank': 'me.wallet.open.identity',
  'me.wallet.open.signing': 'me.wallet.open.bank',
  'me.wallet.open.agreement': 'me.wallet.open.signing',
  'me.wallet.open.face': 'me.wallet.open.agreement',
  'me.wallet.open.result': 'me',
  'me.wallet.open.notice': 'me.wallet.open',
  'me.wallet.open.accountAgreement': 'me.wallet.open.agreement',
  'me.gold': 'me',
  'me.recharge': 'me.wallet',
  'me.withdraw': 'me.wallet',
  'me.recharge.detail': 'me.wallet',
  'me.withdraw.detail': 'me.wallet',

  // 认证
  'me.auth.type': 'me',
  'me.auth': 'me',
  'me.authFace': 'me.auth',
  'me.auth.esign': 'me.authFace',
  'me.auth.detail': 'me',
  'me.enterprise': 'me',
  /** hub 会自动跳到第一个未完成步骤，返回必须回「我的」避免来回弹跳 */
  'me.enterprise.base-info': 'me',
  'me.enterprise.bank': 'me.enterprise.base-info',
  'me.enterprise.bankVerify': 'me.enterprise.bank',
  'me.enterprise.status': 'me',
  'me.enterprise.detail': 'me',
  'me.agreement.enterprise.customer': 'me.enterprise.base-info',
  'me.agreement.enterprise.aml': 'me.enterprise.base-info',
  'me.agreement.enterprise.privacy': 'me.enterprise.base-info',

  // 提货核销
  'me.pickupVerify': 'me',
  'me.pickupVerify.scan': 'me.pickupVerify',
  'me.pickupVerify.result': 'me.pickupVerify',

  // 收款账户 / 地址 / 客服
  'me.accounts': 'me',
  'me.accountForm': 'me.accounts',
  'ship.addresses': 'me',
  'ship.addressForm': 'ship.addresses',
  'support.home': 'me',
  'support.chat': 'support.home',
  'support.feedback': 'support.home',
  'support.rate': 'support.home',
}

/** 未登记返回目标时的角色兜底首页 */
const AUDIENCE_HOME: Record<RouteAudience, RouteId> = {
  enterprise: 'market.enterprise',
  individual: 'home',
  common: 'me',
}

/** 解析路由的默认返回目标 */
export function routeBackTarget(route: Pick<RouteMeta, 'id' | 'audience'>): RouteId {
  return ROUTE_BACK_TARGETS[route.id as RouteId] ?? AUDIENCE_HOME[route.audience]
}

/** 按路径匹配路由清单（动态段按通配），供返回逻辑复用 */
export function matchManifestRoute(pathname: string): RouteMeta | undefined {
  return (
    ROUTE_MANIFEST.find((route) => route.path === pathname) ??
    ROUTE_MANIFEST.find((route) =>
      new RegExp(`^${route.path.replace(/:[^/]+/g, '[^/]+')}$`).test(pathname),
    )
  )
}

/** 视觉基线文件名：显式 shot 优先，否则 id 中的点转横线 */
function shotName(route: RouteMeta) {
  return route.shot ?? route.id.replace(/\./g, '-')
}

/** 视觉回归路由表：构建时写入 dist/routes.json，由 scripts/visual.mjs 读取 */
export const SCREENSHOT_ROUTES = ROUTE_MANIFEST.filter((route) => route.visual !== false).map(
  (route) => ({
    name: shotName(route),
    path: route.visualQuery ? `${route.path}?${route.visualQuery}` : route.path,
  }),
)
