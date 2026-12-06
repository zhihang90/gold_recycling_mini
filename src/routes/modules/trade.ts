import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'

/** trade 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'buy',
    audience: 'individual',
    path: '/buy',
    /** 左栏评审菜单区分个人 / 企业两条买金线；底部 Tab 仍统一叫「买金」 */
    label: '个人买金',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 10,
    tab: { label: '买金', icon: 'gold', order: 3 },
    page: 'Buy',
  },

  {
    id: 'buy.enterprise',
    audience: 'enterprise',
    /** 企业买金独立页面，避开 /buy/:productId 动态段 */
    path: '/buy-enterprise',
    label: '企业买金',
    group: '买金与购物车 Tab',
    section: '企业买金',
    order: 11,
    page: 'BuyEnterprise',
  },

  {
    id: 'buy.enterprise.checkout',
    audience: 'enterprise',
    /** 企业确认订单：固定服务点自提 + 仅钱包支付，与个人邮寄结算完全分开 */
    path: '/buy-enterprise/checkout',
    label: '企业确认订单',
    pageTitle: '确认订单',
    group: '买金与购物车 Tab',
    section: '企业买金',
    order: 11.1,
    menuPath: '/buy-enterprise/checkout?grams=100',
    page: 'BuyEnterpriseCheckout',
    visual: false,
    flowStep: true,
  },

  {
    id: 'buy.enterprise.success',
    audience: 'enterprise',
    /** 企业支付成功：自提文案与个人邮寄成功页分开 */
    path: '/buy-enterprise/success',
    label: '企业支付成功',
    pageTitle: '支付成功',
    group: '买金与购物车 Tab',
    section: '企业买金',
    order: 11.2,
    menuPath: '/buy-enterprise/success?demo=success',
    page: 'BuyEnterpriseSuccess',
    visual: false,
    flowStep: true,
  },

  {
    id: 'buy.enterprise.agreement',
    audience: 'enterprise',
    /** 企业协议阅读：三份企业购金协议，滚动到底后确认 */
    path: '/buy-enterprise/agreement',
    label: '企业协议阅读',
    pageTitle: '阅读并同意相关协议',
    group: '买金与购物车 Tab',
    section: '企业买金',
    order: 11.3,
    menuPath: '/buy-enterprise/agreement?grams=100',
    page: 'BuyEnterpriseAgreement',
    visual: false,
  },

  {
    id: 'orders.enterprise',
    audience: 'enterprise',
    /** 企业订单列表：仅企业购金订单，状态只有全部/待提货/已提货 */
    path: '/enterprise-orders',
    label: '企业订单',
    pageTitle: '企业订单',
    group: '买金与购物车 Tab',
    section: '企业买金',
    order: 11.4,
    page: 'EnterpriseOrders',
    visual: false,
  },

  {
    id: 'orders.enterprise.detail',
    audience: 'enterprise',
    path: '/enterprise-orders/:orderId',
    label: '企业订单详情',
    pageTitle: '订单详情',
    group: '买金与购物车 Tab',
    section: '企业买金',
    order: 11.5,
    menuPath: '/enterprise-orders/EO20261127001',
    page: 'EnterpriseOrderDetail',
    visual: false,
  },

  {
    id: 'buy.detail',
    audience: 'individual',
    path: '/buy/:productId',
    label: '商品详情',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 11,
    menuPath: '/buy/bar-20g',
    page: 'BuyDetail',
    visual: false,
  },

  {
    id: 'cart',
    audience: 'individual',
    path: '/cart',
    label: '购物车',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 12,
    tab: { label: '购物车', icon: 'cart', order: 4 },
    page: 'Cart',
  },

  {
    id: 'checkout',
    audience: 'individual',
    path: '/checkout',
    label: '确认订单',
    pageTitle: '确认订单',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 13,
    menuPath: '/checkout?demo=checkout',
    page: 'BuyCheckout',
    visual: false,
    flowStep: true,
  },

  {
    id: 'checkout.success',
    audience: 'individual',
    path: '/checkout/success',
    label: '支付成功',
    pageTitle: '支付成功',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 14,
    menuPath: '/checkout/success?demo=success',
    page: 'BuyCheckoutSuccess',
    visual: false,
    flowStep: true,
  },

  {
    id: 'orders.detail',
    audience: 'individual',
    path: '/orders/:orderId',
    label: '订单详情',
    pageTitle: '订单详情',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 16,
    menuPath: '/orders/SO20261105003',
    page: 'BuyOrderDetail',
    visual: false,
  },

  {
    id: 'orders.buy.afterSaleApply',
    audience: 'individual',
    path: '/orders/buy/after-sale/apply',
    label: '申请售后',
    pageTitle: '申请售后',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 25,
    page: 'BuyAfterSaleApply',
    menuPath: '/orders/buy/after-sale/apply?orderId=SO20261128007&rv_review=1&rv_state=form',
    visual: false,
    flowStep: true,
  },

  {
    id: 'orders.buy.afterSaleDetail',
    audience: 'individual',
    path: '/orders/buy/after-sale/detail',
    label: '售后进度',
    pageTitle: '售后进度',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 26,
    page: 'BuyAfterSaleDetail',
    menuPath: '/orders/buy/after-sale/detail?id=AS20261129001',
    visual: false,
    flowStep: true,
  },

  {
    id: 'orders.buy.entry',
    audience: 'individual',
    path: '/orders?type=sales',
    label: '购买订单',
    group: '买金与购物车 Tab',
    section: '个人买金',
    order: 15,
    page: 'Orders',
  },
] as const satisfies readonly RouteMeta[]

/** trade 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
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

  'orders.enterprise': [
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
  ],

  'orders.enterprise.detail': [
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
  ],

  'buy.enterprise.checkout': [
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
  ],

  'orders.buy.afterSaleApply': [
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
  ],

  'buy.enterprise.agreement': [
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
  ],
}
