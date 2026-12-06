import { states as tradeStates } from './modules/trade'
import { states as marketStates } from './modules/market'
import { states as authStates } from './modules/auth'
import { states as pickupStates } from './modules/pickup'
import { states as meStates } from './modules/me'
import { states as walletStates } from './modules/wallet'
import { states as kycStates } from './modules/kyc'
import { states as accountsStates } from './modules/accounts'
import { states as supportStates } from './modules/support'
import { states as styleGuideStates } from './modules/styleGuide'

import type { ReviewStateGroup } from './reviewStateTypes'

export type { ReviewStateOption, ReviewStateGroup } from './reviewStateTypes'

/** 桌面评审状态注册表：按业务模块拆分后合并，键为路由 id */
export const REVIEW_STATES: Record<string, ReviewStateGroup[]> = {
  ...tradeStates,
  ...marketStates,
  ...authStates,
  ...pickupStates,
  ...meStates,
  ...walletStates,
  ...kycStates,
  ...accountsStates,
  ...supportStates,
  ...styleGuideStates,
}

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
