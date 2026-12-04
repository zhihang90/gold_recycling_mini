/**
 * 弹层状态清单：弹层不单独占路由，用「页面路径 + ?sheet=&state=」直达。
 * 左侧「弹层状态」分组与 /style-guide/states 总览页都从这份清单派生，
 * 新增弹层状态只需要在这里补一条，不涉及路由注册。
 */
interface SheetStateMeta {
  id: string
  /** 左栏与总览页展示的名称 */
  label: string
  /** 左栏二级分组 */
  section: string
  /** 直达链接：页面路径 + sheet/state 查询串 */
  menuPath: string
  /** 所属页面模块（文档索引用，与 manifest 的 page 一致） */
  page: string
  /** 弹层标识，对应页面里的 sheet 参数 */
  sheet: string
  /** 弹层状态，对应 state 参数；缺省为默认态 */
  state?: string
  /** 补充说明，展示在总览页 */
  note?: string
}

export const SHEET_STATES: SheetStateMeta[] = []

/** 按二级分组聚合，供总览页渲染 */
export function groupSheetStates() {
  const sections: { title: string; items: SheetStateMeta[] }[] = []
  SHEET_STATES.forEach((item) => {
    const section = sections.find((entry) => entry.title === item.section)
    if (section) {
      section.items.push(item)
    } else {
      sections.push({ title: item.section, items: [item] })
    }
  })
  return sections
}
