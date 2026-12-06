import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'

/** market 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'home',
    audience: 'individual',
    path: '/home',
    label: '首页',
    pageTitle: '金亥投资金',
    group: '首页 Tab',
    section: '首页入口',
    order: 10,
    tab: { label: '首页', icon: 'home', order: 1 },
    page: 'Home',
  },

  {
    id: 'market',
    audience: 'individual',
    path: '/market',
    label: '行情',
    pageTitle: '行情与资讯',
    group: '行情 Tab',
    section: '行情与资讯',
    order: 11,
    tab: { label: '行情', icon: 'chart', order: 2 },
    page: 'Market',
    visual: false,
  },

  {
    id: 'market.enterprise',
    audience: 'enterprise',
    path: '/market-enterprise',
    label: '企业行情',
    pageTitle: '行情与资讯',
    group: '行情 Tab',
    section: '行情与资讯',
    order: 11.1,
    page: 'MarketEnterprise',
    visual: false,
  },

  {
    id: 'market.news',
    audience: 'common',
    path: '/market/news',
    label: '资讯列表',
    pageTitle: '资讯',
    group: '行情 Tab',
    section: '行情与资讯',
    order: 11.2,
    page: 'MarketNewsList',
    visual: false,
  },

  {
    id: 'market.newsDetail',
    audience: 'common',
    path: '/market/news/:newsId',
    label: '资讯详情',
    pageTitle: '资讯详情',
    group: '行情 Tab',
    section: '行情与资讯',
    order: 11.3,
    menuPath: '/market/news/n-20261123015954763800',
    page: 'MarketNewsDetail',
    visual: false,
  },
] as const satisfies readonly RouteMeta[]

/** market 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  market: [
    {
      id: 'phase',
      label: '交易状态',
      hint: '影响顶部交易状态与交易卡买卖按钮',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随时间' },
        { value: 'open', label: '开市' },
        { value: 'closed', label: '休市' },
      ],
    },
    {
      id: 'account',
      label: '登录状态',
      hint: '未登录时点订阅提醒/已订阅会弹出登录引导框',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'guest', label: '未登录' },
        { value: 'member', label: '已登录' },
      ],
    },
    {
      id: 'verify',
      label: '实名状态',
      hint: '已登录未实名时点订阅入口会弹出实名引导框',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '未实名' },
        { value: 'personal', label: '已实名' },
      ],
      disabledWhen: { account: ['guest'] },
      disabledHint: '未登录时没有认证主体，不能设置实名状态',
    },
    {
      id: 'subscription',
      label: '订阅状态',
      hint: '未订阅展示订阅入口；已订阅展示提醒卡；已触发展示触发记录与再次订阅入口',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '未订阅' },
        { value: 'subscribed', label: '已订阅' },
        { value: 'triggered', label: '已触发' },
      ],
      /** 订阅要求已登录且已实名，否则属于矛盾状态 */
      disabledWhen: { account: ['guest'], verify: ['none'] },
      disabledHint: '订阅需要先登录并完成实名，请先调整登录与实名状态',
    },
    {
      id: 'risk',
      label: '风险提示',
      hint: '影响进入行情页时的风险确认弹窗',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'acked', label: '已确认' },
        { value: 'pending', label: '待确认' },
      ],
    },
  ],

  home: [
    {
      id: 'account',
      label: '登录状态',
      hint: '影响「我的购金」卡片展示：未登录不显示',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'guest', label: '未登录' },
        { value: 'member', label: '已登录' },
      ],
    },
  ],
}
