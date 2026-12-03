import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'
import { enterpriseSalePriceOf } from './pricing'
import { salesTimeNow } from './salesOrders'
import { ENTERPRISE_PICKUP_POINT, pickupAppointmentFields } from './enterprisePickup'
import type { OrderStatusTone } from '@/lib/statusTone'

/**
 * 企业购金订单：钱包锁价支付 → 到店自提，
 * 状态包含「待支付（锁价 60s）→ 待提货 → 已提货」，以及「已取消」终态
 * （用户主动取消或锁价超时未支付，原因记录在 cancelReason）。
 */
export type EnterpriseOrderStatus =
  | 'pending-payment'
  | 'pending-pickup'
  | 'picked-up'
  | 'cancelled'

export interface EnterpriseOrder {
  id: string
  status: EnterpriseOrderStatus
  /** 购买克重：企业采购按克重下单，整单一件 */
  grams: number
  /** 锁价快照：提交订单那一刻的金价（元/克），整个支付窗口内不变 */
  lockedPrice: number
  /** 订单金额：由 lockedPrice + grams + 企业档工费计算得出，支付按此金额 */
  total: number
  createdAt: string
  /** 锁价起始时间（毫秒时间戳），用于倒计时 */
  lockedAt?: number
  /** 锁价到期时间（毫秒时间戳），超过后订单自动取消 */
  lockExpiresAt?: number
  paidAt?: string
  /** 到店出示的提货核销码 */
  pickupCode?: string
  /** 预约自提日期：YYYY-MM-DD */
  appointmentDate: string
  /** 预约自提时段：形如 10:00-11:00 */
  appointmentSlot: string
  companyName?: string
  contactName: string
  contactPhone: string
  pickedUpAt?: string
  /** 门店核销人姓名，扫码核销时写入 */
  pickedUpBy?: string
  /** 取消原因：用户主动取消 / 锁价超时未支付，仅 status=cancelled 时有值 */
  cancelReason?: 'user' | 'timeout'
  /** 取消时间 */
  cancelledAt?: string
}

/** 锁价有效期：60 秒（毫秒） */
export const ENTERPRISE_LOCK_WINDOW_MS = 60 * 1000

export const ENTERPRISE_STATUS_LABEL: Record<EnterpriseOrderStatus, string> = {
  'pending-payment': '待支付',
  'pending-pickup': '待提货',
  'picked-up': '已提货',
  cancelled: '已取消',
}

export const ENTERPRISE_STATUS_TONE: Record<EnterpriseOrderStatus, OrderStatusTone> = {
  'pending-payment': 'warning',
  'pending-pickup': 'success',
  'picked-up': 'muted',
  cancelled: 'muted',
}

export const ENTERPRISE_FILTERS: { value: 'all' | EnterpriseOrderStatus; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'pending-payment', label: '待支付' },
  { value: 'pending-pickup', label: '待提货' },
  { value: 'picked-up', label: '已提货' },
  { value: 'cancelled', label: '已取消' },
]

/** 已取消订单的取消原因文案：用户取消 / 超时未支付 */
export const ENTERPRISE_CANCEL_REASON_LABEL: Record<'user' | 'timeout', string> = {
  user: '用户取消',
  timeout: '超时未支付',
}

const DEMO_COMPANY = '周大福珠宝集团有限公司'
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
    lockedPrice: 667.9,
    total: enterpriseSalePriceOf(100),
    createdAt: '2026-11-27 10:12',
    paidAt: '2026-11-27 10:12',
    pickupCode: '8632 1590',
    ...pickupAppointmentFields(1, '10:00-11:00'),
    companyName: DEMO_COMPANY,
    contactName: DEMO_CONTACT,
    contactPhone: DEMO_CONTACT_PHONE,
  },
  {
    id: 'EO20261120003',
    status: 'pending-pickup',
    grams: 500,
    lockedPrice: 665.3,
    total: enterpriseSalePriceOf(500),
    createdAt: '2026-11-20 09:18',
    paidAt: '2026-11-20 09:18',
    pickupCode: '5138 9024',
    ...pickupAppointmentFields(2, '14:00-15:00'),
    companyName: DEMO_COMPANY,
    contactName: DEMO_CONTACT,
    contactPhone: DEMO_CONTACT_PHONE,
  },
  {
    id: 'EO20261118002',
    status: 'picked-up',
    grams: 300,
    lockedPrice: 668.1,
    total: enterpriseSalePriceOf(300),
    createdAt: '2026-11-18 14:30',
    paidAt: '2026-11-18 14:30',
    pickupCode: '7204 8863',
    ...pickupAppointmentFields(-6, '11:00-12:00'),
    companyName: DEMO_COMPANY,
    contactName: DEMO_CONTACT,
    contactPhone: DEMO_CONTACT_PHONE,
    pickedUpAt: pickupTimeDaysAgo(6, 11, 5),
    pickedUpBy: PICKUP_VERIFIER.name,
  },
  {
    id: 'EO20261125005',
    status: 'cancelled',
    grams: 200,
    lockedPrice: 666.5,
    total: enterpriseSalePriceOf(200),
    createdAt: '2026-11-25 15:42',
    cancelReason: 'timeout',
    cancelledAt: '2026-11-25 15:43',
    ...pickupAppointmentFields(-3, '15:00-16:00'),
    companyName: DEMO_COMPANY,
    contactName: DEMO_CONTACT,
    contactPhone: DEMO_CONTACT_PHONE,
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
  /** 锁价快照：下单时那一刻的金价（元/克） */
  lockedPrice: number
  total: number
  companyName?: string
  contactName: string
  contactPhone: string
  appointmentDate: string
  appointmentSlot: string
}

/** 提货码：8 位数字，按 4 位分组展示 */
function randomPickupCode() {
  const digits = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join('')
  return `${digits.slice(0, 4)} ${digits.slice(4)}`
}

/**
 * 创建企业订单：默认写入「待支付 + 锁价快照 + 60 秒过期」，
 * 钱包扣款成功后调用 confirmPayment 把状态流转到待提货。
 */
export function createEnterpriseOrder(input: NewEnterpriseOrderInput): EnterpriseOrder {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  const prefix = `EO${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
  const seq = readEnterpriseOrders().filter((order) => order.id.startsWith(prefix)).length + 1
  const nowMs = Date.now()

  return {
    id: `${prefix}${String(seq).padStart(3, '0')}`,
    status: 'pending-payment',
    grams: input.grams,
    lockedPrice: input.lockedPrice,
    total: input.total,
    createdAt: salesTimeNow(),
    lockedAt: nowMs,
    lockExpiresAt: nowMs + ENTERPRISE_LOCK_WINDOW_MS,
    appointmentDate: input.appointmentDate,
    appointmentSlot: input.appointmentSlot,
    companyName: input.companyName,
    contactName: input.contactName,
    contactPhone: input.contactPhone,
  }
}

/** 钱包扣款成功后确认支付：订单流转到待提货，写入 paidAt、pickupCode */
export function confirmEnterprisePayment(orderId: string): EnterpriseOrder | undefined {
  const now = salesTimeNow()
  return updateEnterpriseOrder(orderId, {
    status: 'pending-pickup',
    paidAt: now,
    pickupCode: randomPickupCode(),
    lockExpiresAt: undefined,
  })
}

/**
 * 取消订单：用户主动取消或锁价超时未支付，统一流转到「已取消」终态，
 * 写入取消原因与取消时间，并清除锁价到期时间。
 */
export function cancelEnterpriseOrder(
  orderId: string,
  reason: 'user' | 'timeout',
): EnterpriseOrder | undefined {
  return updateEnterpriseOrder(orderId, {
    status: 'cancelled',
    cancelReason: reason,
    cancelledAt: salesTimeNow(),
    lockExpiresAt: undefined,
  })
}

/** 取当前用户进行中的「待支付」订单，用于从确认页回来自动恢复锁价 */
export function findPendingEnterprisePayment(): EnterpriseOrder | undefined {
  return readEnterpriseOrders().find((order) => order.status === 'pending-payment')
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
