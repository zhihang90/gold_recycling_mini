import type { OrderStatusTone } from '@/lib/statusTone'

import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'

/**
 * 买金售后单：仅「已完成」订单且完成后 15 天内可申请。
 * 处理方式（仅退款 / 退货退款 / 拒绝）是运营填写的结果字段，不是状态。
 */
export type AfterSaleStatus = 'pending-review' | 'processing' | 'completed' | 'cancelled'
type AfterSaleMethod = 'refund-only' | 'return-refund' | 'rejected'

export interface AfterSaleOrder {
  id: string
  orderId: string
  status: AfterSaleStatus
  /** 申请原因 */
  reason: string
  description: string
  /** 凭证图片（本地预览地址） */
  evidence: string[]
  createdAt: string
  updatedAt: string
  /** 以下由运营处理时填写 */
  method?: AfterSaleMethod
  refundable?: number
  deduction?: number
  refunded?: number
  returnTracking?: string
  inspection?: string
}

export const AFTER_SALE_STATUS_LABEL: Record<AfterSaleStatus, string> = {
  'pending-review': '待审核',
  processing: '处理中',
  completed: '已完成',
  cancelled: '已撤销',
}

export const AFTER_SALE_STATUS_TONE: Record<AfterSaleStatus, OrderStatusTone> = {
  'pending-review': 'warning',
  processing: 'info',
  completed: 'success',
  cancelled: 'muted',
}

export const AFTER_SALE_METHOD_LABEL: Record<AfterSaleMethod, string> = {
  'refund-only': '仅退款',
  'return-refund': '退货退款',
  rejected: '拒绝售后',
}

export const AFTER_SALE_REASONS = [
  { value: 'quality', label: '商品质量问题', description: '划痕、变形、成色不符等' },
  { value: 'missing', label: '少件 / 错发', description: '数量不符或商品发错' },
  { value: 'damage', label: '运输破损', description: '签收时发现包装或商品破损' },
  { value: 'other', label: '其他问题', description: '请在问题描述中补充说明' },
] as const

export const AFTER_SALE_REASON_LABEL: Record<string, string> = Object.fromEntries(
  AFTER_SALE_REASONS.map((item) => [item.value, item.label]),
)

/** 售后申请时效：订单完成后 15 天 */
const AFTER_SALE_APPLY_MS = 15 * 24 * 60 * 60 * 1000

function stamp() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `AS${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

function nowText() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function parseTime(value?: string) {
  if (!value) return 0
  return Date.parse(value.replace(/-/g, '/'))
}

/** 演示售后单：挂在演示订单下，用于查看处理中的进度页 */
export const DEMO_AFTER_SALES: AfterSaleOrder[] = [
  {
    id: 'AS20261129001',
    orderId: 'SO20261028004',
    status: 'processing',
    reason: 'quality',
    description: '金条表面有轻微划痕，申请平台检测处理。',
    evidence: [],
    createdAt: '2026-11-29 10:20',
    updatedAt: '2026-11-30 15:00',
  },
]

function readAfterSales(): AfterSaleOrder[] {
  const stored = readSession<AfterSaleOrder[]>(STORAGE_KEYS.AFTER_SALES)
  return Array.isArray(stored) ? stored : DEMO_AFTER_SALES
}

function writeAfterSales(orders: AfterSaleOrder[]) {
  writeSession(STORAGE_KEYS.AFTER_SALES, orders)
}

export function findAfterSale(id: string): AfterSaleOrder | undefined {
  return (
    readAfterSales().find((order) => order.id === id) ??
    DEMO_AFTER_SALES.find((order) => order.id === id)
  )
}

/** 进行中的售后单：待审核 / 处理中，用于订单「售后中」派生标识 */
export function activeAfterSaleOf(orderId: string): AfterSaleOrder | undefined {
  return readAfterSales().find(
    (order) =>
      order.orderId === orderId &&
      (order.status === 'pending-review' || order.status === 'processing'),
  )
}

/** 已完成订单且完成后 15 天内、无进行中售后，才可申请 */
export function canApplyAfterSale(order: {
  id: string
  status: string
  completedAt?: string
  createdAt?: string
}) {
  if (order.status !== 'completed') return false
  if (activeAfterSaleOf(order.id)) return false
  const finishedAt = parseTime(order.completedAt ?? order.createdAt)
  if (!finishedAt) return true
  return Date.now() - finishedAt <= AFTER_SALE_APPLY_MS
}

export function createAfterSale(input: {
  orderId: string
  reason: string
  description: string
  evidence: string[]
}): AfterSaleOrder {
  const at = nowText()
  const order: AfterSaleOrder = {
    id: stamp(),
    orderId: input.orderId,
    status: 'pending-review',
    reason: input.reason,
    description: input.description.trim(),
    evidence: input.evidence,
    createdAt: at,
    updatedAt: at,
  }
  writeAfterSales([order, ...readAfterSales()])
  return order
}

/** 用户撤销：仅待审核可撤销 */
export function cancelAfterSale(id: string): AfterSaleOrder | undefined {
  let updated: AfterSaleOrder | undefined
  const next = readAfterSales().map((order) => {
    if (order.id !== id || order.status !== 'pending-review') return order
    updated = { ...order, status: 'cancelled', updatedAt: nowText() }
    return updated
  })
  if (updated) writeAfterSales(next)
  return updated
}
