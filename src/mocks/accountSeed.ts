import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'
import { enterpriseDemoData, individualDemoData } from './demoAccounts'
import { resetPersonalWalletOpening } from './walletOpening'
import { setWalletBalance } from './wallet'

/**
 * 三账号数据播种。
 *
 * - individual：个人演示账号 A，已实名 + 5 种销售订单状态 + 4 种售后状态 + 开票记录 + 持仓流水；
 * - enterprise：企业演示账号 B，已认证 + 企业订单/核销记录 + 开票记录 + 持仓流水；
 * - new：登录用户 C，空白数据，用于走真实流程。
 *
 * 数据按账号分区，已初始化的账号保留各自改动；SEED_VERSION 升级时刷新演示账号样例。
 */
type AccountSeedKind = 'individual' | 'enterprise' | 'new'

const WALLET_BY_KIND: Record<AccountSeedKind, number> = {
  individual: 0,
  enterprise: 200000,
  new: 0,
}

/** 样例数据版本：升级后强制刷新 A/B，避免老数据挡住新样例 */
const SEED_VERSION = 7
const SEED_VERSION_KEY = 'gold-recycling.seed-version'

function readSeedVersion(): number {
  try {
    return Number(window.localStorage.getItem(SEED_VERSION_KEY) ?? 0)
  } catch {
    return 0
  }
}

function writeSeedVersion() {
  try {
    window.localStorage.setItem(SEED_VERSION_KEY, String(SEED_VERSION))
  } catch {
    // 隐私模式下忽略
  }
}

export function seedAccountIfEmpty(kind: AccountSeedKind) {
  // 以钱包余额是否已存在，判断该账号是否已经初始化过
  const hasWallet = readSession<{ available: number }>(STORAGE_KEYS.WALLET_BALANCE) !== null
  // 演示账号遇到样例升级时强制刷新；新账号只在首次登录时播种
  const outdated = readSeedVersion() < SEED_VERSION
  if (hasWallet && !(outdated && kind !== 'new')) return

  setWalletBalance(WALLET_BY_KIND[kind])
  resetPersonalWalletOpening()
  writeSession(STORAGE_KEYS.CART, [])
  // 个人 A 与新账号 C 初始无收款卡；企业账户沿用现有企业数据，不写个人卡分区。
  if (kind !== 'enterprise') writeSession(STORAGE_KEYS.BANK_ACCOUNTS, [])

  if (kind === 'individual') {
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
    writeSession(STORAGE_KEYS.SALES_ORDERS, [])
    writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, [])
    writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, [])
    writeSession(STORAGE_KEYS.INVOICES, [])
    writeSession(STORAGE_KEYS.AFTER_SALES, [])
    writeSession(STORAGE_KEYS.HOLDINGS_LOTS, [])
    writeSession(STORAGE_KEYS.HOLDINGS_LEDGER, [])
  }

  writeSeedVersion()
}
