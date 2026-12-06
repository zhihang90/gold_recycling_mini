import { DEFAULT_ADDRESSES } from './addressBook'
import type { AfterSaleOrder } from './afterSales'
import { PICKUP_VERIFIER, type EnterpriseOrder, type EnterprisePickupRecord } from './enterpriseOrders'
import { productForGrams } from './goldShop'
import { pickupAppointmentFields } from './enterprisePickup'
import { HOLDINGS_LEDGER, HOLDINGS_LOTS, type HoldingLot, type LedgerEntry } from './holdings'
import type { Invoice } from './invoices'
import { enterpriseSalePriceOf, salePriceOf } from './pricing'
import { salesTotal, type SalesOrder, type SalesOrderLine } from './salesOrders'

/**
 * 演示账号的完整样例数据（评审用）：
 * A 个人账号覆盖 5 种销售订单主状态、4 种售后状态与退货退款 / 拒绝两种处理结果 + 2 种开票状态；
 * B 企业账号覆盖 3 种企业订单状态、核销记录与 2 种开票状态。
 */

function dateTime(daysAgo: number, hour: number, minute = 0) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(hour)}:${pad(minute)}`
}

function line(grams: number, quantity = 1): SalesOrderLine {
  const product = productForGrams(grams)
  return {
    productId: product.id,
    variantId: `${product.id}:${product.grams}g`,
    spec: `${product.grams}克`,
    quantity,
    price: salePriceOf(product.grams),
  }
}

const ADDRESS = DEFAULT_ADDRESSES[0]

// ============ A：个人演示账号 ============

const A_SALES_ORDERS: SalesOrder[] = [
  {
    id: 'SOA20261128001',
    status: 'pending-payment',
    createdAt: dateTime(0, 10, 15),
    lines: [line(10)],
    address: ADDRESS,
    payMethod: 'wechat',
    // 演示用：给足支付窗口，避免评审时因 1 分钟超时自动取消
    payDeadline: Date.now() + 3_600_000,
  },
  {
    id: 'SOA20261127002',
    status: 'pending-shipment',
    createdAt: dateTime(1, 14, 20),
    lines: [line(20)],
    address: ADDRESS,
    payMethod: 'alipay',
    paidAt: dateTime(1, 14, 22),
  },
  {
    id: 'SOA20261126003',
    status: 'pending-receipt',
    createdAt: dateTime(2, 9, 5),
    lines: [line(50)],
    address: ADDRESS,
    payMethod: 'wechat',
    paidAt: dateTime(2, 9, 7),
    express: { company: '顺丰速运', no: 'SF2026112600789' },
  },
  {
    id: 'SOA20261120004',
    status: 'completed',
    createdAt: dateTime(8, 16, 40),
    lines: [line(100)],
    address: ADDRESS,
    payMethod: 'unionpay',
    paidAt: dateTime(8, 16, 42),
    express: { company: '顺丰速运', no: 'SF2026112000456' },
  },
  {
    id: 'SOA20261118005',
    status: 'completed',
    createdAt: dateTime(10, 11, 10),
    lines: [line(20)],
    address: ADDRESS,
    payMethod: 'wechat',
    paidAt: dateTime(10, 11, 12),
    express: { company: '顺丰速运', no: 'SF2026111800123' },
    shippedAt: Date.now() - 9 * 24 * 60 * 60 * 1000,
    completedAt: dateTime(7, 15, 0),
    note: '申请售后退款',
  },
  {
    id: 'SOA20261115006',
    status: 'cancelled',
    createdAt: dateTime(13, 19, 30),
    lines: [line(10)],
    address: ADDRESS,
  },
  {
    id: 'SOA20261125007',
    status: 'completed',
    createdAt: dateTime(6, 9, 20),
    lines: [line(10)],
    address: ADDRESS,
    payMethod: 'wechat',
    paidAt: dateTime(6, 9, 22),
    express: { company: '顺丰速运', no: 'SF2026112500678' },
    shippedAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    completedAt: dateTime(5, 11, 10),
  },
  {
    id: 'SOA20261124008',
    status: 'completed',
    createdAt: dateTime(7, 14, 5),
    lines: [line(20)],
    address: ADDRESS,
    payMethod: 'alipay',
    paidAt: dateTime(7, 14, 8),
    express: { company: '顺丰速运', no: 'SF2026112400543' },
    shippedAt: Date.now() - 6 * 24 * 60 * 60 * 1000,
    completedAt: dateTime(6, 16, 40),
  },
  {
    id: 'SOA20261110009',
    status: 'completed',
    createdAt: dateTime(21, 10, 0),
    lines: [line(50)],
    address: ADDRESS,
    payMethod: 'unionpay',
    paidAt: dateTime(21, 10, 3),
    express: { company: '顺丰速运', no: 'SF2026111000321' },
    shippedAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
    completedAt: dateTime(20, 9, 30),
  },
  {
    id: 'SOA20261030010',
    status: 'completed',
    createdAt: dateTime(33, 15, 40),
    lines: [line(10)],
    address: ADDRESS,
    payMethod: 'wechat',
    paidAt: dateTime(33, 15, 42),
    express: { company: '顺丰速运', no: 'SF2026103000198' },
    shippedAt: Date.now() - 32 * 24 * 60 * 60 * 1000,
    completedAt: dateTime(32, 10, 0),
  },
]

const A_AFTER_SALES: AfterSaleOrder[] = [
  {
    id: 'ASA20261127011',
    orderId: 'SOA20261125007',
    status: 'pending-review',
    reason: 'quality',
    description: '金条边角有轻微磕碰，申请平台检测。',
    evidence: [],
    createdAt: dateTime(2, 18, 20),
    updatedAt: dateTime(2, 18, 20),
  },
  {
    id: 'ASA20261126012',
    orderId: 'SOA20261124008',
    status: 'processing',
    reason: 'missing',
    description: '随单证书缺失，申请补寄或退款。',
    evidence: [],
    createdAt: dateTime(4, 9, 15),
    updatedAt: dateTime(3, 14, 30),
  },
  {
    id: 'ASA20261112013',
    orderId: 'SOA20261110009',
    status: 'completed',
    reason: 'damage',
    description: '签收时包装破损，商品有划痕，已寄回检测。',
    evidence: [],
    createdAt: dateTime(12, 10, 5),
    updatedAt: dateTime(8, 16, 20),
    method: 'return-refund',
    refundable: salePriceOf(50),
    deduction: 0,
    refunded: salePriceOf(50),
    returnTracking: 'SF2026111200886',
    inspection: '已复检：商品克重无误，按申请金额退款。',
  },
  {
    id: 'ASA20261122015',
    orderId: 'SOA20261120004',
    status: 'completed',
    reason: 'quality',
    description: '认为金条表面有轻微划痕，申请退货退款。',
    evidence: [],
    createdAt: dateTime(9, 10, 20),
    updatedAt: dateTime(6, 15, 40),
    method: 'rejected',
    inspection: '平台复检：痕迹为出厂保护膜压痕，成色与克重符合标准，本次售后申请未通过。',
  },
  {
    id: 'ASA20261101014',
    orderId: 'SOA20261030010',
    status: 'cancelled',
    reason: 'other',
    description: '误提交售后申请，已自行撤销。',
    evidence: [],
    createdAt: dateTime(30, 11, 0),
    updatedAt: dateTime(30, 11, 20),
  },
]

const A_ORDER_BY_ID = (id: string) => A_SALES_ORDERS.find((order) => order.id === id)!

const A_INVOICES: Invoice[] = [
  {
    id: 'INVA20261128001',
    orderId: 'SOA20261120004',
    orderType: 'sales',
    type: 'normal',
    status: 'issuing',
    amount: salesTotal(A_ORDER_BY_ID('SOA20261120004')),
    email: 'zhangsan@example.com',
    titleSnapshot: { name: '张三' },
    subject: '足金投资金条 100 克',
    appliedAt: Date.now() - 60_000,
  },
  {
    id: 'INVA20261127002',
    orderId: 'SOA20261126003',
    orderType: 'sales',
    type: 'normal',
    status: 'issued',
    amount: salesTotal(A_ORDER_BY_ID('SOA20261126003')),
    email: 'zhangsan@example.com',
    titleSnapshot: { name: '张三' },
    subject: '足金投资金条 50 克',
    appliedAt: Date.parse('2026-11-26 10:00'),
    issuedAt: Date.parse('2026-11-26 18:20'),
    invoiceNo: '26442000000111223344',
    invoiceCode: '044031900111',
  },
  {
    id: 'INVA20261118003',
    orderId: 'SOA20261118005',
    orderType: 'sales',
    type: 'normal',
    status: 'issued',
    amount: salesTotal(A_ORDER_BY_ID('SOA20261118005')),
    email: 'zhangsan@example.com',
    titleSnapshot: { name: '张三' },
    subject: '足金投资金条 20 克',
    appliedAt: Date.parse('2026-11-18 12:10'),
    issuedAt: Date.parse('2026-11-18 19:00'),
    invoiceNo: '26442000000199887766',
    invoiceCode: '044031900111',
  },
]

// ============ B：企业演示账号 ============

const B_COMPANY = '周大福珠宝集团有限公司'
const B_CONTACT = { contactName: '李伟', contactPhone: '13900139000', companyName: B_COMPANY }

const B_ENTERPRISE_ORDERS: EnterpriseOrder[] = [
  {
    id: 'EOB20261128001',
    status: 'pending-pickup',
    grams: 100,
    lockedPrice: 667.9,
    total: enterpriseSalePriceOf(100),
    createdAt: dateTime(0, 9, 20),
    paidAt: dateTime(0, 9, 21),
    pickupCode: 'PK-EOB-2828',
    ...pickupAppointmentFields(1, '10:00-11:00'),
    ...B_CONTACT,
  },
  {
    id: 'EOB20261127002',
    status: 'pending-pickup',
    grams: 50,
    lockedPrice: 665.3,
    total: enterpriseSalePriceOf(50),
    createdAt: dateTime(1, 15, 0),
    paidAt: dateTime(1, 15, 1),
    pickupCode: 'PK-EOB-2727',
    ...pickupAppointmentFields(2, '13:00-14:00'),
    ...B_CONTACT,
  },
  {
    id: 'EOB20261125003',
    status: 'picked-up',
    grams: 200,
    lockedPrice: 668.1,
    total: enterpriseSalePriceOf(200),
    createdAt: dateTime(3, 10, 0),
    paidAt: dateTime(3, 10, 1),
    pickupCode: 'PK-EOB-2525',
    ...pickupAppointmentFields(-2, '14:00-15:00'),
    pickedUpAt: dateTime(2, 14, 30),
    pickedUpBy: PICKUP_VERIFIER.name,
    ...B_CONTACT,
  },
  {
    id: 'EOB20261102004',
    status: 'picked-up',
    grams: 120,
    lockedPrice: 666.0,
    total: enterpriseSalePriceOf(120),
    createdAt: dateTime(26, 10, 0),
    paidAt: dateTime(26, 10, 1),
    pickupCode: 'PK-EOB-0202',
    ...pickupAppointmentFields(-25, '10:00-11:00'),
    pickedUpAt: dateTime(25, 11, 0),
    pickedUpBy: PICKUP_VERIFIER.name,
    ...B_CONTACT,
  },
  {
    id: 'EOB20261126005',
    status: 'cancelled',
    grams: 150,
    lockedPrice: 664.8,
    total: enterpriseSalePriceOf(150),
    createdAt: dateTime(2, 16, 30),
    cancelReason: 'timeout',
    cancelledAt: dateTime(2, 16, 31),
    ...pickupAppointmentFields(0, '15:00-16:00'),
    ...B_CONTACT,
  },
]

const B_PICKUP_RECORDS: EnterprisePickupRecord[] = [
  {
    id: 'PKB-20261125-01',
    orderId: 'EOB20261125003',
    companyName: B_COMPANY,
    grams: 200,
    total: enterpriseSalePriceOf(200),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: dateTime(0, 9, 45),
  },
  {
    id: 'PKB-20261124-02',
    orderId: 'EOB20261102004',
    companyName: B_COMPANY,
    grams: 120,
    total: enterpriseSalePriceOf(120),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: dateTime(1, 16, 20),
  },
  {
    id: 'PKB-20261121-03',
    orderId: 'EOB-DEMO-0003',
    companyName: '广州金叶首饰有限公司',
    grams: 500,
    total: enterpriseSalePriceOf(500),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: dateTime(4, 10, 10),
  },
  {
    id: 'PKB-20261105-04',
    orderId: 'EOB-DEMO-0004',
    companyName: '东莞市金鼎珠宝有限公司',
    grams: 60,
    total: enterpriseSalePriceOf(60),
    verifierName: PICKUP_VERIFIER.name,
    verifierStore: PICKUP_VERIFIER.store,
    verifiedAt: dateTime(20, 14, 0),
  },
]

const B_ORDER_BY_ID = (id: string) => B_ENTERPRISE_ORDERS.find((order) => order.id === id)!

const B_TITLE_SNAPSHOT = {
  name: B_COMPANY,
  taxNo: '91440300MA5FQ8XK2P',
}

const B_INVOICES: Invoice[] = [
  {
    id: 'INVB20261125001',
    orderId: 'EOB20261125003',
    orderType: 'enterprise',
    type: 'normal',
    status: 'issued',
    amount: B_ORDER_BY_ID('EOB20261125003').total,
    email: 'finance@chowtaifook.com',
    titleSnapshot: B_TITLE_SNAPSHOT,
    subject: '足金投资金条 200 克',
    appliedAt: Date.parse('2026-11-25 10:20'),
    issuedAt: Date.parse('2026-11-25 18:40'),
    invoiceNo: '26442000000155667788',
    invoiceCode: '044031900111',
  },
  {
    id: 'INVB20261102002',
    orderId: 'EOB20261102004',
    orderType: 'enterprise',
    type: 'normal',
    status: 'issued',
    amount: B_ORDER_BY_ID('EOB20261102004').total,
    email: 'finance@chowtaifook.com',
    titleSnapshot: B_TITLE_SNAPSHOT,
    subject: '足金投资金条 120 克',
    appliedAt: Date.parse('2026-11-02 11:00'),
    issuedAt: Date.parse('2026-11-02 16:30'),
    invoiceNo: '26442000000133445566',
    invoiceCode: '044031900111',
  },
  {
    id: 'INVB20261120003',
    orderId: 'EOB-DEMO-0003',
    orderType: 'enterprise',
    type: 'normal',
    status: 'issued',
    amount: enterpriseSalePriceOf(500),
    email: 'finance@chowtaifook.com',
    titleSnapshot: B_TITLE_SNAPSHOT,
    subject: '足金投资金条 500 克',
    appliedAt: Date.parse('2026-11-20 09:40'),
    issuedAt: Date.parse('2026-11-20 17:10'),
    invoiceNo: '26442000000177889900',
    invoiceCode: '044031900111',
  },
  {
    id: 'INVB20261128004',
    orderId: 'EOB20261128001',
    orderType: 'enterprise',
    type: 'normal',
    status: 'issuing',
    amount: B_ORDER_BY_ID('EOB20261128001').total,
    email: 'finance@chowtaifook.com',
    titleSnapshot: B_TITLE_SNAPSHOT,
    subject: '足金投资金条 100 克',
    appliedAt: Date.now() - 30_000,
  },
]

const B_LOTS: HoldingLot[] = [
  {
    id: 'BLOT-001',
    name: '足金投资金条 100g',
    spec: '100g',
    grams: 100,
    marketValue: enterpriseSalePriceOf(100),
    cost: 78000,
    boughtAt: dateTime(30, 10, 0),
  },
  {
    id: 'BLOT-002',
    name: '足金投资金条 100g',
    spec: '100g',
    grams: 100,
    marketValue: enterpriseSalePriceOf(100),
    cost: 79200,
    boughtAt: dateTime(12, 15, 30),
  },
]

const B_LEDGER: LedgerEntry[] = [
  {
    id: 'BLG-001',
    scene: 'purchase',
    title: '购金支出',
    meta: '订单 EOB20261125003',
    at: dateTime(3, 10, 0),
    amount: -enterpriseSalePriceOf(200),
    statusText: '已支付',
    statusTone: 'muted',
  },
  {
    id: 'BLG-002',
    scene: 'purchase',
    title: '购金支出',
    meta: '订单 EOB20261102004',
    at: dateTime(26, 10, 0),
    amount: -enterpriseSalePriceOf(120),
    statusText: '已支付',
    statusTone: 'muted',
  },
]

/** 个人演示账号 A 的全套数据 */
export function individualDemoData() {
  return {
    salesOrders: A_SALES_ORDERS,
    enterpriseOrders: [] as EnterpriseOrder[],
    pickupRecords: [] as EnterprisePickupRecord[],
    invoices: A_INVOICES,
    afterSales: A_AFTER_SALES,
    holdingLots: HOLDINGS_LOTS,
    holdingLedger: HOLDINGS_LEDGER,
  }
}

/** 企业演示账号 B 的全套数据 */
export function enterpriseDemoData() {
  return {
    salesOrders: [] as SalesOrder[],
    enterpriseOrders: B_ENTERPRISE_ORDERS,
    pickupRecords: B_PICKUP_RECORDS,
    invoices: B_INVOICES,
    afterSales: [] as AfterSaleOrder[],
    holdingLots: B_LOTS,
    holdingLedger: B_LEDGER,
  }
}

