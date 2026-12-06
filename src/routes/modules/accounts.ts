import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'

/** accounts 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'me.accounts',
    audience: 'individual',
    path: '/me/accounts',
    label: '收款账户',
    group: '我的 Tab',
    section: '收款账户',
    order: 30,
    page: 'BankAccounts',
    visual: false,
  },

  {
    id: 'me.enterpriseAccount',
    audience: 'enterprise',
    path: '/me/accounts/enterprise',
    label: '收款账户',
    group: '我的 Tab',
    section: '收款账户',
    order: 30,
    page: 'EnterpriseReceivingAccount',
    visual: false,
  },

  {
    id: 'me.accountForm',
    audience: 'individual',
    path: '/me/accounts/new',
    label: '添加银行卡',
    group: '我的 Tab',
    section: '收款账户',
    order: 30,
    page: 'BankCardForm',
    visual: false,
  },

  {
    id: 'ship.addresses',
    /** 地址簿个人与企业共用：企业页「寄件地址」入口也走这里 */
    audience: 'common',
    path: '/ship/addresses',
    label: '我的地址',
    group: '我的 Tab',
    section: '寄件地址',
    order: 60,
    page: 'AddressBook',
    shot: 'addresses',
  },

  {
    id: 'ship.addressForm',
    audience: 'common',
    path: '/ship/addresses/form',
    label: '新增地址',
    group: '我的 Tab',
    section: '寄件地址',
    order: 60,
    page: 'AddressForm',
    shot: 'address-form',
  },
] as const satisfies readonly RouteMeta[]

/** accounts 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  'me.accounts': [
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
  ],

  'ship.addresses': [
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
  ],
}
