import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'

/** support 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'support.home',
    audience: 'common',
    path: '/support',
    label: '客服首页',
    pageTitle: '在线客服',
    group: '首页 Tab',
    section: '在线客服',
    order: 20,
    page: 'SupportHome',
    visual: false,
  },

  {
    id: 'support.chat',
    audience: 'common',
    path: '/support/chat',
    label: '在线会话',
    pageTitle: '在线客服',
    group: '首页 Tab',
    section: '在线客服',
    order: 20,
    menuPath: '/support/chat?demo=chat',
    page: 'SupportChat',
    visual: false,
  },

  {
    id: 'support.feedback',
    audience: 'common',
    path: '/support/feedback',
    label: '投诉与建议',
    pageTitle: '投诉与建议',
    group: '首页 Tab',
    section: '在线客服',
    order: 20,
    page: 'SupportFeedback',
    visual: false,
  },

  {
    id: 'support.rate',
    audience: 'common',
    path: '/support/rate',
    label: '会话评价',
    pageTitle: '服务评价',
    group: '首页 Tab',
    section: '在线客服',
    order: 20,
    menuPath: '/support/rate?demo=rate',
    page: 'SupportRate',
    visual: false,
  },
] as const satisfies readonly RouteMeta[]

/** support 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  'support.home': [
    {
      id: 'search',
      label: '问答搜索',
      hint: '无结果时展示空态；有结果时展示匹配问答',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '无搜索结果' },
        { value: 'matched', label: '有搜索结果' },
      ],
    },
  ],

  'support.rate': [
    {
      id: 'rating',
      label: '评价内容',
      hint: '未评价 / 已填五星与标签',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '未评价' },
        { value: 'filled', label: '已填五星' },
      ],
    },
  ],

  'support.chat': [
    {
      id: 'stage',
      label: '会话阶段',
      hint: '智能客服 / 排队中 / 人工客服；会话结束后进入评价页，不在此处切换',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'bot', label: '智能客服' },
        { value: 'queue', label: '排队中' },
        { value: 'agent', label: '人工客服' },
      ],
    },
  ],
}
