import { Badge, Button, Card, DetailPage, EmptyState, PriceText, SegmentedTabs } from '@/components'
import { ReceiptText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ORDER_STATUS_BADGE_TONE } from '@/lib/statusTone'
import { useReviewState } from '@/lib/useReviewState'
import { readMember } from '@/mocks/member'
import {
  INVOICE_STATUS_LABEL,
  INVOICE_STATUS_TONE,
  INVOICE_TYPE_LABEL,
  readInvoiceableOrders,
  readInvoices,
  type InvoiceOrderType,
  type InvoiceStatus,
} from '@/mocks/invoices'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

type InvoiceFilter = 'all' | InvoiceStatus
type InvoiceTab = 'orders' | 'records'

const FILTERS: { value: InvoiceFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'issuing', label: '开票中' },
  { value: 'issued', label: '已开票' },
]

const TABS: { value: InvoiceTab; label: string }[] = [
  { value: 'orders', label: '可开票订单' },
  { value: 'records', label: '开票记录' },
]

function applyPathOf(orderId: string, orderType: InvoiceOrderType) {
  return `${routePath('me.invoices.apply')}?orderId=${orderId}&orderType=${orderType}`
}

/**
 * 发票管理：可开票订单 / 开票记录两个 Tab。
 * 记录按状态筛选，卡片点击进入发票详情。
 */
export function InvoiceListPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.invoices')
  const realMember = readMember()
  const member = review.values.account === 'guest' ? null : realMember
  /** 个人账号只看个人购金发票，企业账号只看企业发票；未登录（评审直开）看全部 */
  const visibleType: InvoiceOrderType | undefined =
    member?.customerType === 'enterprise'
      ? 'enterprise'
      : member?.customerType === 'individual'
        ? 'sales'
        : undefined
  const [tab, setTab] = useState<InvoiceTab>(() =>
    review.values.tab === 'orders' || review.values.tab === 'records'
      ? (review.values.tab as InvoiceTab)
      : review.values.filter !== 'auto' || review.values.data === 'empty'
        ? 'records'
        : 'orders',
  )
  const [filter, setFilter] = useState<InvoiceFilter>(() => {
    const value = review.values.filter
    return value === 'issuing' || value === 'issued' ? value : 'all'
  })

  // 面板切换后同步页面内的 Tab / 筛选状态
  useEffect(() => {
    if (review.values.tab === 'orders' || review.values.tab === 'records') {
      setTab(review.values.tab)
    }
  }, [review.values.tab])
  useEffect(() => {
    if (review.values.account === 'guest') setTab('records')
  }, [review.values.account])
  useEffect(() => {
    if (review.values.filter === 'issuing' || review.values.filter === 'issued') {
      setFilter(review.values.filter)
      setTab('records')
    } else if (review.values.filter === 'auto') {
      setFilter('all')
    }
  }, [review.values.filter])

  const invoiceable = readInvoiceableOrders().filter(
    (order) => member !== null && (!visibleType || order.orderType === visibleType),
  )
  const allRecordsRaw = review.values.data === 'empty' || !member ? [] : readInvoices()
  const allRecords = visibleType
    ? allRecordsRaw.filter((invoice) => invoice.orderType === visibleType)
    : allRecordsRaw
  const records = [...allRecords]
    .filter((invoice) => filter === 'all' || invoice.status === filter)
    .sort((a, b) => b.appliedAt - a.appliedAt)
  const guestEmpty = !member && invoiceable.length === 0 && records.length === 0

  const openFirstApply = () => {
    const first = invoiceable[0]
    if (first) {
      navigate(applyPathOf(first.orderId, first.orderType))
      return
    }
    navigate(paths.orders)
  }

  return (
    <DetailPage title="发票管理" contentClassName="space-y-3">
      <SegmentedTabs
        items={TABS}
        value={tab}
        onChange={(value) => setTab(value as InvoiceTab)}
        variant="underline"
        tone="primary"
        indicator="short"
        fill
        className="-mt-4"
      />

      {tab === 'orders' ? (
        <section className="space-y-2">
          {invoiceable.length === 0 ? (
            <Card padding="md">
              <p className="text-caption leading-relaxed text-subtle-foreground">
                暂无可开票订单。订单完成支付且未申请过发票时，会显示在这里。
              </p>
            </Card>
          ) : (
            <div className="space-y-2">
              {invoiceable.map((order) => (
                <Card
                  key={`${order.orderType}-${order.orderId}`}
                  padding="md"
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular text-body-strong text-foreground">
                      {order.orderId}
                    </span>
                    <Badge tone="outline">待开票</Badge>
                  </div>
                  <p className="text-caption text-muted-foreground">{order.subject}</p>
                  <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-2">
                    <PriceText value={order.amount} size="body" tone="price" />
                    <Button
                      size="sm"
                      onClick={() => navigate(applyPathOf(order.orderId, order.orderType))}
                    >
                      去开票
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === 'records' ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <SegmentedTabs
              items={FILTERS}
              value={filter}
              onChange={(value) => setFilter(value as InvoiceFilter)}
              size="sm"
            />
            <span className="shrink-0 text-caption tabular text-subtle-foreground">
              共 {records.length} 张
            </span>
          </div>
          {records.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title={guestEmpty ? '登录后查看发票' : '暂无发票记录'}
              description={
                guestEmpty
                  ? '登录后可查看历史开票记录与电子发票。'
                  : '申请开票后可在此查看开票进度、下载电子发票。'
              }
              action={
                guestEmpty ? (
                  <Button
                    variant="secondary"
                    onClick={() => navigate(paths.login, { state: loginRedirectState() })}
                  >
                    去登录
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={openFirstApply}>
                    去开票
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-2">
              {records.map((invoice) => (
                <Card
                  key={invoice.id}
                  padding="sm"
                  role="link"
                  tabIndex={0}
                  aria-label={`查看发票 ${invoice.id}`}
                  onClick={() =>
                    navigate(routePath('me.invoices.detail').replace(':invoiceId', invoice.id))
                  }
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      navigate(routePath('me.invoices.detail').replace(':invoiceId', invoice.id))
                    }
                  }}
                  className="cursor-pointer space-y-2 transition active:bg-surface-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular text-body-strong text-foreground">
                      {invoice.orderId}
                    </span>
                    <Badge tone={ORDER_STATUS_BADGE_TONE[INVOICE_STATUS_TONE[invoice.status]]}>
                      {INVOICE_STATUS_LABEL[invoice.status]}
                    </Badge>
                  </div>
                  <p className="truncate text-caption text-muted-foreground">{invoice.subject}</p>
                  <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-2">
                    <span className="text-caption text-subtle-foreground">
                      {INVOICE_TYPE_LABEL[invoice.type]}
                    </span>
                    <PriceText value={invoice.amount} size="body" tone="ink" />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </DetailPage>
  )
}
