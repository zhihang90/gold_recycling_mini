import { round2 } from '@/lib/money'

import { createExternalStore } from '@/stores/createExternalStore'
import { tailNo, type BankAccount } from './bankAccounts'
import { appendHoldingLedger } from './holdings'
import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'

/** 专属收款账号：001 + 钱包编号；开户行为备付金集中存款账户 */
export const RECHARGE_PAYEE = {
  holder: '张三',
  accountNo: '001100800123456',
  bank: '支付机构备付金集中存款账户',
  city: '北京市',
} as const

/** 充值限额（可配置） */
export const RECHARGE_RULES = {
  min: 100,
  max: 50000,
  daily: 100000,
  monthly: 500000,
} as const

/** 钱包余额：提现同步出结果，只保留可用余额 */
interface WalletBalance {
  available: number
}

/** 新账号与未开通个人账号的余额均为 0；开通后由充值、退款等资金事件入账。 */
const DEFAULT_WALLET_BALANCE: WalletBalance = {
  available: 0,
}

function readWalletBalance(): WalletBalance {
  const stored = readSession<WalletBalance>(STORAGE_KEYS.WALLET_BALANCE)
  if (!stored || typeof stored.available !== 'number') return { ...DEFAULT_WALLET_BALANCE }
  return { available: stored.available }
}

const walletBalanceStore = createExternalStore<WalletBalance>(readWalletBalance())

/** 订阅余额：钱包 / 我的 / 企业买金共用同一份实时余额 */
export const useWalletBalance = walletBalanceStore.useStore

/** 充值到账：可用余额实时增加 */
export function creditWallet(amount: number) {
  updateWalletBalance((prev) => prev.available + amount)
}

/** 账号播种或重置时同步内存与持久化余额。 */
export function setWalletBalance(amount: number) {
  updateWalletBalance(() => amount)
}

/** 提现成功：同步扣减可用余额 */
export function debitWallet(amount: number) {
  updateWalletBalance((prev) => prev.available - amount)
}

/** 钱包支付：扣减可用余额，并写入「余额变动明细」 */
export function payWithWallet(amount: number, orderId: string) {
  debitWallet(amount)
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const at = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
  appendHoldingLedger({
    id: `lg-${orderId}-wallet`,
    scene: 'wallet-pay',
    title: '购金支付',
    meta: `订单号 ${orderId}`,
    at,
    amount: -round2(amount),
    statusText: '交易成功',
    statusTone: 'success',
  })
}

function updateWalletBalance(next: (prev: WalletBalance) => number) {
  const prev = walletBalanceStore.getState()
  const balance: WalletBalance = {
    available: Math.max(0, round2(next(prev))),
  }
  walletBalanceStore.replace(balance)
  writeSession(STORAGE_KEYS.WALLET_BALANCE, balance)
}

export type RechargeStatus =
  | 'waiting'
  | 'detecting'
  | 'delayed'
  | 'success'
  | 'failed'
  | 'closed'

interface RechargeOrder {
  id: string
  amount: number
  status: RechargeStatus
  createdAt: number
  paidAt?: number
  accountNo: string
}

export type WithdrawStatus = 'processing' | 'success' | 'failed'

interface WithdrawOrder {
  id: string
  amount: number
  fee: number
  arrivedAmount: number
  bank: string
  cardTail: string
  status: WithdrawStatus
  createdAt: number
  finishedAt?: number
}

function stamp(prefix: string) {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${prefix}${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

/** 无会话数据时的样例单，供直达详情 / 演示链接使用 */
export const SAMPLE_RECHARGE_ORDER: RechargeOrder = {
  id: 'R20261126152031',
  amount: 1000,
  status: 'success',
  createdAt: Date.parse('2026-11-26T15:20:31'),
  paidAt: Date.parse('2026-11-26T15:21:02'),
  accountNo: RECHARGE_PAYEE.accountNo,
}

export const SAMPLE_WITHDRAW_ORDER: WithdrawOrder = {
  id: 'WD20261126152031',
  amount: 2000,
  fee: 0,
  arrivedAmount: 2000,
  bank: '招商银行',
  cardTail: '8821',
  status: 'processing',
  createdAt: Date.parse('2026-11-26T15:20:31'),
}

/** 资金流水对应的演示单据，保证从流水进入详情时金额与卡信息一致 */
export const DEMO_RECHARGE_ORDERS: Record<string, RechargeOrder> = {
  'lg-20261130-recharge-waiting': {
    id: 'R20261130091000',
    amount: 500,
    status: 'waiting',
    createdAt: Date.parse('2026-11-30T09:10:00'),
    accountNo: RECHARGE_PAYEE.accountNo,
  },
  'lg-20261129-recharge-detecting': {
    id: 'R20261129142000',
    amount: 2000,
    status: 'detecting',
    createdAt: Date.parse('2026-11-29T14:20:00'),
    paidAt: Date.parse('2026-11-29T14:24:10'),
    accountNo: RECHARGE_PAYEE.accountNo,
  },
  'lg-20261128-recharge-delayed': {
    id: 'R20261128110500',
    amount: 3000,
    status: 'delayed',
    createdAt: Date.parse('2026-11-28T11:05:00'),
    paidAt: Date.parse('2026-11-28T11:09:30'),
    accountNo: RECHARGE_PAYEE.accountNo,
  },
  'lg-20261127-recharge-failed': {
    id: 'R20261127164000',
    amount: 500,
    status: 'failed',
    createdAt: Date.parse('2026-11-27T16:40:00'),
    paidAt: Date.parse('2026-11-27T16:45:00'),
    accountNo: RECHARGE_PAYEE.accountNo,
  },
  'lg-20261126-recharge': {
    id: 'R20261126101208',
    amount: 1000,
    status: 'success',
    createdAt: Date.parse('2026-11-26T10:12:08'),
    paidAt: Date.parse('2026-11-26T10:13:01'),
    accountNo: RECHARGE_PAYEE.accountNo,
  },
  'lg-20261110-recharge': {
    id: 'R20261110182241',
    amount: 10000,
    status: 'success',
    createdAt: Date.parse('2026-11-10T18:22:41'),
    paidAt: Date.parse('2026-11-10T18:23:20'),
    accountNo: RECHARGE_PAYEE.accountNo,
  },
  'lg-20261125-recharge-closed': {
    id: 'R20261125193000',
    amount: 800,
    status: 'closed',
    createdAt: Date.parse('2026-11-25T19:30:00'),
    accountNo: RECHARGE_PAYEE.accountNo,
  },
}

export const DEMO_WITHDRAW_ORDERS: Record<string, WithdrawOrder> = {
  'lg-20261124-withdraw': {
    id: 'WD20261124111805',
    amount: 2000,
    fee: 0,
    arrivedAmount: 2000,
    bank: '招商银行',
    cardTail: '8821',
    status: 'processing',
    createdAt: Date.parse('2026-11-24T11:18:05'),
  },
  'lg-20261112-withdraw': {
    id: 'WD20261112200344',
    amount: 1000,
    fee: 0,
    arrivedAmount: 1000,
    bank: '中国建设银行',
    cardTail: '3390',
    status: 'failed',
    createdAt: Date.parse('2026-11-12T20:03:44'),
    finishedAt: Date.parse('2026-11-14T09:12:00'),
  },
  'lg-20261122-withdraw': {
    id: 'WD20261122103500',
    amount: 5000,
    fee: 0,
    arrivedAmount: 5000,
    bank: '中国工商银行',
    cardTail: '6618',
    status: 'success',
    createdAt: Date.parse('2026-11-22T10:35:00'),
    finishedAt: Date.parse('2026-11-22T14:08:00'),
  },
}

export function readRechargeOrder() {
  return readSession<RechargeOrder>(STORAGE_KEYS.RECHARGE_ORDER)
}

/** 银行/运营确认到账：检测中或延迟状态转成功（幂等） */
export function completeRechargeOrder(id: string): RechargeOrder | undefined {
  const order = readRechargeOrder()
  if (!order || order.id !== id) return undefined
  if (order.status !== 'waiting' && order.status !== 'detecting' && order.status !== 'delayed') {
    return undefined
  }
  const next: RechargeOrder = { ...order, status: 'success', paidAt: Date.now() }
  writeRechargeOrder(next)
  return next
}

function writeRechargeOrder(order: RechargeOrder) {
  writeSession(STORAGE_KEYS.RECHARGE_ORDER, order)
}

export function createRechargeOrder(amount: number): RechargeOrder {
  const order: RechargeOrder = {
    id: stamp('R'),
    amount: round2(amount),
    status: 'detecting',
    createdAt: Date.now(),
    accountNo: RECHARGE_PAYEE.accountNo,
  }
  writeRechargeOrder(order)
  return order
}

export function readWithdrawOrder() {
  return readSession<WithdrawOrder>(STORAGE_KEYS.WITHDRAW_ORDER)
}

function writeWithdrawOrder(order: WithdrawOrder) {
  writeSession(STORAGE_KEYS.WITHDRAW_ORDER, order)
}

/** 提现提交：自动出款，先进入处理中，由银行结果驱动终态 */
export function createWithdrawOrder(amount: number, account: BankAccount): WithdrawOrder {
  const order: WithdrawOrder = {
    id: stamp('WD'),
    amount: round2(amount),
    fee: 0,
    arrivedAmount: round2(amount),
    bank: account.bank,
    cardTail: tailNo(account.cardNo),
    status: 'processing',
    createdAt: Date.now(),
  }
  writeWithdrawOrder(order)
  return order
}

/** 银行到账：写入成功与到账时间（幂等，仅处理中可完成） */
export function completeWithdrawOrder(id: string): WithdrawOrder | undefined {
  const order = readWithdrawOrder()
  if (!order || order.id !== id || order.status !== 'processing') return undefined
  const next: WithdrawOrder = { ...order, status: 'success', finishedAt: Date.now() }
  writeWithdrawOrder(next)
  return next
}

/** 收款账号展示：每 4 位空格分组 */
export function formatAccountNo(accountNo: string) {
  return accountNo.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ')
}

/** 收款账号脱敏：前 4 位 + **** + 后 4 位 */
export function maskAccountNo(accountNo: string) {
  const digits = accountNo.replace(/\D/g, '')
  return `${digits.slice(0, 4)} **** ${digits.slice(-4)}`
}
