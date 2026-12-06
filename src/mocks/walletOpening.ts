import { createExternalStore } from '@/stores/createExternalStore'
import { routePath } from '@/routes/paths'
import { currentAccountScope } from './accountScope'
import { ensureWalletOpeningBankAccount } from './bankAccounts'
import { STORAGE_KEYS } from './keys'
import {
  DEMO_REAL_NAME,
  getAuthSummary,
  getEnterpriseAuthStatus,
  readMember,
  type KycStatus,
  type Member,
  type RealNameAuth,
} from './member'
import { readSession, writeSession } from './storage'

export type PersonalWalletOpeningStatus =
  | 'unopened'
  | 'identity'
  | 'bank-binding'
  | 'signing'
  | 'face-verifying'
  | 'failed'
  | 'opened'

export type WalletUsageStatus = 'normal' | 'frozen'
export type WalletDisplayStatus = 'unopened' | 'opening' | 'failed' | 'opened'

export interface WalletBankDraft {
  accountType: 'personal'
  city: string
  bank: string
  branch: string
  cardNo: string
  reservedPhone: string
}

export interface PersonalWalletOpening {
  status: PersonalWalletOpeningStatus
  usageStatus: WalletUsageStatus
  applicationId?: string
  bank?: WalletBankDraft
  signLinkExpired?: boolean
  signRemainingSeconds?: number
  accountAgreementAccepted?: boolean
  failureReason?: string
  updatedAt?: number
  openedAt?: number
}

export interface WalletViewState {
  identity: 'individual' | 'enterprise' | 'none'
  loggedIn: boolean
  verified: boolean
  displayStatus: WalletDisplayStatus
  usageStatus: WalletUsageStatus
  detailStatus: PersonalWalletOpeningStatus | KycStatus | 'unstarted' | 'unverified'
  application: PersonalWalletOpening | null
}

export interface WalletOperationBlock {
  title: string
  description: string
  actionLabel: string
  path: string
}

export function createDefaultWalletOpening(): PersonalWalletOpening {
  return { status: 'unopened', usageStatus: 'normal' }
}

function readStoredWalletOpening(): PersonalWalletOpening {
  const stored = readSession<PersonalWalletOpening>(STORAGE_KEYS.WALLET_OPENING)
  if (!stored || !stored.status) return createDefaultWalletOpening()
  return { ...createDefaultWalletOpening(), ...stored }
}

let walletOpeningScope = currentAccountScope()
const walletOpeningStore = createExternalStore<PersonalWalletOpening>(readStoredWalletOpening())

/** SPA 内切换账号时重新读取目标账号分区，避免沿用上一账号的申请。 */
function syncWalletOpeningScope() {
  const nextScope = currentAccountScope()
  if (nextScope === walletOpeningScope) return
  walletOpeningScope = nextScope
  walletOpeningStore.replace(readStoredWalletOpening())
}

export function usePersonalWalletOpening(reviewStatus = 'auto') {
  syncWalletOpeningScope()
  const application = walletOpeningStore.useStore()
  return applyPersonalReview(application, reviewStatus)
}

export function readPersonalWalletOpening() {
  syncWalletOpeningScope()
  return walletOpeningStore.getState()
}

export function resetPersonalWalletOpening() {
  return commitWalletOpening(createDefaultWalletOpening())
}

/** 样例账号播种：已开通且正常使用的个人钱包，开户卡快照与收款账户保持同一张卡 */
export function seedPersonalWalletOpened(bank: WalletBankDraft) {
  const now = Date.now()
  return commitWalletOpening({
    status: 'opened',
    usageStatus: 'normal',
    applicationId: 'WO-DEMO-OPENED',
    bank,
    accountAgreementAccepted: true,
    openedAt: now,
    updatedAt: now,
  })
}

function commitWalletOpening(next: PersonalWalletOpening) {
  syncWalletOpeningScope()
  writeSession(STORAGE_KEYS.WALLET_OPENING, next)
  walletOpeningStore.replace(next)
  return next
}

function updateWalletOpening(patch: Partial<PersonalWalletOpening>) {
  return commitWalletOpening({
    ...readPersonalWalletOpening(),
    ...patch,
    updatedAt: Date.now(),
  })
}

function applicationStamp() {
  const date = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `WO${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

export function startPersonalWalletOpening() {
  const current = readPersonalWalletOpening()
  if (current.status === 'opened') return current
  return updateWalletOpening({
    status: 'identity',
    applicationId: current.applicationId ?? applicationStamp(),
    failureReason: undefined,
  })
}

export function confirmWalletIdentity() {
  return updateWalletOpening({ status: 'bank-binding' })
}

export function saveWalletBankDraft(bank: WalletBankDraft) {
  return updateWalletOpening({ bank })
}

export function submitWalletBank(bank: WalletBankDraft) {
  return updateWalletOpening({
    status: 'signing',
    bank,
    signLinkExpired: false,
    signRemainingSeconds: 900,
    accountAgreementAccepted: false,
    failureReason: undefined,
  })
}

export function renewWalletSignLink() {
  return updateWalletOpening({ signLinkExpired: false, signRemainingSeconds: 900 })
}

export function saveWalletAgreementAcceptance(accepted: boolean) {
  return updateWalletOpening({ accountAgreementAccepted: accepted })
}

export function confirmWalletAgreement() {
  return updateWalletOpening({ status: 'face-verifying', accountAgreementAccepted: true })
}

export function restartPersonalWalletOpening() {
  return updateWalletOpening({
    status: 'identity',
    signLinkExpired: false,
    signRemainingSeconds: 900,
    accountAgreementAccepted: false,
    failureReason: undefined,
  })
}

export function setPersonalWalletUsageStatus(usageStatus: WalletUsageStatus) {
  const current = readPersonalWalletOpening()
  if (current.status !== 'opened') return current
  return updateWalletOpening({ usageStatus })
}

/** 开通成功与开户卡写入保持同一次业务动作，重复进入不会重复申请或加卡。 */
export function completePersonalWalletOpening() {
  const current = readPersonalWalletOpening()
  if (current.status === 'opened') return current
  if (current.status !== 'face-verifying') throw new Error('请先完成机构协议确认')
  if (!current.bank) throw new Error('请先完成银行卡绑定')

  const member = readMember()
  ensureWalletOpeningBankAccount({
    holder: member?.realNameAuth?.name ?? '',
    cardNo: current.bank.cardNo,
    bank: current.bank.bank,
    city: current.bank.city,
  })

  if (!readSession(STORAGE_KEYS.WALLET_BALANCE)) {
    writeSession(STORAGE_KEYS.WALLET_BALANCE, { available: 0 })
  }

  return updateWalletOpening({
    status: 'opened',
    usageStatus: 'normal',
    failureReason: undefined,
    openedAt: current.openedAt ?? Date.now(),
  })
}

function personalDisplayStatus(status: PersonalWalletOpeningStatus): WalletDisplayStatus {
  if (status === 'unopened' || status === 'failed' || status === 'opened') return status
  return 'opening'
}

function enterpriseDisplayStatus(status: KycStatus | 'unstarted'): WalletDisplayStatus {
  if (status === 'passed') return 'opened'
  if (status === 'rejected') return 'failed'
  if (status === 'unstarted') return 'unopened'
  return 'opening'
}

/** 未登录或未实名账号打开评审链接时，仍提供完整只读实名资料。 */
export const REVIEW_WALLET_REAL_NAME: RealNameAuth = {
  name: DEMO_REAL_NAME.name,
  idNo: DEMO_REAL_NAME.idNo,
  idFront: DEMO_REAL_NAME.photos.front,
  idBack: DEMO_REAL_NAME.photos.back,
  verifiedAt: Date.UTC(2026, 0, 1),
}

const REVIEW_BANK: WalletBankDraft = {
  accountType: 'personal',
  city: '广东 深圳',
  bank: '中国工商银行',
  branch: '深圳福田支行',
  cardNo: '6222020000000000',
  reservedPhone: '13800138000',
}

function applyPersonalReview(
  application: PersonalWalletOpening,
  reviewStatus?: string,
): PersonalWalletOpening {
  if (!reviewStatus || reviewStatus === 'auto') return application
  if (reviewStatus === 'frozen') {
    return { ...application, status: 'opened', usageStatus: 'frozen' }
  }
  const allowed: PersonalWalletOpeningStatus[] = [
    'unopened',
    'identity',
    'bank-binding',
    'signing',
    'face-verifying',
    'failed',
    'opened',
  ]
  if (!allowed.includes(reviewStatus as PersonalWalletOpeningStatus)) return application
  const next: PersonalWalletOpening = {
    ...application,
    status: reviewStatus as PersonalWalletOpeningStatus,
    usageStatus: 'normal',
    failureReason:
      reviewStatus === 'failed'
        ? (application.failureReason ?? '机构核验未通过，请核对开户资料后重新申请。')
        : application.failureReason,
  }
  // 中间态评审只补展示快照，页面继续统一脱敏；不写回账号业务存储。
  if ((next.status === 'signing' || next.status === 'face-verifying') && !next.bank) {
    next.bank = { ...REVIEW_BANK }
  }
  return next
}

/** 个人读取持久化申请；企业只映射原认证状态。评审值仅覆盖个人展示，不写回业务数据。 */
export function getWalletViewState(member: Member | null, reviewStatus = 'auto'): WalletViewState {
  const auth = getAuthSummary(member)
  if (auth.identity === 'enterprise') {
    const status = getEnterpriseAuthStatus(member)
    return {
      identity: 'enterprise',
      loggedIn: Boolean(member),
      verified: status === 'passed',
      displayStatus: enterpriseDisplayStatus(status),
      usageStatus: 'normal',
      detailStatus: status,
      application: null,
    }
  }

  const reviewingPersonal = reviewStatus !== 'auto'
  if ((auth.identity === 'individual' && auth.status === 'passed') || reviewingPersonal) {
    const application = applyPersonalReview(readPersonalWalletOpening(), reviewStatus)
    return {
      identity: 'individual',
      /** 显式评审态只构造个人展示快照，不受当前账号登录与实名进度限制。 */
      loggedIn: true,
      verified: true,
      displayStatus: personalDisplayStatus(application.status),
      usageStatus: application.usageStatus,
      detailStatus: application.status,
      application,
    }
  }

  return {
    identity: auth.identity === 'individual' ? 'individual' : 'none',
    loggedIn: Boolean(member),
    verified: false,
    displayStatus: 'unopened',
    usageStatus: 'normal',
    detailStatus: 'unverified',
    application: null,
  }
}

export function walletStatusLabel(state: WalletViewState) {
  if (state.displayStatus === 'opened' && state.usageStatus === 'frozen') return '钱包冻结'
  if (state.displayStatus === 'opened') return '已开通'
  if (state.displayStatus === 'opening') return '开通中'
  if (state.displayStatus === 'failed') return '开通失败'
  return '未开通'
}

export function personalWalletOpeningPath(
  status: PersonalWalletOpeningStatus,
  reviewStatus = 'auto',
) {
  let path: string
  switch (status) {
    case 'identity':
      path = routePath('me.wallet.open.identity')
      break
    case 'bank-binding':
      path = routePath('me.wallet.open.bank')
      break
    case 'signing':
      path = routePath('me.wallet.open.signing')
      break
    case 'face-verifying':
      path = routePath('me.wallet.open.face')
      break
    case 'failed':
      path = routePath('me.wallet.open.result')
      break
    case 'opened':
      path = routePath('me.wallet')
      break
    default:
      path = routePath('me.wallet.open')
  }
  return reviewStatus === 'auto'
    ? path
    : `${path}?rv_wallet=${encodeURIComponent(reviewStatus)}`
}

export function walletEntryPath(state: WalletViewState) {
  if (state.identity === 'enterprise') {
    const status = state.detailStatus as KycStatus | 'unstarted'
    if (status === 'passed') return routePath('me.wallet')
    if (status === 'pending' || status === 'reviewing') {
      return routePath('me.enterprise.detail')
    }
    if (status === 'pending-bank') return routePath('me.enterprise.bankVerify')
    return routePath('me.enterprise')
  }
  if (!state.loggedIn) return routePath('login')
  if (state.identity === 'none') return routePath('me.auth.type')
  if (!state.verified) return routePath('me.auth')
  return personalWalletOpeningPath(state.detailStatus as PersonalWalletOpeningStatus)
}

export function getPersonalWalletOpeningAccessBlock(
  state: WalletViewState,
): WalletOperationBlock | null {
  if (state.loggedIn && state.identity === 'individual' && state.verified) return null
  if (state.identity === 'enterprise' && state.displayStatus === 'opened') {
    return {
      title: '当前为企业账号',
      description: '企业认证已通过，请直接使用企业钱包，无需进行个人钱包开通。',
      actionLabel: '进入企业钱包',
      path: routePath('me.wallet'),
    }
  }
  return getWalletOperationBlock(state)
}

/** 充值、提现、支付密码与钱包支付共用的前置拦截口径。 */
export function getWalletOperationBlock(state: WalletViewState): WalletOperationBlock | null {
  if (!state.loggedIn) {
    return {
      title: '请先登录',
      description: '登录后可继续使用钱包服务。',
      actionLabel: '去登录',
      path: routePath('login'),
    }
  }
  if (state.identity === 'none') {
    return {
      title: '需先完成认证',
      description: '完成个人实名或企业认证后，可按页面指引进度开通钱包。',
      actionLabel: '去认证',
      path: routePath('me.auth.type'),
    }
  }
  if (state.identity === 'individual' && !state.verified) {
    return {
      title: '需先完成个人实名',
      description: '个人实名通过后可申请开通钱包。',
      actionLabel: '继续实名',
      path: routePath('me.auth'),
    }
  }
  if (state.displayStatus === 'opened' && state.usageStatus === 'normal') return null
  if (state.displayStatus === 'opened') {
    return {
      title: '钱包已冻结',
      description: '当前可查看余额与明细，充值、提现、钱包支付及支付密码操作暂不可用；已有订单售后退款仍可入账。',
      actionLabel: '查看钱包',
      path: routePath('me.wallet'),
    }
  }
  if (state.displayStatus === 'opening') {
    return {
      title: '钱包开通中',
      description:
        state.identity === 'enterprise'
          ? '企业认证完成后钱包自动开通，请继续完成现有认证流程。'
          : '当前申请尚未完成，继续办理后才可使用资金服务。',
      actionLabel: state.identity === 'enterprise' ? '继续企业认证' : '继续开通',
      path: walletEntryPath(state),
    }
  }
  if (state.displayStatus === 'failed') {
    return {
      title: '钱包开通失败',
      description:
        state.identity === 'enterprise'
          ? '企业认证已驳回，请查看原因并修改认证资料。'
          : '请查看机构返回的失败原因，按页面指引进度重新办理。',
      actionLabel: state.identity === 'enterprise' ? '查看驳回原因' : '查看原因',
      path: walletEntryPath(state),
    }
  }
  return {
    title: state.identity === 'enterprise' ? '企业钱包未开通' : '钱包尚未开通',
    description:
      state.identity === 'enterprise'
        ? '完成企业认证后钱包自动开通。'
        : '完成身份确认、绑卡、签约与人脸核验后，即可使用钱包服务。',
    actionLabel: state.identity === 'enterprise' ? '去企业认证' : '去开通',
    path: walletEntryPath(state),
  }
}

export function maskWalletName(name: string) {
  if (!name) return '—'
  if (name.length === 1) return `${name}*`
  return `${name.slice(0, 1)}${'*'.repeat(Math.max(1, name.length - 1))}`
}

export function maskWalletId(idNo: string) {
  if (!idNo) return '—'
  return `${idNo.slice(0, 4)} ********** ${idNo.slice(-4)}`
}
