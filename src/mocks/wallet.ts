import { round2 } from '@/lib/money'

import { createExternalStore } from '@/stores/createExternalStore'
import { tailNo, type BankAccount } from './bankAccounts'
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

/** 未充值过的演示余额 */
const DEFAULT_WALLET_BALANCE: WalletBalance = {
  available: 5821.5,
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

/** 提现成功：同步扣减可用余额 */
export function debitWallet(amount: number) {
  updateWalletBalance((prev) => prev.available - amount)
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
  | 'pendingClaim'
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

export type WithdrawStatus = 'processing' | 'reviewing' | 'success' | 'failed' | 'cancelled'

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
}

export function readRechargeOrder() {
  return readSession<RechargeOrder>(STORAGE_KEYS.RECHARGE_ORDER)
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

/** 提现同步出结果：下单即视为成功并记录到账时间 */
export function createWithdrawOrder(amount: number, account: BankAccount): WithdrawOrder {
  const now = Date.now()
  const order: WithdrawOrder = {
    id: stamp('WD'),
    amount: round2(amount),
    fee: 0,
    arrivedAmount: round2(amount),
    bank: account.bank,
    cardTail: tailNo(account.cardNo),
    status: 'success',
    createdAt: now,
    finishedAt: now,
  }
  writeWithdrawOrder(order)
  return order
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
