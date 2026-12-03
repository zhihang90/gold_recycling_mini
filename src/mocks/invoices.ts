import { STORAGE_KEYS } from './keys'
import { readSession, writeSession } from './storage'
import { getAuthSummary, isDemoAccount, readMember } from './member'
import { currentAccountPhone } from './accountScope'
import { activeAfterSaleOf } from './afterSales'
import { readSalesOrders, salesTotal, type SalesOrder, type SalesStatus } from './salesOrders'
import {
  findEnterpriseOrder,
  readEnterpriseOrders,
  type EnterpriseOrder,
} from './enterpriseOrders'
import type { OrderStatusTone } from '@/lib/statusTone'

type InvoiceType = 'normal'
export type InvoiceStatus = 'issuing' | 'issued'
export type InvoiceOrderType = 'sales' | 'enterprise'

/** 开票购买方：必须与账户实名主体一致，用户端不提供抬头编辑 */
interface InvoiceBuyer {
  identity: 'personal' | 'enterprise'
  /** 个人为实名姓名，企业为 KYC 企业全称 */
  name: string
  /** 企业的统一社会信用代码；个人为空 */
  taxNo?: string
}

/** 开票时的购买方快照：实名信息后续变更也不影响历史发票 */
type InvoiceTitleSnapshot = Pick<InvoiceBuyer, 'name' | 'taxNo'>

export interface Invoice {
  id: string
  orderId: string
  orderType: InvoiceOrderType
  type: InvoiceType
  status: InvoiceStatus
  /** 价税合计（等于订单实付金额） */
  amount: number
  email: string
  titleSnapshot: InvoiceTitleSnapshot
  /** 商品摘要，列表与详情共用 */
  subject: string
  appliedAt: number
  issuedAt?: number
  invoiceNo?: string
  invoiceCode?: string
}

export const INVOICE_TYPE_LABEL: Record<InvoiceType, string> = {
  normal: '电子普通发票',
}

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  issuing: '开票中',
  issued: '已开票',
}

export const INVOICE_STATUS_TONE: Record<InvoiceStatus, OrderStatusTone> = {
  issuing: 'info',
  issued: 'success',
}

const INVOICE_CODE = '044031900111'

/**
 * 读取当前账号的实名开票主体：个人取实名姓名，企业取 KYC 名称与信用代码。
 * 未实名或企业认证未通过时返回 null，申请页据此拦截。
 */
export function readInvoiceBuyer(): InvoiceBuyer | null {
  const member = readMember()
  if (!member) return null
  const auth = getAuthSummary(member)
  if (auth.status !== 'passed') return null
  if (auth.identity === 'individual') {
    const name = member.realNameAuth?.name?.trim()
    return name ? { identity: 'personal', name } : null
  }
  if (auth.identity === 'enterprise') {
    const base = member.enterpriseKyc?.baseInfo
    const name = base?.companyName?.trim()
    const taxNo = base?.creditCode?.trim()
    return name && taxNo ? { identity: 'enterprise', name, taxNo } : null
  }
  return null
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
      type: 'normal',
      status: 'issued',
      amount: enterprise.total,
      email: 'finance@chowtaifook.com',
      titleSnapshot: {
        name: '周大福珠宝集团有限公司',
        taxNo: '91440300MA5FQ8XK2P',
      },
      subject: subjectOfEnterprise(enterprise),
      appliedAt: Date.parse('2026-11-21 09:10'),
      issuedAt: Date.parse('2026-11-21 18:40'),
      invoiceNo: '26442000000123998877',
      invoiceCode: INVOICE_CODE,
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

/** 某订单最新一张发票，用于判断能否重新申请 */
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
  type: InvoiceType
  email: string
  subject: string
  amount: number
}

/** 提交开票申请：购买方取自实名信息，校验邮箱后置为开票中，3 秒后自动开具 */
export function applyInvoice(input: ApplyInvoiceInput): Invoice {
  const buyer = readInvoiceBuyer()
  if (!buyer) throw new Error('请先完成实名认证')
  if (!input.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    throw new Error('请输入正确的接收邮箱')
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
    titleSnapshot: {
      name: buyer.name,
      taxNo: buyer.taxNo,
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
}

const SALES_INVOICEABLE: SalesStatus[] = ['completed']

/** 可开票订单：个人已完成 / 企业已提货，且没有开票中/已开票记录 */
export function readInvoiceableOrders(): InvoiceableOrder[] {
  const invoices = readInvoices()
  const active = new Set(
    invoices
      .filter((invoice) => invoice.status === 'issuing' || invoice.status === 'issued')
      .map((invoice) => invoice.orderId),
  )
  const salesOrders = readSalesOrders()
  const afterSaleActive = new Set(
    salesOrders.filter((order) => activeAfterSaleOf(order.id)).map((order) => order.id),
  )
  const sales = salesOrders
    .filter(
      (order) =>
        SALES_INVOICEABLE.includes(order.status) &&
        !active.has(order.id) &&
        !afterSaleActive.has(order.id),
    )
    .map((order) => ({
      orderId: order.id,
      orderType: 'sales' as const,
      subject: subjectOfSales(order),
      amount: salesTotal(order),
      createdAt: order.createdAt,
    }))
  const enterprise = readEnterpriseOrders()
    .filter((order) => order.status === 'picked-up' && !active.has(order.id))
    .map((order) => ({
      orderId: order.id,
      orderType: 'enterprise' as const,
      subject: subjectOfEnterprise(order),
      amount: order.total,
      createdAt: order.createdAt,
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
  /** 是否满足开票条件：个人订单已完成 / 企业订单已提货 */
  eligible: boolean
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
      eligible: order.status === 'picked-up',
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
    eligible: order.status === 'completed',
  }
}
