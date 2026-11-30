import { APP_ROUTES, ROUTE_GROUPS, type RouteAudience } from './routes.config'

interface PrototypeMenuItem {
  label: string
  path: string
  /** 角色标签：个人 / 企业 / 公共，用于区分同名页面 */
  audience: RouteAudience
}

/** 左栏二级分组；页面未配置 section 时归入无标题分组 */
interface PrototypeMenuSection {
  title?: string
  items: PrototypeMenuItem[]
}

interface PrototypeMenuGroup {
  title: string
  sections: PrototypeMenuSection[]
}

/**
 * 桌面演示左栏菜单：只从正式路由表生成，不硬编码第二份路径。
 * 三级结构：分组（group）→ 二级分组（section）→ 页面；
 * 组内与段内按 order 排序，所有独立路由都展示，空分组自动隐藏。
 *
 * 弹层状态（SHEET_STATES）统一收进页面评审状态面板，不再单独成卡。
 */

/**
 * 特殊入口映射：一条 manifest route 展开成多个侧栏入口。
 * 目前空着——购买订单 / 回收订单已分别挂到各自业务组，不再从公共模块统一展开。
 */
const MENU_ITEMS_BY_PATH: Record<string, PrototypeMenuItem[]> = {}

export const PROTOTYPE_MENU: PrototypeMenuGroup[] = ROUTE_GROUPS.map((title) => {
  const sections: PrototypeMenuSection[] = []

  APP_ROUTES.filter((route) => route.group === title && !route.hidden)
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
    .forEach((route) => {
      const section = sections.find((item) => item.title === route.section)
      const entries = MENU_ITEMS_BY_PATH[route.path] ?? [
        { label: route.label, path: route.menuPath ?? route.path, audience: route.audience },
      ]

      if (section) {
        section.items.push(...entries)
      } else {
        sections.push({ title: route.section, items: [...entries] })
      }
    })

  return { title, sections }
}).filter((group) => group.sections.length > 0)
