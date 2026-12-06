import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'

/** pickup 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'me.pickupVerify',
    audience: 'enterprise',
    path: '/me/pickup-verify',
    label: '提货核销',
    pageTitle: '提货核销',
    group: '我的 Tab',
    section: '提货核销',
    order: 29,
    page: 'PickupVerify',
    visual: false,
  },

  {
    id: 'me.pickupVerify.scan',
    audience: 'enterprise',
    path: '/me/pickup-verify/scan',
    label: '扫一扫核销',
    pageTitle: '扫一扫',
    group: '我的 Tab',
    section: '提货核销',
    order: 29.1,
    page: 'PickupVerifyScan',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.pickupVerify.result',
    audience: 'enterprise',
    path: '/me/pickup-verify/result',
    label: '核销成功',
    pageTitle: '核销成功',
    group: '我的 Tab',
    section: '提货核销',
    order: 29.2,
    menuPath: '/me/pickup-verify/result?orderId=EO20261118002',
    page: 'PickupVerifyResult',
    visual: false,
    flowStep: true,
  },
] as const satisfies readonly RouteMeta[]

/** pickup 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  'me.pickupVerify': [
    {
      id: 'query',
      label: '查询结果',
      hint: '直接弹出查询结果弹层：未查询到 / 待提货 / 已核销',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '不弹层' },
        { value: 'not-found', label: '未查询到订单' },
        { value: 'pending', label: '待提货订单' },
        { value: 'picked', label: '已核销订单' },
      ],
    },
    {
      id: 'records',
      label: '核销记录',
      hint: '切换记录时间区间，与页面上的筛选联动',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '今天' },
        { value: 'yesterday', label: '昨天' },
        { value: 'week', label: '近7天' },
        { value: 'month', label: '近一个月' },
      ],
    },
  ],
}
