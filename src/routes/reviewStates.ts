import { SHEET_STATES } from './sheetStates'

export interface ReviewStateOption {
  value: string
  label: string
  /** 点击后跳转到此路径（用于弹层状态直达，覆盖 setValue 默认行为） */
  path?: string
}

export interface ReviewStateSection {
  label: string
  options: ReviewStateOption[]
}

export interface ReviewStateGroup {
  /** 同一页面内唯一，也作为 URL 查询参数后缀 */
  id: string
  label: string
  /** 补充说明，解释该状态影响哪些区域 */
  hint?: string
  options: ReviewStateOption[]
  /** 互斥分组展示：用于「类型 + 状态」这类一处选择决定两个维度的开关 */
  sections?: ReviewStateSection[]
  /**
   * 与其他组的联动：键为依赖组 id，值为触发禁用的取值。
   * 命中时本组不可选，并自动回落到默认值，避免出现矛盾组合。
   */
  disabledWhen?: Record<string, string[]>
  /** 本组被联动禁用时的说明 */
  disabledHint?: string
  defaultValue: string
}

/**
 * 桌面评审状态注册表：登记「同一路由内可切换的运行时状态」。
 * 手机端不读取这里的状态；路由型多状态页面仍通过各自路由进入，
 * 其中订单详情类路由会额外登记状态组，方便原地切换。
 */
export const REVIEW_STATES: Record<string, ReviewStateGroup[]> = {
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
      hint: '影响认证标签、实名认证行文案与点击跳转、提货核销入口',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '未实名' },
        { value: 'draft', label: '认证中' },
        { value: 'rejected', label: '已驳回' },
        { value: 'personal', label: '个人已实名' },
        { value: 'enterprise', label: '企业已认证' },
      ],
      /** 未登录时没有认证主体，认证状态不可单独设置 */
      disabledWhen: { account: ['guest'] },
      disabledHint: '未登录时不能设置认证状态，请先切换为已登录',
    },
  ],
  orders: [
    {
      id: 'scope',
      label: '订单类型与状态',
      hint: '选择后同时切换订单类型与状态筛选',
      defaultValue: 'auto',
      options: [{ value: 'auto', label: '跟随页面' }],
      sections: [
        {
          label: '购买订单',
          options: [
            { value: 'sales:all', label: '全部' },
            { value: 'sales:pending-payment', label: '待付款' },
            { value: 'sales:pending-shipment', label: '待发货' },
            { value: 'sales:pending-receipt', label: '待收货' },
            { value: 'sales:completed', label: '已完成' },
            { value: 'sales:after-sale', label: '售后中' },
          ],
        },
        {
          label: '回收订单',
          options: [
            { value: 'recycle:all', label: '全部' },
            { value: 'recycle:pending-ship', label: '待寄出' },
            { value: 'recycle:pending-confirm', label: '待确认' },
            { value: 'recycle:completed', label: '已完成' },
            { value: 'recycle:after-sale', label: '已取消' },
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
  cart: [
    {
      id: 'items',
      label: '购物车内容',
      hint: '影响商品列表与底部结算栏',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '空车' },
        { value: 'filled', label: '有商品' },
      ],
    },
    {
      id: 'mode',
      label: '管理模式',
      hint: '影响行内操作与右上角入口',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'browse', label: '浏览' },
        { value: 'manage', label: '管理' },
      ],
      disabledWhen: { items: ['empty'] },
      disabledHint: '空车没有商品可管理，添加商品后才能切换管理模式',
    },
  ],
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
        { value: 'auto', label: '关闭弹层' },
        { value: 'closed', label: '关闭弹层（直达）', path: '/quote' },
        ...SHEET_STATES.map((s) => ({
          value: s.id,
          label: `${s.section} · ${s.label}`,
          path: s.menuPath,
        })),
      ],
    },
  ],
  checkout: [
    {
      id: 'address',
      label: '收货地址',
      hint: '影响地址卡与提交校验',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'have', label: '已有地址' },
        { value: 'none', label: '未选地址' },
      ],
    },
    {
      id: 'agree',
      label: '购买协议',
      hint: '影响底部协议勾选',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'yes', label: '已勾选' },
        { value: 'no', label: '未勾选' },
      ],
    },
  ],
  'support.chat': [
    {
      id: 'stage',
      label: '会话阶段',
      hint: '影响顶部状态、输入区与转人工入口',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'bot', label: '智能客服' },
        { value: 'queue', label: '排队中' },
        { value: 'agent', label: '人工客服' },
      ],
    },
  ],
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
      hint: '切换订阅卡文案与按钮（订阅提醒 / 已订阅）',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '未订阅' },
        { value: 'subscribed', label: '已订阅' },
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
  'orders.detail': [
    {
      id: 'status',
      label: '订单状态',
      hint: '影响状态头、物流卡与底部操作',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'pending-payment', label: '待付款' },
        { value: 'pending-shipment', label: '待发货' },
        { value: 'pending-receipt', label: '待收货' },
        { value: 'completed', label: '已完成' },
        { value: 'after-sale', label: '售后中' },
        { value: 'cancelled', label: '已取消' },
      ],
      disabledWhen: { data: ['missing'] },
      disabledHint: '订单不存在时没有可切换的订单状态',
    },
    {
      id: 'data',
      label: '数据状态',
      hint: '订单不存在时的兜底页',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'missing', label: '订单不存在' },
      ],
    },
  ],
}

/** 回收订单详情：各状态是独立路由，面板里可原地切换状态评审 */
const RECYCLE_DETAIL_STATUS: ReviewStateOption[] = [
  { value: 'review', label: '审核中' },
  { value: 'pending-ship', label: '待寄出' },
  { value: 'pending-receipt', label: '待签收' },
  { value: 'testing', label: '检测中' },
  { value: 'pending-confirm', label: '待确认' },
  { value: 'pending-payment', label: '待打款' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
  { value: 'closed', label: '已关闭' },
]

const RECYCLE_DETAIL_ROUTES = [
  'orders.recycle.review',
  'orders.recycle.pendingShip',
  'orders.recycle.pendingReceipt',
  'orders.recycle.testing',
  'orders.recycle.pendingConfirm',
  'orders.recycle.pendingPayment',
  'orders.recycle.completed',
  'orders.recycle.cancelled',
  'orders.recycle.closed',
]

for (const routeId of RECYCLE_DETAIL_ROUTES) {
  REVIEW_STATES[routeId] = [
    {
      id: 'status',
      label: '订单状态',
      hint: '不改路由，原地切换状态头、详情卡与底部操作',
      defaultValue: 'auto',
      options: [{ value: 'auto', label: '跟随路由' }, ...RECYCLE_DETAIL_STATUS],
    },
  ]
}

/** 首页：会员资质横幅 + 金价看板 + 平台资质 + 我的购金 */
REVIEW_STATES['home'] = [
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
  ]

/** 收款账户：空态 vs 列表态，以及卡片数量 */
REVIEW_STATES['me.accounts'] = [
  {
    id: 'list',
    label: '账户数量',
    hint: '空态展示「还没有收款账户」与「添加银行卡」按钮，非空态展示卡片列表并出现「管理银行卡」按钮',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'empty', label: '空态（无银行卡）' },
      { value: 'one', label: '1 张卡' },
      { value: 'multi', label: '3 张卡（含默认）' },
    ],
  },
]

/** 寄件地址：空态 vs 列表态 */
REVIEW_STATES['ship.addresses'] = [
  {
    id: 'list',
    label: '地址数量',
    hint: '空态展示「您尚未添加寄件地址」引导，非空态展示地址卡片列表',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'empty', label: '空态' },
      { value: 'one', label: '1 条地址' },
      { value: 'multi', label: '3 条地址（含默认）' },
    ],
  },
]

/** 个人中心：实名认证行按身份与进度展示不同文案，点击进入不同页面 */
REVIEW_STATES['me.profile'] = [
  {
    id: 'auth',
    label: '认证状态',
    hint: '切换实名认证行文案与点击跳转：详情 / 进行中流程 / 类型选择',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'none', label: '未选认证类型' },
      { value: 'individual-draft', label: '个人认证未提交' },
      { value: 'individual-rejected', label: '个人认证已驳回' },
      { value: 'individual-passed', label: '个人已实名' },
      { value: 'enterprise-draft', label: '企业认证未提交' },
      { value: 'enterprise-rejected', label: '企业认证已驳回' },
      { value: 'enterprise-passed', label: '企业已认证' },
    ],
  },
]

/** 提货核销：查询结果与核销记录区间无需手工输入即可评审 */
REVIEW_STATES['me.pickupVerify'] = [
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
]

/** 企业订单列表：仅待提货 / 已提货两种状态 */
REVIEW_STATES['orders.enterprise'] = [
  {
    id: 'filter',
    label: '订单状态',
    hint: '切换列表筛选项',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '全部' },
      { value: 'pending-pickup', label: '待提货' },
      { value: 'picked-up', label: '已提货' },
    ],
  },
]

/** 企业订单详情：提货状态与订单不存在兜底 */
REVIEW_STATES['orders.enterprise.detail'] = [
  {
    id: 'status',
    label: '提货状态',
    hint: '切换待提货（动态二维码）/ 已提货（核销信息）',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'pending-pickup', label: '待提货' },
      { value: 'picked-up', label: '已提货' },
    ],
    disabledWhen: { data: ['missing'] },
    disabledHint: '订单不存在时没有可切换的提货状态',
  },
  {
    id: 'data',
    label: '数据状态',
    hint: '订单不存在时的兜底页',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'missing', label: '订单不存在' },
    ],
  },
]

/** 企业确认订单：钱包余额充足 / 不足（演示下单拦截） */
REVIEW_STATES['buy.enterprise.checkout'] = [
  {
    id: 'balance',
    label: '钱包余额',
    hint: '余额不足时展示差额、去充值入口并拦截提交',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'sufficient', label: '余额充足' },
      { value: 'insufficient', label: '余额不足' },
    ],
  },
]

/** 发票管理：状态筛选与空态 */
REVIEW_STATES['me.invoices'] = [
  {
    id: 'filter',
    label: '发票状态',
    hint: '切换列表筛选：开票中 / 已开票 / 已红冲',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '全部' },
      { value: 'issuing', label: '开票中' },
      { value: 'issued', label: '已开票' },
      { value: 'red-flushed', label: '已红冲' },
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
]

/** 申请开票：抬头缺失与专票不可用的拦截态 */
REVIEW_STATES['me.invoices.apply'] = [
  {
    id: 'titles',
    label: '发票抬头',
    hint: '无抬头时引导先去添加抬头',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'empty', label: '无抬头' },
    ],
  },
  {
    id: 'state',
    label: '订单开票状态',
    hint: '该订单已开具发票或正在开票时展示拦截页，不再重复申请',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'blocked', label: '已开票 / 开票中' },
    ],
  },
]

/** 发票抬头管理：空态 */
REVIEW_STATES['me.invoices.titles'] = [
  {
    id: 'data',
    label: '数据状态',
    hint: '空态展示新增抬头引导',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'empty', label: '空态' },
    ],
  },
]

/** 发票详情：开票中 / 已开票 / 已红冲三态 */
REVIEW_STATES['me.invoices.detail'] = [
  {
    id: 'status',
    label: '开票状态',
    hint: '覆盖票面状态与底部操作区：开票中禁用、已开票可下载、已红冲不可换开',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'issuing', label: '开票中' },
      { value: 'issued', label: '已开票' },
      { value: 'red-flushed', label: '已红冲' },
    ],
  },
]

/** 我的购金：空态与正常持仓 */
REVIEW_STATES['me.gold'] = [
  {
    id: 'data',
    label: '持仓数据',
    hint: '空态展示「暂无购金记录」引导，正常态展示持仓概览与金条列表',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'empty', label: '空态' },
    ],
  },
]

/** 我的钱包：空流水与正常流水 */
REVIEW_STATES['me.wallet'] = [
  {
    id: 'data',
    label: '流水数据',
    hint: '空态展示「暂无流水」引导，正常态展示余额与流水列表',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'empty', label: '空态' },
    ],
  },
]

/** 企业「我的」沿用个人「我的」的评审状态，但不提供「个人已实名」选项 */
REVIEW_STATES['me.enterpriseHome'] = (REVIEW_STATES['me'] ?? []).map((group) =>
  group.id === 'verify'
    ? { ...group, options: group.options.filter((option) => option.value !== 'personal') }
    : group,
)

/** 企业行情与个人行情共用同一套可切换状态 */
REVIEW_STATES['market.enterprise'] = REVIEW_STATES['market'] ?? []
