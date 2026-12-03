import { STORAGE_KEYS } from './keys'
import type { SalesPayMethod } from './salesOrders'
import { readSession, writeSession } from './storage'

/**
 * 支付单：一次支付尝试的凭据。
 * 挂在销售订单下，一笔订单可有多张支付单，仅一张成功；管理端另册。
 */
type PaymentStatus = 'paying' | 'success' | 'failed' | 'closed' | 'refunded'

interface PaymentOrder {
  id: string
  orderId: string
  channel: SalesPayMethod
  amount: number
  status: PaymentStatus
  createdAt: number
  finishedAt?: number
}

function stamp() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `PAY${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}${pad(d.getMilliseconds())}`
}

function readPaymentOrders(): PaymentOrder[] {
  const stored = readSession<PaymentOrder[]>(STORAGE_KEYS.PAYMENT_ORDERS)
  return Array.isArray(stored) ? stored : []
}

function writePaymentOrders(orders: PaymentOrder[]) {
  writeSession(STORAGE_KEYS.PAYMENT_ORDERS, orders)
}

/** 同订单已有成功支付单时不再新建，避免重复支付 */
function hasSuccessfulPayment(orderId: string) {
  return readPaymentOrders().some(
    (order) => order.orderId === orderId && order.status === 'success',
  )
}

/** 发起一次支付尝试：先关闭该订单未完成的支付单，再创建新的支付中记录 */
export function createPaymentOrder(
  orderId: string,
  channel: SalesPayMethod,
  amount: number,
): PaymentOrder | null {
  if (hasSuccessfulPayment(orderId)) return null
  const list = readPaymentOrders().map((order) =>
    order.orderId === orderId && order.status === 'paying'
      ? { ...order, status: 'closed' as const, finishedAt: Date.now() }
      : order,
  )
  const payment: PaymentOrder = {
    id: stamp(),
    orderId,
    channel,
    amount,
    status: 'paying',
    createdAt: Date.now(),
  }
  writePaymentOrders([payment, ...list])
  return payment
}

/** 结束支付尝试：成功 / 失败 / 关闭 / 退款 */
export function finishPaymentOrder(id: string, status: Exclude<PaymentStatus, 'paying'>) {
  const list = readPaymentOrders().map((order) =>
    order.id === id && order.status === 'paying'
      ? { ...order, status, finishedAt: Date.now() }
      : order,
  )
  writePaymentOrders(list)
}

/** 关闭某订单所有进行中的支付单（订单取消 / 超时时调用） */
export function closePaymentOrders(orderId: string) {
  const now = Date.now()
  const list = readPaymentOrders().map((order) =>
    order.orderId === orderId && order.status === 'paying'
      ? { ...order, status: 'closed' as const, finishedAt: now }
      : order,
  )
  writePaymentOrders(list)
}
