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

function walletReviewGroup(hint: string): ReviewStateGroup {
  return {
    id: 'wallet',
    label: '钱包状态',
    hint,
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'unopened', label: '未开通' },
      { value: 'identity', label: '身份确认中' },
      { value: 'bank-binding', label: '银行卡绑定中' },
      { value: 'signing', label: '签约中' },
      { value: 'face-verifying', label: '人脸核验中' },
      { value: 'failed', label: '开通失败' },
      { value: 'opened', label: '已开通' },
      { value: 'frozen', label: '已开通 + 冻结' },
    ],
    disabledWhen: { account: ['guest'] },
    disabledHint: '未登录时没有钱包账户，请先切换为已登录',
  }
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
    walletReviewGroup('影响余额显示、开通状态缩略文案与点击后的开通步骤；已开通 + 冻结可验收只读钱包'),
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

/** 我的钱包：开通 / 冻结状态，以及空流水与正常流水 */
REVIEW_STATES['me.wallet'] = [
  walletReviewGroup('个人钱包可切换未开通、开通中、失败、已开通与冻结；冻结保留余额和明细查询'),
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

/** 个人实名资料填写：提交结果 */
REVIEW_STATES['me.auth'] = [
  {
    id: 'submit',
    label: '提交结果',
    hint: '正常提交进入人脸识别；提交失败仅轻提示并停留本页',
    defaultValue: 'normal',
    options: [
      { value: 'normal', label: '正常提交' },
      { value: 'fail', label: '提交失败' },
    ],
  },
]

/** 个人实名人脸识别：识别结果 */
REVIEW_STATES['me.authFace'] = [
  {
    id: 'result',
    label: '识别结果',
    hint: '正常自动识别通过；失败态展示「再试一次」，点击后回到识别中并自动成功',
    defaultValue: 'normal',
    options: [
      { value: 'normal', label: '正常识别' },
      { value: 'failed', label: '人脸识别失败' },
    ],
  },
]

/** 所有钱包开通页共用 rv_wallet；仅桌面生效，页面以快照展示且不写业务数据。 */
REVIEW_STATES['me.wallet.open'] = [walletReviewGroup('切换开通引导与后续步骤的展示状态')]
REVIEW_STATES['me.wallet.open.identity'] = [walletReviewGroup('切换身份确认步骤的展示状态')]
REVIEW_STATES['me.wallet.open.bank'] = [walletReviewGroup('切换银行卡绑定步骤的展示状态')]
REVIEW_STATES['me.wallet.open.agreement'] = [walletReviewGroup('切换机构协议步骤的展示状态')]

/** 钱包签约：链接失效只影响当前签约步骤，不改变开通申请状态 */
REVIEW_STATES['me.wallet.open.signing'] = [
  walletReviewGroup('切换签约步骤的展示状态；中间态自动补齐脱敏开户卡快照'),
  {
    id: 'link',
    label: '签约链接',
    hint: '失效时可重新获取，继续按钮不会将申请判为开通失败',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随申请' },
      { value: 'valid', label: '有效' },
      { value: 'expired', label: '已失效' },
    ],
  },
]

/** 钱包人脸：单次失败可重试，不改变申请的人脸核验中状态 */
REVIEW_STATES['me.wallet.open.face'] = [
  walletReviewGroup('切换人脸核验步骤的展示状态；中间态自动补齐脱敏开户卡快照'),
  {
    id: 'result',
    label: '识别结果',
    hint: '失败仅表示本次识别未通过；点击重新识别后可继续完成开通',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '正常识别' },
      { value: 'failed', label: '本次识别失败' },
    ],
  },
]

/** 钱包开通结果：机构明确失败、开通成功与冻结展示 */
REVIEW_STATES['me.wallet.open.result'] = [
  walletReviewGroup('直接验收机构失败、开通成功、开通成功且冻结等结果展示'),
]

/** 企业认证详情：认证状态 */
REVIEW_STATES['me.enterprise.detail'] = [
  {
    id: 'status',
    label: '认证状态',
    hint: '未提交 / 待初审 / 初审中 / 待打款验证 / 已驳回 / 已认证',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'unstarted', label: '未提交' },
      { value: 'pending', label: '待初审' },
      { value: 'reviewing', label: '初审中' },
      { value: 'pending-bank', label: '待打款验证' },
      { value: 'rejected', label: '已驳回' },
      { value: 'passed', label: '已认证' },
    ],
  },
]

/** 打款验证：打款状态 */
REVIEW_STATES['me.enterprise.base-info'] = [
  {
    id: 'face',
    label: '人脸识别',
    hint: '半屏人脸结果；失败仅轻提示并停留本页可重试',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'passed', label: '识别通过' },
      { value: 'failed', label: '识别失败' },
      { value: 'demo', label: '演示人脸识别' },
    ],
  },
  {
    id: 'reject',
    label: '驳回原因',
    hint: '展示初审驳回原因条，用于评审驳回后回到本页修改',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'none', label: '不展示' },
      { value: 'show', label: '展示驳回原因' },
    ],
  },
]

REVIEW_STATES['me.enterprise.bankVerify'] = [
  {
    id: 'state',
    label: '打款验证状态',
    hint: '提交后先展示审核中；初审通过并打款后才可回填金额',
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'reviewing', label: '审核中' },
      { value: 'pending-pay', label: '待打款' },
      { value: 'waiting', label: '待验证（可回填）' },
      { value: 'failed', label: '验证失败' },
      { value: 'rejected', label: '已驳回' },
    ],
  },
]

/** 企业「我的」：登录状态沿用个人「我的」，认证状态只给企业 KYC 的取值 */
const ENTERPRISE_VERIFY_GROUP: ReviewStateGroup = {
  id: 'verify',
  label: '认证状态',
  hint: '影响企业认证行文案与企业 KYC 入口：未认证 / 认证中 / 已驳回 / 已认证',
  defaultValue: 'auto',
  options: [
    { value: 'auto', label: '跟随真实' },
    { value: 'none', label: '未认证' },
    { value: 'draft', label: '认证中' },
    { value: 'rejected', label: '已驳回' },
    { value: 'enterprise', label: '企业已认证' },
  ],
  disabledWhen: { account: ['guest'] },
  disabledHint: '未登录时不能设置认证状态，请先切换为已登录',
}

REVIEW_STATES['me.enterpriseHome'] = (REVIEW_STATES['me'] ?? [])
  .filter((group) => group.id !== 'wallet')
  .map((group) => (group.id === 'verify' ? ENTERPRISE_VERIFY_GROUP : group))

/** 企业行情与个人行情共用同一套可切换状态 */
REVIEW_STATES['market.enterprise'] = REVIEW_STATES['market'] ?? []
