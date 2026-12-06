import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'
import { walletReviewGroup } from '../reviewStateTypes'

/** wallet 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'me.wallet.open',
    audience: 'individual',
    path: '/me/wallet/open',
    label: '钱包开通引导',
    pageTitle: '开通钱包',
    group: '我的 Tab',
    section: '钱包',
    order: 40.7,
    menuPath: '/me/wallet/open?rv_review=1',
    page: 'WalletOpen',
    visual: false,
  },

  {
    id: 'me.wallet.open.identity',
    audience: 'individual',
    path: '/me/wallet/open/identity',
    label: '钱包身份确认',
    pageTitle: '身份信息确认',
    group: '我的 Tab',
    section: '钱包',
    order: 40.701,
    menuPath: '/me/wallet/open/identity?rv_review=1',
    page: 'WalletOpenIdentity',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.wallet.open.bank',
    audience: 'individual',
    path: '/me/wallet/open/bank',
    label: '钱包绑定银行卡',
    pageTitle: '绑定银行卡',
    group: '我的 Tab',
    section: '钱包',
    order: 40.702,
    menuPath: '/me/wallet/open/bank?rv_review=1',
    page: 'WalletOpenBank',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.wallet.open.signing',
    audience: 'individual',
    path: '/me/wallet/open/signing',
    label: '钱包签约处理',
    pageTitle: '签约处理',
    group: '我的 Tab',
    section: '钱包',
    order: 40.703,
    menuPath: '/me/wallet/open/signing?rv_review=1',
    page: 'WalletOpenSigning',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.wallet.open.agreement',
    audience: 'individual',
    path: '/me/wallet/open/agreement',
    label: '钱包机构协议确认',
    pageTitle: '机构协议确认',
    group: '我的 Tab',
    section: '钱包',
    order: 40.704,
    menuPath: '/me/wallet/open/agreement?rv_review=1',
    page: 'WalletOpenAgreement',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.wallet.open.face',
    audience: 'individual',
    path: '/me/wallet/open/face',
    label: '钱包人脸识别',
    pageTitle: '人脸识别',
    group: '我的 Tab',
    section: '钱包',
    order: 40.705,
    menuPath: '/me/wallet/open/face?rv_review=1',
    page: 'WalletOpenFace',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.wallet.open.result',
    audience: 'individual',
    path: '/me/wallet/open/result',
    label: '钱包开通结果',
    pageTitle: '开通结果',
    group: '我的 Tab',
    section: '钱包',
    order: 40.706,
    menuPath: '/me/wallet/open/result?rv_review=1',
    page: 'WalletOpenResult',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.wallet.open.notice',
    audience: 'individual',
    path: '/agreement/wallet-open',
    label: '钱包开通须知',
    pageTitle: '钱包开通须知',
    group: '我的 Tab',
    section: '钱包',
    order: 40.707,
    page: 'WalletOpenNotice',
    visual: false,
  },

  {
    id: 'me.wallet.open.accountAgreement',
    audience: 'individual',
    path: '/agreement/wallet-account',
    label: '钱包账户专用协议',
    pageTitle: '账户专用协议',
    group: '我的 Tab',
    section: '钱包',
    order: 40.708,
    page: 'WalletAccountAgreement',
    visual: false,
  },

  {
    id: 'me.wallet',
    audience: 'common',
    path: '/me/wallet',
    label: '我的钱包',
    pageTitle: '我的钱包',
    group: '我的 Tab',
    section: '钱包',
    order: 40.72,
    menuPath: '/me/wallet?rv_review=1&rv_wallet=opened',
    page: 'Wallet',
    visual: false,
  },

  {
    id: 'me.gold',
    audience: 'common',
    path: '/me/gold',
    label: '我的购金',
    pageTitle: '我的购金',
    group: '我的 Tab',
    section: '钱包',
    order: 40.73,
    page: 'Holdings',
    visual: false,
  },

  {
    id: 'me.recharge',
    audience: 'common',
    path: '/me/recharge',
    label: '充值',
    pageTitle: '充值',
    group: '我的 Tab',
    section: '钱包',
    order: 40.75,
    page: 'Recharge',
    visual: false,
    hidden: true,
  },

  {
    id: 'me.withdraw',
    audience: 'common',
    path: '/me/withdraw',
    label: '提现',
    pageTitle: '提现',
    group: '我的 Tab',
    section: '钱包',
    order: 40.8,
    page: 'Withdraw',
    visual: false,
    hidden: true,
  },

  {
    id: 'me.recharge.detail',
    audience: 'common',
    path: '/me/recharge/detail',
    label: '充值详情',
    pageTitle: '充值详情',
    group: '我的 Tab',
    section: '钱包',
    order: 40.82,
    page: 'RechargeDetail',
    visual: false,
  },

  {
    id: 'me.withdraw.detail',
    audience: 'common',
    path: '/me/withdraw/detail',
    label: '提现详情',
    pageTitle: '提现详情',
    group: '我的 Tab',
    section: '钱包',
    order: 40.83,
    page: 'WithdrawDetail',
    visual: false,
  },
] as const satisfies readonly RouteMeta[]

/** wallet 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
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

  'me.gold': [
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
  ],

  'me.wallet': [
    walletReviewGroup('仅切换当前钱包页的开通与冻结展示；冻结保留余额和明细查询'),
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
  ],

  'me.recharge.detail': [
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
  ],

  'me.withdraw.detail': [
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
  ],

  'me.wallet.open.signing': [
    {
      id: 'link',
      label: '签约链接',
      hint: '仅影响当前签约页；失效时可重新获取，不会将申请判为开通失败',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随申请' },
        { value: 'valid', label: '有效' },
        { value: 'expired', label: '已失效' },
      ],
    },
  ],

  'me.wallet.open.face': [
    {
      id: 'result',
      label: '识别结果',
      hint: '仅影响当前人脸页；失败表示本次未通过，可点击重新识别',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '正常识别' },
        { value: 'failed', label: '本次识别失败' },
      ],
    },
  ],

  'me.wallet.open.result': [
    {
      id: 'wallet',
      label: '开通结果',
      hint: '仅切换当前结果页的内容与操作按钮',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随申请' },
        { value: 'identity', label: '开通中' },
        { value: 'failed', label: '开通失败' },
        { value: 'opened', label: '开通成功' },
        { value: 'frozen', label: '开通成功 + 冻结' },
      ],
    },
  ],
}
