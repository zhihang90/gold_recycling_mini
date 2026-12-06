import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'
import { walletReviewGroup } from '../reviewStateTypes'

/** me 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'orders',
    audience: 'individual',
    path: '/orders',
    label: '我的订单',
    group: '我的 Tab',
    section: '订单入口',
    order: 50,
    page: 'Orders',
    /** 订单中心已有入口，导航不再重复展示 */
    hidden: true,
  },

  {
    id: 'messages',
    audience: 'common',
    path: '/messages',
    label: '消息中心',
    pageTitle: '消息中心',
    group: '我的 Tab',
    section: '消息通知',
    order: 70,
    visual: false,
    page: 'Messages',
  },

  {
    id: 'messages.detail',
    audience: 'common',
    path: '/messages/:id',
    label: '消息详情',
    pageTitle: '消息详情',
    group: '我的 Tab',
    section: '消息通知',
    order: 70,
    hidden: true,
    menuPath: '/messages/m-system-auth',
    visual: false,
    page: 'MessageDetail',
  },

  {
    id: 'me',
    audience: 'individual',
    path: '/me',
    label: '我的',
    group: '我的 Tab',
    section: '我的页面本身',
    order: 10,
    tab: { label: '我的', icon: 'user', order: 5 },
    page: 'Me',
  },

  {
    id: 'me.enterpriseHome',
    audience: 'enterprise',
    path: '/me-enterprise',
    label: '我的企业',
    pageTitle: '我的',
    group: '我的 Tab',
    section: '我的页面本身',
    order: 10.2,
    page: 'MeEnterprise',
    visual: false,
  },

  {
    id: 'me.profile',
    audience: 'common',
    path: '/me/profile',
    label: '个人中心',
    group: '我的 Tab',
    section: '我的页面本身',
    order: 10,
    page: 'ProfileInfo',
    visual: false,
  },

  {
    id: 'me.payPassword',
    /** 支付密码是钱包通用能力：个人与企业买金、提现共用 */
    audience: 'common',
    path: '/me/pay-password',
    label: '支付密码',
    pageTitle: '支付密码',
    group: '我的 Tab',
    section: '账号安全',
    order: 11,
    page: 'PayPasswordSetup',
    visual: false,
  },

  {
    id: 'me.payPasswordFace',
    audience: 'common',
    path: '/me/pay-password/face',
    label: '支付密码人脸识别',
    pageTitle: '人脸识别',
    group: '我的 Tab',
    section: '账号安全',
    order: 11.1,
    page: 'PayPasswordFace',
    visual: false,
  },

  {
    id: 'me.about',
    audience: 'common',
    path: '/me/about',
    label: '关于我们',
    pageTitle: '关于我们',
    group: '我的 Tab',
    section: '我的页面本身',
    order: 10.5,
    page: 'AboutUs',
    visual: false,
  },

  {
    id: 'me.memberLevel',
    audience: 'common',
    path: '/me/member-level',
    label: '会员等级',
    pageTitle: '会员等级',
    group: '我的 Tab',
    section: '我的页面本身',
    order: 10.6,
    page: 'MemberLevel',
    visual: false,
  },

  {
    id: 'me.invoices',
    audience: 'common',
    path: '/me/invoices',
    label: '发票管理',
    pageTitle: '发票管理',
    group: '我的 Tab',
    section: '发票管理',
    order: 33,
    page: 'InvoiceList',
    visual: false,
  },

  {
    id: 'me.invoices.detail',
    audience: 'common',
    path: '/me/invoices/:invoiceId',
    label: '发票详情',
    pageTitle: '发票详情',
    group: '我的 Tab',
    section: '发票管理',
    order: 33.1,
    menuPath: '/me/invoices/INVA20261127002',
    page: 'InvoiceDetail',
    visual: false,
  },

  {
    id: 'me.invoices.apply',
    audience: 'common',
    path: '/me/invoices/apply',
    label: '申请开票',
    pageTitle: '申请开票',
    group: '我的 Tab',
    section: '发票管理',
    order: 33.2,
    menuPath: '/me/invoices/apply?orderId=SOA20261030010&orderType=sales',
    page: 'InvoiceApply',
    visual: false,
  },
] as const satisfies readonly RouteMeta[]

/** me 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  me: [
    {
      id: 'account',
      label: '登录状态',
      hint: '影响头部账户卡与各入口行的点击行为',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'guest', label: '未登录' },
        { value: 'member', label: '已登录' },
      ],
    },
    {
      id: 'verify',
      label: '认证状态',
      hint: '影响认证行文案（未认证 / 认证中 / 个人已实名）与点击后的流程',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '未认证' },
        { value: 'draft', label: '认证中' },
        { value: 'personal', label: '个人已实名' },
      ],
      /** 未登录时没有认证主体，认证状态不可单独设置 */
      disabledWhen: { account: ['guest'] },
      disabledHint: '未登录时不能设置认证状态，请先切换为已登录',
    },
    walletReviewGroup('仅切换当前页的钱包摘要、余额与状态缩略文案'),
  ],

  orders: [
    {
      id: 'scope',
      label: '订单类型与状态',
      hint: '切换购买订单的类型与筛选',
      defaultValue: 'auto',
      options: [{ value: 'auto', label: '跟随页面' }],
      sections: [
        {
          label: '购买订单',
          options: [
            { value: 'sales:all', label: '全部' },
            { value: 'sales:pending-payment', label: '待支付' },
            { value: 'sales:pending-shipment', label: '待发货' },
            { value: 'sales:pending-receipt', label: '待收货' },
            { value: 'sales:completed', label: '已完成' },
            { value: 'sales:after-sale', label: '售后' },
          ],
        },
      ],
    },
    {
      id: 'data',
      label: '数据量',
      hint: '用于演示列表空态',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '空态' },
      ],
    },
  ],

  messages: [
    {
      id: 'filter',
      label: '消息分类',
      hint: '影响左侧分类与右侧列表',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随页面' },
        { value: 'all', label: '全部' },
        { value: 'alert', label: '金价提醒' },
        { value: 'order', label: '订单进度' },
        { value: 'live', label: '检测直播' },
        { value: 'quote', label: '终价提醒' },
        { value: 'fund', label: '资金通知' },
        { value: 'service', label: '售后服务' },
        { value: 'system', label: '系统通知' },
      ],
    },
    {
      id: 'read',
      label: '阅读状态',
      hint: '影响未读圆点、角标与已读按钮',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unread', label: '全部未读' },
        { value: 'read', label: '全部已读' },
      ],
    },
  ],

  'me.profile': [
    {
      id: 'auth',
      label: '认证状态',
      hint: '切换实名/企业认证行文案与点击跳转：详情 / 进行中流程 / 类型选择',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '未选认证类型' },
        { value: 'individual-draft', label: '个人认证未提交' },
        { value: 'individual-passed', label: '个人已实名' },
        { value: 'enterprise-draft', label: '企业认证未提交' },
        { value: 'enterprise-rejected', label: '企业认证已驳回' },
        { value: 'enterprise-passed', label: '企业已认证' },
      ],
    },
    {
      id: 'payPassword',
      label: '支付密码',
      hint: '影响支付密码行文案（未设置 / 修改密码）与点击后的流程',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unset', label: '未设置' },
        { value: 'set', label: '已设置（修改密码）' },
      ],
    },
  ],

  'me.payPassword': [
    {
      id: 'auth',
      label: '认证状态',
      hint: '未实名时展示「需先完成实名认证」拦截卡',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'verified', label: '已实名' },
        { value: 'unverified', label: '未实名' },
      ],
    },
    {
      id: 'mode',
      label: '密码模式',
      hint: '设置：两次输入新密码；修改：标题为修改支付密码（已通过人脸）',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'set', label: '设置支付密码' },
        { value: 'change', label: '修改支付密码' },
      ],
    },
    {
      id: 'result',
      label: '页面结果',
      hint: '直接查看设置成功 / 修改成功的完成页',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '进行中' },
        { value: 'done', label: '已完成' },
      ],
    },
  ],

  'me.invoices': [
    {
      id: 'tab',
      label: '页面 Tab',
      hint: '可开票订单 / 开票记录',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随页面' },
        { value: 'orders', label: '可开票订单' },
        { value: 'records', label: '开票记录' },
      ],
    },
    {
      id: 'account',
      label: '登录状态',
      hint: '未登录时展示登录引导与空态',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'guest', label: '未登录' },
        { value: 'member', label: '已登录' },
      ],
    },
    {
      id: 'filter',
      label: '发票状态',
      hint: '切换开票记录筛选：开票中 / 已开票',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '全部' },
        { value: 'issuing', label: '开票中' },
        { value: 'issued', label: '已开票' },
      ],
    },
    {
      id: 'data',
      label: '数据状态',
      hint: '空态展示「暂无发票记录」与去开票入口',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '空态' },
      ],
    },
  ],

  'me.invoices.apply': [
    {
      id: 'account',
      label: '登录状态',
      hint: '未登录时展示登录引导页',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'guest', label: '未登录' },
        { value: 'member', label: '已登录' },
      ],
    },
    {
      id: 'state',
      label: '申请分支',
      hint: '订单不存在 / 未实名 / 开票中 / 已开票 / 正常申请',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'ready', label: '可申请' },
        { value: 'missing', label: '订单不存在' },
        { value: 'unverified', label: '未完成实名' },
        { value: 'issuing', label: '开票中' },
        { value: 'issued', label: '已开票' },
      ],
    },
  ],

  'me.invoices.detail': [
    {
      id: 'status',
      label: '开票状态',
      hint: '覆盖票面状态与底部操作区：开票中禁用、已开票可下载',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'issuing', label: '开票中' },
        { value: 'issued', label: '已开票' },
      ],
    },
  ],
}
