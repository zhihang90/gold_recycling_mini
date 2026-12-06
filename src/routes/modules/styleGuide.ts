import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'
import { SHEET_STATES } from '../sheetStates'

/** styleGuide 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'guide.states',
    audience: 'common',
    path: '/style-guide/states',
    label: '弹层状态总览',
    pageTitle: '弹层状态总览',
    group: '公共组件库',
    order: 9,
    page: 'style-guide/States',
    visual: false,
  },

  {
    id: 'guide.common',
    audience: 'common',
    path: '/style-guide/common',
    label: '公共组件',
    group: '公共组件库',
    order: 10,
    page: 'style-guide/Common',
  },

  {
    id: 'guide.form',
    audience: 'common',
    path: '/style-guide/form',
    label: '表单组件',
    group: '公共组件库',
    order: 11,
    page: 'style-guide/Form',
  },

  {
    id: 'guide.feedback',
    audience: 'common',
    path: '/style-guide/feedback',
    label: '反馈组件',
    group: '公共组件库',
    order: 12,
    page: 'style-guide/Feedback',
  },

  {
    id: 'guide.display',
    audience: 'common',
    path: '/style-guide/display',
    label: '展示组件',
    group: '公共组件库',
    order: 13,
    page: 'style-guide/Display',
    visual: false,
  },

  {
    id: 'guide.quote',
    audience: 'common',
    path: '/style-guide/quote',
    label: '报价与估价',
    group: '公共组件库',
    order: 20,
    page: 'style-guide/Quote',
    visual: false,
  },

  {
    id: 'guide.assay',
    audience: 'common',
    path: '/style-guide/assay',
    label: '检测与合规',
    group: '公共组件库',
    order: 21,
    page: 'style-guide/Assay',
    visual: false,
  },

  {
    id: 'guide.order',
    audience: 'common',
    path: '/style-guide/order',
    label: '订单与状态',
    group: '公共组件库',
    order: 22,
    page: 'style-guide/Order',
    visual: false,
  },

  {
    id: 'guide.trade',
    audience: 'common',
    path: '/style-guide/trade',
    label: '交易与收货',
    group: '公共组件库',
    order: 23,
    page: 'style-guide/Trade',
    visual: false,
  },
] as const satisfies readonly RouteMeta[]

/** styleGuide 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  quote: [
    {
      id: 'input',
      label: '估价输入',
      hint: '影响估价卡折叠 / 展开与预估金额',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '未输入' },
        { value: 'filled', label: '已填 20 克' },
      ],
    },
    {
      id: 'docs',
      label: '前置资料',
      hint: '影响寄件地址与收款方式两行',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '都未选' },
        { value: 'ready', label: '已选地址与收款' },
      ],
    },
    {
      id: 'agreed',
      label: '协议勾选',
      hint: '影响吸底栏协议状态',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'yes', label: '已勾选' },
        { value: 'no', label: '未勾选' },
      ],
    },
    {
      id: 'sheet',
      label: '多状态弹层',
      hint: '点击直达对应弹层状态；关闭请点「关闭弹层」或使用弹层内的关闭按钮',
      defaultValue: 'auto',
      options: [
        { value: 'closed', label: '关闭弹层', path: '/quote' },
        ...SHEET_STATES.map((s) => ({
          value: s.id,
          label: `${s.section} · ${s.label}`,
          path: s.menuPath,
        })),
      ],
    },
  ],
}
