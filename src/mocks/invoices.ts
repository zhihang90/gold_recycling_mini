import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'
import { isDemoAccount } from './member'
import { currentAccountPhone } from './accountScope'
import { readSalesOrders, salesTotal, type SalesOrder, type SalesStatus } from './salesOrders'
import {
  findEnterpriseOrder,
  readEnterpriseOrders,
  type EnterpriseOrder,
} from './enterpriseOrders'
import type { OrderStatusTone } from '@/lib/statusTone'

/** 抬头类型：个人 / 企业 */
export type InvoiceTitleType = 'personal' | 'enterprise'

export interface InvoiceTitle {
  id: string
  type: InvoiceTitleType
  /** 发票抬头名称：个人为姓名，企业为企业全称 */
  name: string
  /** 票种：普通发票 / 专用发票 */
  invoiceType?: InvoiceType
  /** 企业税号（个人抬头为空） */
  taxNo?: string
  address?: string
  phone?: string
  bankName?: string
  bankAccount?: string
  /** 接收电子发票的邮箱 */
  email?: string
  isDefault: boolean
  createdAt: number
}

export type InvoiceType = 'normal' | 'special'
export type InvoiceStatus = 'issuing' | 'issued' | 'red-flushed'
export type InvoiceOrderType = 'sales' | 'enterprise'

/** 开票时的抬头快照：抬头后续被修改也不影响历史发票 */
export interface InvoiceTitleSnapshot {
  name: string
  taxNo?: string
}

export interface Invoice {
  id: string
  orderId: string
  orderType: InvoiceOrderType
  type: InvoiceType
  status: InvoiceStatus
  /** 价税合计（等于订单实付金额） */
  amount: number
  email: string
  remark?: string
  titleSnapshot: InvoiceTitleSnapshot
  /** 商品摘要，列表与详情共用 */
  subject: string
  appliedAt: number
  issuedAt?: number
  invoiceNo?: string
  invoiceCode?: string
  redReason?: string
  redAt?: number
}

export const INVOICE_TYPE_LABEL: Record<InvoiceType, string> = {
  normal: '电子普通发票',
  special: '增值税专用发票',
}

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  issuing: '开票中',
  issued: '已开票',
  'red-flushed': '已红冲',
}

export const INVOICE_STATUS_TONE: Record<InvoiceStatus, OrderStatusTone> = {
  issuing: 'info',
  issued: 'success',
  'red-flushed': 'muted',
}

const INVOICE_CODE = '044031900111'

/** 演示抬头：个人默认 + 企业专票 + 企业普票 */
function seedTitles(): InvoiceTitle[] {
  return [
    {
      id: 'IT_PERSONAL_ZHANGSAN',
      type: 'personal',
      name: '张三',
      email: 'zhangsan@example.com',
      invoiceType: 'normal',
      isDefault: true,
      createdAt: Date.now() - 86400000 * 30,
    },
    {
      id: 'IT_ENTERPRISE_ANSHENGHUA',
      type: 'enterprise',
      name: '深圳市安盛华黄金珠宝有限公司',
      invoiceType: 'special',
      taxNo: '91440300MA5FQ8XK2P',
      address: '广东省深圳市罗湖区水贝一路 88 号',
      phone: '0755-25681234',
      bankName: '招商银行深圳水贝支行',
      bankAccount: '755900123456789',
      email: 'finance@anshenghua.com',
      isDefault: false,
      createdAt: Date.now() - 86400000 * 20,
    },
    {
      id: 'IT_ENTERPRISE_JINRUIXIANG',
      type: 'enterprise',
      name: '深圳市金瑞祥珠宝有限公司',
      invoiceType: 'normal',
      taxNo: '91440300MA5D8X9X8X',
      address: '广东省深圳市罗湖区田贝四路 12 号',
      phone: '0755-25551234',
      bankName: '中国银行深圳田贝支行',
      bankAccount: '760100223344556',
      email: 'tax@jinruixiang.com',
      isDefault: false,
      createdAt: Date.now() - 86400000 * 10,
    },
  ]
}

export function readInvoiceTitles(): InvoiceTitle[] {
  const saved = readSession<InvoiceTitle[]>(STORAGE_KEYS.INVOICE_TITLES)
  if (saved && saved.length) return saved
  const seeded = seedTitles()
  writeSession(STORAGE_KEYS.INVOICE_TITLES, seeded)
  return seeded
}

function writeInvoiceTitles(titles: InvoiceTitle[]) {
  writeSession(STORAGE_KEYS.INVOICE_TITLES, titles)
}

export function defaultInvoiceTitle(titles = readInvoiceTitles()): InvoiceTitle | undefined {
  return titles.find((title) => title.isDefault) ?? titles[0]
}

/** 新增 / 编辑抬头：保存默认抬头时自动取消其他默认 */
export function saveInvoiceTitle(
  input: Omit<InvoiceTitle, 'id' | 'createdAt'> & { id?: string },
): InvoiceTitle {
  const titles = readInvoiceTitles()
  const prev = titles.find((item) => item.id === input.id)
  const next: InvoiceTitle = {
    ...input,
    id: input.id ?? `IT_${Date.now()}`,
    createdAt: prev?.createdAt ?? Date.now(),
  }
  const updated = input.id
    ? titles.map((item) => (item.id === input.id ? next : item))
    : [...titles, next]
  // 默认抬头唯一
  const normalized = next.isDefault
    ? updated.map((item) => ({ ...item, isDefault: item.id === next.id }))
    : updated
  if (!normalized.some((item) => item.isDefault) && normalized.length) {
    normalized[0] = { ...normalized[0], isDefault: true }
  }
  writeInvoiceTitles(normalized)
  return normalized.find((item) => item.id === next.id) ?? next
}

export function deleteInvoiceTitle(id: string) {
  const titles = readInvoiceTitles()
  const target = titles.find((item) => item.id === id)
  if (!target) return
  if (target.isDefault) throw new Error('请先设置其他抬头为默认后再删除')
  writeInvoiceTitles(titles.filter((item) => item.id !== id))
}

export function setDefaultInvoiceTitle(id: string) {
  const titles = readInvoiceTitles()
  writeInvoiceTitles(titles.map((item) => ({ ...item, isDefault: item.id === id })))
}

export function findInvoiceTitle(id: string | null | undefined) {
  if (!id) return undefined
  return readInvoiceTitles().find((item) => item.id === id)
}

/** 专票可用：企业抬头且已填写 18 位统一社会信用代码 */
export function canUseSpecialInvoice(title: InvoiceTitle | undefined) {
  return Boolean(
    title && title.type === 'enterprise' && /^[0-9A-Z]{18}$/.test(title.taxNo?.trim() ?? ''),
  )
}

/** 企业抬头专票缺什么，用于申请页提示 */
export function specialInvoiceBlockReason(title: InvoiceTitle | undefined) {
  if (!title) return '请选择发票抬头'
  if (title.type !== 'enterprise') return '专票仅支持企业抬头'
  if (!/^[0-9A-Z]{18}$/.test(title.taxNo?.trim() ?? ''))
    return '请先完善企业抬头的统一社会信用代码'
  return ''
}

function seedInvoices(): Invoice[] {
  const result: Invoice[] = []
  const sales = readSalesOrders().find((order) => order.id === 'SO20261105003')
  if (sales) {
    result.push({
      id: 'INV20261120001',
      orderId: sales.id,
      orderType: 'sales',
      type: 'normal',
      status: 'issued',
      amount: salesTotal(sales),
      email: 'zhangsan@example.com',
      titleSnapshot: { name: '张三' },
      subject: subjectOfSales(sales),
      appliedAt: Date.parse('2026-11-19 10:20'),
      issuedAt: Date.parse('2026-11-20 15:12'),
      invoiceNo: '26442000000123456789',
      invoiceCode: INVOICE_CODE,
    })
  }
  const enterprise = readEnterpriseOrders().find((order) => order.id === 'EO20261118002')
  if (enterprise) {
    result.push({
      id: 'INV20261121002',
      orderId: enterprise.id,
      orderType: 'enterprise',
      type: 'special',
      status: 'red-flushed',
      amount: enterprise.total,
      email: 'finance@anshenghua.com',
      titleSnapshot: {
        name: '深圳市安盛华黄金珠宝有限公司',
        taxNo: '91440300MA5FQ8XK2P',
      },
      subject: subjectOfEnterprise(enterprise),
      appliedAt: Date.parse('2026-11-21 09:10'),
      issuedAt: Date.parse('2026-11-21 18:40'),
      invoiceNo: '26442000000123998877',
      invoiceCode: INVOICE_CODE,
      redReason: '购买方税号填写错误',
      redAt: Date.parse('2026-11-22 11:00'),
    })
  }
  return result
}

function subjectOfSales(order: SalesOrder) {
  const line = order.lines[0]
  const name = line?.spec ?? '足金投资金条'
  return order.lines.length > 1 ? `${name} 等 ${order.lines.length} 件` : name
}

function subjectOfEnterprise(order: EnterpriseOrder) {
  return `足金投资金条 ${order.grams} 克`
}

/** 读取发票记录；模拟「开票中」约 3 秒后自动开具 */
export function readInvoices(): Invoice[] {
  const saved = readSession<Invoice[]>(STORAGE_KEYS.INVOICES)
  const list = saved ?? seedInvoices()
  let changed = !saved
  // 演示账号冻结「开票中」，便于评审稳定展示三种开票状态；普通账号仍按 3 秒自动开具
  const freezeIssuing = isDemoAccount(currentAccountPhone() ?? '')
  const settled = freezeIssuing
    ? list
    : list.map((invoice) => {
        if (invoice.status === 'issuing' && Date.now() - invoice.appliedAt > 3000) {
          changed = true
          return issueInvoiceRecord(invoice)
        }
        return invoice
      })
  if (changed) writeSession(STORAGE_KEYS.INVOICES, settled)
  return settled
}

function writeInvoices(invoices: Invoice[]) {
  writeSession(STORAGE_KEYS.INVOICES, invoices)
}

export function findInvoice(id: string | null | undefined) {
  if (!id) return undefined
  return readInvoices().find((invoice) => invoice.id === id)
}

/** 某订单最新一张发票（含已红冲，用于判断能否重新申请） */
export function latestInvoiceOfOrder(orderId: string) {
  return readInvoices()
    .filter((invoice) => invoice.orderId === orderId)
    .sort((a, b) => b.appliedAt - a.appliedAt)[0]
}

function issueInvoiceRecord(invoice: Invoice): Invoice {
  return {
    ...invoice,
    status: 'issued',
    issuedAt: Date.now(),
    invoiceNo: String(Date.now()).padStart(20, '8').slice(0, 20),
    invoiceCode: INVOICE_CODE,
  }
}

/** 手动触发开具（详情页 3 秒后自动刷新也会走到这里） */
function issueInvoice(id: string): Invoice | undefined {
  const list = readInvoices()
  const target = list.find((invoice) => invoice.id === id)
  if (!target || target.status !== 'issuing') return target
  const next = issueInvoiceRecord(target)
  writeInvoices(list.map((invoice) => (invoice.id === id ? next : invoice)))
  return next
}

interface ApplyInvoiceInput {
  orderId: string
  orderType: InvoiceOrderType
  titleId: string
  type: InvoiceType
  email: string
  subject: string
  amount: number
  remark?: string
}

/** 提交开票申请：校验订单、抬头与专票资质后置为开票中，3 秒后自动开具 */
export function applyInvoice(input: ApplyInvoiceInput): Invoice {
  const title = findInvoiceTitle(input.titleId)
  if (!title) throw new Error('请选择发票抬头')
  if (!input.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    throw new Error('请输入正确的接收邮箱')
  }
  if (input.type === 'special' && !canUseSpecialInvoice(title)) {
    throw new Error(specialInvoiceBlockReason(title))
  }
  const latest = latestInvoiceOfOrder(input.orderId)
  if (latest && (latest.status === 'issuing' || latest.status === 'issued')) {
    throw new Error('该订单已申请开票')
  }
  const invoice: Invoice = {
    id: `INV${Date.now()}`,
    orderId: input.orderId,
    orderType: input.orderType,
    type: input.type,
    status: 'issuing',
    amount: input.amount,
    email: input.email.trim(),
    remark: input.remark?.trim() || undefined,
    titleSnapshot: {
      name: title.name,
      taxNo: title.taxNo,
    },
    subject: input.subject,
    appliedAt: Date.now(),
  }
  writeInvoices([...readInvoices(), invoice])
  // 原型：提交后约 3 秒自动开具；刷新页面也会按时间补开具
  if (typeof window !== 'undefined') {
    window.setTimeout(() => issueInvoice(invoice.id), 3000)
  }
  return invoice
}

interface InvoiceableOrder {
  orderId: string
  orderType: InvoiceOrderType
  subject: string
  amount: number
  createdAt: string
  /** 可申请说明：已开票 / 已红冲可重开等 */
  note?: string
}

const SALES_INVOICEABLE: SalesStatus[] = ['pending-shipment', 'pending-receipt', 'completed']

/** 可开票订单：已支付、未取消、非售后中，且没有开票中/已开票记录 */
export function readInvoiceableOrders(): InvoiceableOrder[] {
  const invoices = readInvoices()
  const active = new Set(
    invoices
      .filter((invoice) => invoice.status === 'issuing' || invoice.status === 'issued')
      .map((invoice) => invoice.orderId),
  )
  const sales = readSalesOrders()
    .filter((order) => SALES_INVOICEABLE.includes(order.status) && !active.has(order.id))
    .map((order) => ({
      orderId: order.id,
      orderType: 'sales' as const,
      subject: subjectOfSales(order),
      amount: salesTotal(order),
      createdAt: order.createdAt,
      note: latestInvoiceOfOrder(order.id)?.status === 'red-flushed' ? '已红冲，可重新申请' : undefined,
    }))
  const enterprise = readEnterpriseOrders()
    .filter((order) => !active.has(order.id))
    .map((order) => ({
      orderId: order.id,
      orderType: 'enterprise' as const,
      subject: subjectOfEnterprise(order),
      amount: order.total,
      createdAt: order.createdAt,
      note: latestInvoiceOfOrder(order.id)?.status === 'red-flushed' ? '已红冲，可重新申请' : undefined,
    }))
  return [...enterprise, ...sales].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

interface InvoiceOrderInfo {
  orderId: string
  orderType: InvoiceOrderType
  subject: string
  amount: number
  createdAt: string
  /** 已开票记录，进入申请页时用于拦截 */
  latest?: Invoice
}

/** 申请页读取订单摘要；发票金额一律取订单实付 */
export function readInvoiceOrder(
  orderId: string | null,
  orderType: string | null,
): InvoiceOrderInfo | undefined {
  if (!orderId) return undefined
  const latest = latestInvoiceOfOrder(orderId)
  if (orderType === 'enterprise') {
    const order = findEnterpriseOrder(orderId)
    if (!order) return undefined
    return {
      orderId: order.id,
      orderType: 'enterprise',
      subject: subjectOfEnterprise(order),
      amount: order.total,
      createdAt: order.createdAt,
      latest,
    }
  }
  const order = readSalesOrders().find((item) => item.id === orderId)
  if (!order) return undefined
  return {
    orderId: order.id,
    orderType: 'sales',
    subject: subjectOfSales(order),
    amount: salesTotal(order),
    createdAt: order.createdAt,
    latest,
  }
}
