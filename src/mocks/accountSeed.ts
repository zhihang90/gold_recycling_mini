import type { BankAccount } from './bankAccounts'
import { currentAccountScope } from './accountScope'
import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'
import { enterpriseDemoData, individualDemoData } from './demoAccounts'
import { resetPersonalWalletOpening, seedPersonalWalletOpened } from './walletOpening'
import { setWalletBalance } from './wallet'

/**
 * 三账号数据播种。
 *
 * - individual：个人演示账号 A，已实名 + 已开通钱包与收款卡 + 6 种销售订单状态 + 5 种售后结果
 *   + 开票记录 + 持仓流水；
 * - enterprise：企业演示账号 B，已认证 + 企业钱包余额 + 企业订单/核销记录 + 开票记录 + 持仓流水；
 * - new：登录用户 C，空白钱包与数据，用于走真实流程。
 *
 * 数据按账号分区，已初始化的账号保留各自改动；SEED_VERSION 升级时逐个演示账号刷新样例。
 */
type AccountSeedKind = 'individual' | 'enterprise' | 'new'

const WALLET_BY_KIND: Record<AccountSeedKind, number> = {
  individual: 12800,
  enterprise: 200000,
  new: 0,
}

/** 个人示例账号的开户卡：钱包开通快照与收款账户共用一张卡，提现时不会出现两套卡 */
const INDIVIDUAL_BANK: BankAccount = {
  id: 'bank-individual-default',
  holder: '张三',
  cardNo: '6222020200112233',
  bank: '中国工商银行',
  city: '广东 深圳',
  isDefault: true,
}

/** 样例数据版本：升级后强制刷新 A/B，避免老数据挡住新样例 */
const SEED_VERSION = 8
const SEED_VERSION_KEY = 'gold-recycling.seed-version'

/** 版本按账号记录：避免只登录过 A 账号时，B 账号的旧样例不会随版本升级刷新 */
function seedVersionKey() {
  return `${SEED_VERSION_KEY}::${currentAccountScope()}`
}

function readSeedVersion(): number {
  try {
    return Number(window.localStorage.getItem(seedVersionKey()) ?? 0)
  } catch {
    return 0
  }
}

function writeSeedVersion() {
  try {
    window.localStorage.setItem(seedVersionKey(), String(SEED_VERSION))
  } catch {
    // 隐私模式下忽略
  }
}

/** @returns 是否写入了样例数据（样例版本升级后会重新播种） */
export function seedAccountIfEmpty(kind: AccountSeedKind): boolean {
  // 以钱包余额是否已存在，判断该账号是否已经初始化过
  const hasWallet = readSession<{ available: number }>(STORAGE_KEYS.WALLET_BALANCE) !== null
  // 演示账号遇到样例升级时强制刷新；新账号只在首次登录时播种
  const outdated = readSeedVersion() < SEED_VERSION
  if (hasWallet && !(outdated && kind !== 'new')) return false

  setWalletBalance(WALLET_BY_KIND[kind])
  resetPersonalWalletOpening()
  writeSession(STORAGE_KEYS.CART, [])

  if (kind === 'individual') {
    // 个人 A：已开通钱包并预置一张收款卡，充值、提现、支付密码可直接评审
    writeSession(STORAGE_KEYS.BANK_ACCOUNTS, [{ ...INDIVIDUAL_BANK }])
    seedPersonalWalletOpened({
      accountType: 'personal',
      city: INDIVIDUAL_BANK.city,
      bank: INDIVIDUAL_BANK.bank,
      branch: '深圳福田支行',
      cardNo: INDIVIDUAL_BANK.cardNo,
      reservedPhone: '13800138000',
    })
    const data = individualDemoData()
    writeSession(STORAGE_KEYS.SALES_ORDERS, data.salesOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, data.enterpriseOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, data.pickupRecords)
    writeSession(STORAGE_KEYS.INVOICES, data.invoices)
    writeSession(STORAGE_KEYS.AFTER_SALES, data.afterSales)
    writeSession(STORAGE_KEYS.HOLDINGS_LOTS, data.holdingLots)
    writeSession(STORAGE_KEYS.HOLDINGS_LEDGER, data.holdingLedger)
  } else if (kind === 'enterprise') {
    const data = enterpriseDemoData()
    writeSession(STORAGE_KEYS.SALES_ORDERS, data.salesOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, data.enterpriseOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, data.pickupRecords)
    writeSession(STORAGE_KEYS.INVOICES, data.invoices)
    writeSession(STORAGE_KEYS.AFTER_SALES, data.afterSales)
    writeSession(STORAGE_KEYS.HOLDINGS_LOTS, data.holdingLots)
    writeSession(STORAGE_KEYS.HOLDINGS_LEDGER, data.holdingLedger)
  } else {
    // 新账号 C 初始无收款卡；企业账号沿用企业侧账户数据，走上一分支不写个人卡分区
    writeSession(STORAGE_KEYS.BANK_ACCOUNTS, [])
    writeSession(STORAGE_KEYS.SALES_ORDERS, [])
    writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, [])
    writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, [])
    writeSession(STORAGE_KEYS.INVOICES, [])
    writeSession(STORAGE_KEYS.AFTER_SALES, [])
    writeSession(STORAGE_KEYS.HOLDINGS_LOTS, [])
    writeSession(STORAGE_KEYS.HOLDINGS_LEDGER, [])
  }

  writeSeedVersion()
  return true
}
