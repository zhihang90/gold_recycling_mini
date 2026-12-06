import { APP_ROUTES, ROUTE_GROUPS, type RouteAudience } from './routes.config'

interface PrototypeMenuItem {
  label: string
  path: string
  /** 角色标签：个人 / 企业 / 公共，用于区分同名页面 */
  audience: RouteAudience
  /** 依赖前置流程状态的步骤页；只作元数据，不限制菜单点击 */
  flowStep?: boolean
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

export const PROTOTYPE_MENU: PrototypeMenuGroup[] = ROUTE_GROUPS.map((title) => {
  const sections: PrototypeMenuSection[] = []

  APP_ROUTES.filter((route) => route.group === title && !route.hidden)
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
    .forEach((route) => {
      const section = sections.find((item) => item.title === route.section)
      const entries: PrototypeMenuItem[] = [
        {
          label: route.label,
          path: route.menuPath ?? route.path,
          audience: route.audience,
          flowStep: route.flowStep,
        },
      ]

      if (section) {
        section.items.push(...entries)
      } else {
        sections.push({ title: route.section, items: [...entries] })
      }
    })

  return { title, sections }
}).filter((group) => group.sections.length > 0)
