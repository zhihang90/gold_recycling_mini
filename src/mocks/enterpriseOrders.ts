import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'
import { enterpriseSalePriceOf } from './pricing'
import { salesTimeNow } from './salesOrders'
import { ENTERPRISE_PICKUP_POINT } from './enterprisePickup'
import type { OrderStatusTone } from '@/lib/statusTone'

/**
 * 企业购金订单：服务点自提 + 钱包立即支付，
 * 因此状态只有「待提货 / 已提货」，不存在待付款、待发货、待收货与售后。
 */
export type EnterpriseOrderStatus = 'pending-pickup' | 'picked-up'

export interface EnterpriseOrder {
  id: string
  status: EnterpriseOrderStatus
  /** 购买克重：企业采购按克重下单，整单一件 */
  grams: number
  total: number
  createdAt: string
  paidAt: string
  /** 到店出示的提货核销码 */
  pickupCode: string
  companyName?: string
  contactName: string
  contactPhone: string
  pickedUpAt?: string
  /** 门店核销人姓名，扫码核销时写入 */
  pickedUpBy?: string
}

export const ENTERPRISE_STATUS_LABEL: Record<EnterpriseOrderStatus, string> = {
  'pending-pickup': '待提货',
  'picked-up': '已提货',
}

export const ENTERPRISE_STATUS_TONE: Record<EnterpriseOrderStatus, OrderStatusTone> = {
  'pending-pickup': 'success',
  'picked-up': 'muted',
}

export const ENTERPRISE_FILTERS: { value: 'all' | EnterpriseOrderStatus; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'pending-pickup', label: '待提货' },
  { value: 'picked-up', label: '已提货' },
]

const DEMO_COMPANY = '深圳市宏远珠宝有限公司'
const DEMO_CONTACT = '李伟'
const DEMO_CONTACT_PHONE = '13900139000'

/** 门店核销员：原型固定为水贝展厅值班人员 */
export const PICKUP_VERIFIER = {
  name: '王芳',
  store: ENTERPRISE_PICKUP_POINT.name,
} as const

/** 以今天为基准生成演示核销时间，保证「今天 / 昨天 / 近7天 / 近一月」筛选始终有数据 */
function pickupTimeDaysAgo(daysAgo: number, hour: number, minute: number) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(hour)}:${pad(minute)}`
}

/** 演示订单：覆盖待提货与已提货两种状态，便于直接评审 */
const DEMO_ENTERPRISE_ORDERS: EnterpriseOrder[] = [
  {
    id: 'EO20261127001',
    status: 'pending-pickup',
    grams: 100,
    total: enterpriseSalePriceOf(100),
    createdAt: '2026-11-27 10:12',
    paidAt: '2026-11-27 10:12',
    pickupCode: '8632 1590',
    companyName: DEMO_COMPANY,
    contactName: DEMO_CONTACT,
    contactPhone: DEMO_CONTACT_PHONE,
  },
  {
    id: 'EO20261120003',
    status: 'pending-pickup',
    grams: 500,
    total: enterpriseSalePriceOf(500),
    createdAt: '2026-11-20 09:18',
    paidAt: '2026-11-20 09:18',
    pickupCode: '5138 9024',
    companyName: DEMO_COMPANY,
    contactName: DEMO_CONTACT,
    contactPhone: DEMO_CONTACT_PHONE,
  },
  {
    id: 'EO20261118002',
    status: 'picked-up',
    grams: 300,
    total: enterpriseSalePriceOf(300),
    createdAt: '2026-11-18 14:30',
    paidAt: '2026-11-18 14:30',
    pickupCode: '7204 8863',
    companyName: DEMO_COMPANY,
    contactName: DEMO_CONTACT,
    contactPhone: DEMO_CONTACT_PHONE,
    pickedUpAt: pickupTimeDaysAgo(6, 11, 5),
    pickedUpBy: PICKUP_VERIFIER.name,
  },
]

export function readEnterpriseOrders(): EnterpriseOrder[] {
  return readSession<EnterpriseOrder[]>(STORAGE_KEYS.ENTERPRISE_ORDERS) ?? DEMO_ENTERPRISE_ORDERS
}

export function writeEnterpriseOrders(orders: EnterpriseOrder[]) {
  writeSession(STORAGE_KEYS.ENTERPRISE_ORDERS, orders)
}

export function findEnterpriseOrder(id: string) {
  return (
    readEnterpriseOrders().find((order) => order.id === id) ??
    DEMO_ENTERPRISE_ORDERS.find((order) => order.id === id)
  )
}

/** 更新单笔企业订单并落盘，返回更新后的订单 */
function updateEnterpriseOrder(
  id: string,
  patch: Partial<EnterpriseOrder>,
): EnterpriseOrder | undefined {
  const next = readEnterpriseOrders().map((order) =>
    order.id === id ? { ...order, ...patch } : order,
  )
  writeEnterpriseOrders(next)
  return next.find((order) => order.id === id)
}

interface NewEnterpriseOrderInput {
  grams: number
  total: number
  companyName?: string
  contactName: string
  contactPhone: string
}

/** 提货码：8 位数字，按 4 位分组展示 */
function randomPickupCode() {
  const digits = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join('')
  return `${digits.slice(0, 4)} ${digits.slice(4)}`
}

/** 钱包扣款成功即落一笔「待提货」订单 */
export function createEnterpriseOrder(input: NewEnterpriseOrderInput): EnterpriseOrder {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  const prefix = `EO${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
  const seq = readEnterpriseOrders().filter((order) => order.id.startsWith(prefix)).length + 1
  const time = salesTimeNow()

  return {
    id: `${prefix}${String(seq).padStart(3, '0')}`,
    status: 'pending-pickup',
    grams: input.grams,
    total: input.total,
    createdAt: time,
    paidAt: time,
    pickupCode: randomPickupCode(),
    companyName: input.companyName,
    contactName: input.contactName,
    contactPhone: input.contactPhone,
  }
}

/** 提货核销记录：门店扫码核销成功后写入一条 */
export interface EnterprisePickupRecord {
  id: string
  orderId: string
  companyName: string
  grams: number
  total: number
  verifierName: string
  verifierStore: string
  verifiedAt: string
}

/** 演示核销记录：覆盖今天、昨天、近7天、近一月与更早，便于直接评审筛选 */
const DEMO_PICKUP_RECORDS: EnterprisePickupRecord[] = [
  {
    id: 'PK-TODAY-01',
    orderId: 'EO20261127001',
    companyName: DEMO_COMPANY,
    grams: 100,
    total: enterpriseSalePriceOf(100),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(0, 9, 12),
  },
  {
    id: 'PK-TODAY-02',
    orderId: 'EO20261126008',
    companyName: '深圳市金瑞祥珠宝有限公司',
    grams: 200,
    total: enterpriseSalePriceOf(200),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(0, 8, 35),
  },
  {
    id: 'PK-YESTERDAY-01',
    orderId: 'EO20261126005',
    companyName: '广州金叶首饰有限公司',
    grams: 350,
    total: enterpriseSalePriceOf(350),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(1, 16, 20),
  },
  {
    id: 'PK-YESTERDAY-02',
    orderId: 'EO20261125012',
    companyName: '东莞市金鼎珠宝有限公司',
    grams: 50,
    total: enterpriseSalePriceOf(50),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(1, 10, 8),
  },
  {
    id: 'PK-RECENT-01',
    orderId: 'EO20261124009',
    companyName: '深圳市福泰金行有限公司',
    grams: 500,
    total: enterpriseSalePriceOf(500),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(3, 14, 45),
  },
  {
    id: 'PK-RECENT-02',
    orderId: 'EO20261122006',
    companyName: DEMO_COMPANY,
    grams: 80,
    total: enterpriseSalePriceOf(80),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(5, 11, 30),
  },
  {
    id: 'PK-RECENT-03',
    orderId: 'EO20261118002',
    companyName: DEMO_COMPANY,
    grams: 300,
    total: enterpriseSalePriceOf(300),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(6, 11, 5),
  },
  {
    id: 'PK-MONTH-01',
    orderId: 'EO20261115003',
    companyName: '深圳市金瑞祥珠宝有限公司',
    grams: 120,
    total: enterpriseSalePriceOf(120),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(12, 15, 10),
  },
  {
    id: 'PK-MONTH-02',
    orderId: 'EO20261101007',
    companyName: '广州金叶首饰有限公司',
    grams: 1000,
    total: enterpriseSalePriceOf(1000),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(25, 10, 0),
  },
  {
    id: 'PK-EARLY-01',
    orderId: 'EO20261020004',
    companyName: '东莞市金鼎珠宝有限公司',
    grams: 60,
    total: enterpriseSalePriceOf(60),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: pickupTimeDaysAgo(40, 9, 20),
  },
]

export function readPickupRecords(): EnterprisePickupRecord[] {
  return (
    readSession<EnterprisePickupRecord[]>(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS) ??
    DEMO_PICKUP_RECORDS
  )
}

function writePickupRecords(records: EnterprisePickupRecord[]) {
  writeSession(STORAGE_KEYS.ENTERPRISE_PICKUP_RECORDS, records)
}

type PickupVerifyResult =
  | { ok: true; order: EnterpriseOrder; record: EnterprisePickupRecord }
  | { ok: false; reason: 'not-found' }
  | { ok: false; reason: 'already'; order: EnterpriseOrder }

/** 扫码核销：仅「待提货」订单可以核销，成功后同步订单状态并写入核销记录 */
export function verifyEnterprisePickup(orderId: string): PickupVerifyResult {
  const order = findEnterpriseOrder(orderId)
  if (!order) return { ok: false, reason: 'not-found' }
  if (order.status === 'picked-up') return { ok: false, reason: 'already', order }

  const verifiedAt = salesTimeNow()
  const updated = updateEnterpriseOrder(order.id, {
    status: 'picked-up',
    pickedUpAt: verifiedAt,
    pickedUpBy: PICKUP_VERIFIER.name,
  })
  if (!updated) return { ok: false, reason: 'not-found' }

  const record: EnterprisePickupRecord = {
    id: `PK${Date.now()}`,
    orderId: updated.id,
    companyName: updated.companyName ?? '',
    grams: updated.grams,
    total: updated.total,
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt,
  }
  // 同一订单只保留最新一条核销记录
  const rest = readPickupRecords().filter((item) => item.orderId !== updated.id)
  writePickupRecords([record, ...rest])
  return { ok: true, order: updated, record }
}
