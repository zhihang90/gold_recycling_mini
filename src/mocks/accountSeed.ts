import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'
import { enterpriseDemoData, individualDemoData, newUserTitles } from './demoAccounts'

/**
 * 三账号数据播种。
 *
 * - individual：个人演示账号 A，已实名 + 6 种销售订单 + 3 种开票状态 + 持仓流水；
 * - enterprise：企业演示账号 B，已认证 + 企业订单/核销记录 + 3 种开票状态 + 持仓流水；
 * - new：登录用户 C，空白数据（仅一条个人抬头），用于走真实流程。
 *
 * 数据按账号分区，已初始化的账号保留各自改动；SEED_VERSION 升级时刷新演示账号样例。
 */
type AccountSeedKind = 'individual' | 'enterprise' | 'new'

const WALLET_BY_KIND: Record<AccountSeedKind, number> = {
  individual: 5821.5,
  enterprise: 200000,
  new: 0,
}

/** 样例数据版本：升级后强制刷新 A/B，避免老数据挡住新样例 */
const SEED_VERSION = 2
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

  writeSession(STORAGE_KEYS.WALLET_BALANCE, { available: WALLET_BY_KIND[kind] })
  writeSession(STORAGE_KEYS.CART, [])

  if (kind === 'individual') {
    const data = individualDemoData()
    writeSession(STORAGE_KEYS.SALES_ORDERS, data.salesOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, data.enterpriseOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, data.pickupRecords)
    writeSession(STORAGE_KEYS.INVOICES, data.invoices)
    writeSession(STORAGE_KEYS.HOLDINGS_LOTS, data.holdingLots)
    writeSession(STORAGE_KEYS.HOLDINGS_LEDGER, data.holdingLedger)
    // A 的抬头沿用默认种子（个人默认 + 企业专票/普票）
  } else if (kind === 'enterprise') {
    const data = enterpriseDemoData()
    writeSession(STORAGE_KEYS.SALES_ORDERS, data.salesOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, data.enterpriseOrders)
    writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, data.pickupRecords)
    writeSession(STORAGE_KEYS.INVOICES, data.invoices)
    writeSession(STORAGE_KEYS.INVOICE_TITLES, data.titles)
    writeSession(STORAGE_KEYS.HOLDINGS_LOTS, data.holdingLots)
    writeSession(STORAGE_KEYS.HOLDINGS_LEDGER, data.holdingLedger)
  } else {
    writeSession(STORAGE_KEYS.SALES_ORDERS, [])
    writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, [])
    writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, [])
    writeSession(STORAGE_KEYS.INVOICES, [])
    writeSession(STORAGE_KEYS.INVOICE_TITLES, newUserTitles())
    writeSession(STORAGE_KEYS.HOLDINGS_LOTS, [])
    writeSession(STORAGE_KEYS.HOLDINGS_LEDGER, [])
  }

  writeSeedVersion()
}
