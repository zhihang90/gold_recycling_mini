import { SHEET_STATES } from './sheetStates'

export interface ReviewStateOption {
  value: string
  label: string
  /** 点击后跳转到此路径（用于弹层状态直达，覆盖 setValue 默认行为） */
  path?: string
}

interface ReviewStateSection {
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
  'buy.detail': [
    {
      id: 'data',
      label: '商品数据',
      hint: '商品已下架或链接有误时展示兜底卡片',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'missing', label: '商品不存在' },
      ],
    },
  ],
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
  'me.recharge': [
    {
      id: 'amount',
      label: '充值金额',
      hint: '空值 / 非数字 / 低于下限 / 高于上限',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '空金额' },
        { value: 'invalid', label: '非数字' },
        { value: 'min', label: '低于下限' },
        { value: 'max', label: '高于上限' },
      ],
    },
  ],
  'me.withdraw': [
    {
      id: 'bank',
      label: '银行卡',
      hint: '未绑卡时展示绑定引导',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '未绑卡' },
        { value: 'bound', label: '已绑卡' },
      ],
    },
    {
      id: 'amount',
      label: '提现金额',
      hint: '空值 / 非数字 / 超出可用余额',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '空金额' },
        { value: 'invalid', label: '非数字' },
        { value: 'insufficient', label: '超出余额' },
      ],
    },
  ],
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
      hint: '影响实名认证行文案（未实名 / 认证中 / 认证失败 / 已认证）与点击后的流程',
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
  login: [
    {
      id: 'fill',
      label: '表单填写',
      hint: '空表单 / 已填手机号；验证码默认填充 123456',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '空表单' },
        { value: 'filled', label: '已填手机号' },
      ],
    },
    {
      id: 'code',
      label: '验证码状态',
      hint: '已发送时展示 60 秒重新获取倒计时',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unsent', label: '未发送' },
        { value: 'sent', label: '已发送（倒计时）' },
      ],
    },
    {
      id: 'agree',
      label: '协议勾选',
      hint: '未勾选时点击登录会展示协议提示',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unchecked', label: '未勾选' },
        { value: 'checked', label: '已勾选' },
      ],
    },
    {
      id: 'error',
      label: '错误提示',
      hint: '直接展示手机号 / 验证码 / 协议错误文案',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '无错误' },
        { value: 'phone', label: '手机号错误' },
        { value: 'code', label: '验证码错误' },
        { value: 'agreement', label: '未勾选协议' },
      ],
    },
    {
      id: 'submit',
      label: '提交状态',
      hint: '登录中按钮转圈并禁用',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '可提交' },
        { value: 'submitting', label: '登录中' },
      ],
    },
  ],
  orders: [
    {
      id: 'scope',
      label: '订单类型与状态',
      hint: '同时切换订单类型与筛选；回收列表中「待签收/检测中/待打款」只在全部里出现',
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
        {
          label: '回收订单',
          options: [
            { value: 'recycle:all', label: '全部' },
            { value: 'recycle:pending-ship', label: '待寄出' },
            { value: 'recycle:pending-confirm', label: '待确认' },
            { value: 'recycle:completed', label: '已完成' },
            { value: 'recycle:after-sale', label: '已取消/已关闭' },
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
        { value: 'closed', label: '关闭弹层', path: '/quote' },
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
    {
      id: 'wallet',
      label: '钱包支付',
      hint: '余额充足时钱包支付可选；余额不足时置灰并提示可用余额',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'sufficient', label: '余额充足（可选）' },
        { value: 'insufficient', label: '余额不足（置灰）' },
      ],
    },
    {
      id: 'payPassword',
      label: '支付密码',
      hint: '未设置：提交时弹设置引导；已设置：直接弹出密码面板，123456 支付成功，输入 000000 演示密码错误（连续 3 次锁定），其余 6 位通过',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unset', label: '未设置（引导弹窗）' },
        { value: 'set', label: '已设置（密码面板）' },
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
  'orders.buy.afterSaleDetail': [
    {
      id: 'status',
      label: '售后状态',
      hint: '切换售后单阶段，查看步骤条与处理结果',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'pending-review', label: '待审核' },
        { value: 'processing', label: '处理中' },
        { value: 'completed', label: '已完成' },
        { value: 'cancelled', label: '已撤销' },
      ],
    },
  ],
  'orders.detail': [
    {
      id: 'status',
      label: '订单状态',
      hint: '影响状态头、物流卡与底部操作；「售后中」切到带进行中售后的订单',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'pending-payment', label: '待支付' },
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
    hint: '切换实名/企业认证行文案与点击跳转：详情 / 进行中流程 / 类型选择',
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
]

/** 支付密码设置页：认证、设置/修改模式与完成结果 */
REVIEW_STATES['me.payPassword'] = [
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

/** 企业订单列表：订单状态筛选与空态 */
REVIEW_STATES['orders.enterprise'] = [
  {
    id: 'filter',
    label: '订单状态',
    hint: '全部 / 待支付 / 待提货 / 已提货 / 已取消',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '全部' },
      { value: 'pending-payment', label: '待支付' },
      { value: 'pending-pickup', label: '待提货' },
      { value: 'picked-up', label: '已提货' },
      { value: 'cancelled', label: '已取消' },
    ],
  },
  {
    id: 'data',
    label: '数据状态',
    hint: '空态展示「暂无企业订单」',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'empty', label: '空态' },
    ],
  },
]

/** 企业订单详情：订单状态与订单不存在兜底 */
REVIEW_STATES['orders.enterprise.detail'] = [
  {
    id: 'status',
    label: '订单状态',
    hint: '切换待支付 / 待提货（动态二维码）/ 已提货（核销信息）/ 已取消',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'pending-payment', label: '待支付' },
      { value: 'pending-pickup', label: '待提货' },
      { value: 'picked-up', label: '已提货' },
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
]

/** 企业确认订单：钱包余额、协议勾选与支付密码 */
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
  {
    id: 'agree',
    label: '协议勾选',
    hint: '已勾选时可直接点击确认付款，无需先进协议页',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'yes', label: '已勾选' },
      { value: 'no', label: '未勾选' },
    ],
  },
  {
    id: 'payPassword',
    label: '支付密码',
    hint: '未设置：确认付款时弹设置引导；已设置：直接弹出密码面板，123456 支付成功，输入 000000 演示密码错误（连续 3 次锁定），其余 6 位通过',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'unset', label: '未设置（引导弹窗）' },
      { value: 'set', label: '已设置（密码面板）' },
    ],
  },
]

/** 申请售后：订单不存在 / 已有进行中售后 / 超期不可申请 / 正常表单 */
REVIEW_STATES['orders.buy.afterSaleApply'] = [
  {
    id: 'state',
    label: '申请分支',
    hint: '不构造订单即可评审四种申请分支；正常表单使用一笔已完成演示订单',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'form', label: '可申请（正常表单）' },
      { value: 'missing', label: '订单不存在' },
      { value: 'active', label: '已有进行中售后' },
      { value: 'expired', label: '超期不可申请' },
    ],
  },
]

/** 发票管理：状态筛选与空态 */
REVIEW_STATES['me.invoices'] = [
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
]

/** 申请开票：登录、订单、实名与已开票拦截态 */
REVIEW_STATES['me.invoices.apply'] = [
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
]

/** 发票详情：开票中 / 已开票两态 */
REVIEW_STATES['me.invoices.detail'] = [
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

/** 充值详情：6 种充值状态，评审态下不自动到账 */
REVIEW_STATES['me.recharge.detail'] = [
  {
    id: 'status',
    label: '充值状态',
    hint: '覆盖待转账 / 到账确认中 / 延迟未到账 / 成功 / 失败 / 已关闭；评审态下不会自动流转',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随单据' },
      { value: 'waiting', label: '待转账' },
      { value: 'detecting', label: '到账确认中' },
      { value: 'delayed', label: '延迟未到账' },
      { value: 'success', label: '交易成功' },
      { value: 'failed', label: '交易失败' },
      { value: 'closed', label: '已关闭' },
    ],
  },
]

/** 提现详情：3 种提现状态，评审态下不自动完成 */
REVIEW_STATES['me.withdraw.detail'] = [
  {
    id: 'status',
    label: '提现状态',
    hint: '覆盖处理中 / 成功 / 失败；评审态下不会自动到账',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随单据' },
      { value: 'processing', label: '处理中' },
      { value: 'success', label: '交易成功' },
      { value: 'failed', label: '交易失败' },
    ],
  },
]

/** 回收须知阅读：完成态与黄金来源 */
REVIEW_STATES['quote.agreement'] = [
  {
    id: 'read',
    label: '阅读进度',
    hint: '已读完时直接解锁确认按钮，无需手动滚动',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实滚动' },
      { value: 'unread', label: '未读完' },
      { value: 'read', label: '已读完' },
    ],
  },
  {
    id: 'source',
    label: '黄金来源',
    hint: '未选择时确认会提示选择来源',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'none', label: '未选择' },
      { value: 'selected', label: '已选择' },
    ],
  },
]

/** 企业协议阅读：完成态 */
REVIEW_STATES['buy.enterprise.agreement'] = [
  {
    id: 'read',
    label: '阅读进度',
    hint: '已读完时直接解锁确认按钮，无需手动滚动',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实滚动' },
      { value: 'unread', label: '未读完' },
      { value: 'read', label: '已读完' },
    ],
  },
]

/** 个人实名详情：认证状态 */
REVIEW_STATES['me.auth.detail'] = [
  {
    id: 'status',
    label: '认证状态',
    hint: '已认证 / 审核中 / 已驳回；驳回态展示原因与重新认证提示',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'passed', label: '已认证' },
      { value: 'reviewing', label: '审核中' },
      { value: 'rejected', label: '已驳回' },
    ],
  },
]

/** 企业认证详情：认证状态 */
REVIEW_STATES['me.enterprise.detail'] = [
  {
    id: 'status',
    label: '认证状态',
    hint: '未提交 / 待审核 / 审核中 / 人工审核 / 已驳回 / 已认证',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'unstarted', label: '未提交' },
      { value: 'pending', label: '待审核' },
      { value: 'reviewing', label: '审核中' },
      { value: 'manual', label: '人工审核' },
      { value: 'rejected', label: '已驳回' },
      { value: 'passed', label: '已认证' },
    ],
  },
]

/** 对公打款验证：打款状态 */
REVIEW_STATES['me.enterprise.bankVerify'] = [
  {
    id: 'state',
    label: '打款状态',
    hint: '待打款 / 款项未到账 / 金额不符 / 已认证；评审态下不自动提交',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '待打款（表单）' },
      { value: 'waiting', label: '款项未到账' },
      { value: 'mismatch', label: '金额不符' },
      { value: 'verified', label: '已认证' },
    ],
  },
]

/** 企业「我的」沿用个人「我的」的评审状态，但不提供「个人已实名」选项 */
REVIEW_STATES['me.enterpriseHome'] = (REVIEW_STATES['me'] ?? []).map((group) =>
  group.id === 'verify'
    ? {
        ...group,
        hint: '影响企业认证行文案与企业 KYC 入口：未认证 / 认证中 / 已驳回 / 已认证',
        options: group.options.filter((option) => option.value !== 'personal'),
      }
    : group,
)

/** 企业行情与个人行情共用同一套可切换状态 */
REVIEW_STATES['market.enterprise'] = REVIEW_STATES['market'] ?? []
