import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DetailPage,
  EmptyState,
  InvoiceTitleGroups,
  PriceText,
  SegmentedTabs,
  Toast,
} from '@/components'
import { ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ORDER_STATUS_BADGE_TONE } from '@/lib/statusTone'
import { useReviewState } from '@/lib/useReviewState'
import { readMember } from '@/mocks/member'
import {
  INVOICE_STATUS_LABEL,
  INVOICE_STATUS_TONE,
  INVOICE_TYPE_LABEL,
  deleteInvoiceTitle,
  readInvoiceTitles,
  readInvoiceableOrders,
  readInvoices,
  setDefaultInvoiceTitle,
  type InvoiceOrderType,
  type InvoiceStatus,
  type InvoiceTitle,
} from '@/mocks/invoices'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

type InvoiceFilter = 'all' | InvoiceStatus
type InvoiceTab = 'orders' | 'records' | 'titles'

const FILTERS: { value: InvoiceFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'issuing', label: '开票中' },
  { value: 'issued', label: '已开票' },
  { value: 'red-flushed', label: '已红冲' },
]

const TABS: { value: InvoiceTab; label: string }[] = [
  { value: 'orders', label: '可开票订单' },
  { value: 'records', label: '开票记录' },
  { value: 'titles', label: '发票抬头' },
]

function applyPathOf(orderId: string, orderType: InvoiceOrderType) {
  return `${routePath('me.invoices.apply')}?orderId=${orderId}&orderType=${orderType}`
}

function titleFormPath(titleId: string) {
  return routePath('me.invoices.titleEdit').replace(':titleId', titleId)
}

/**
 * 发票管理：可开票订单 / 开票记录 / 发票抬头三个 Tab。
 * 记录按状态筛选，卡片点击进入发票详情；抬头支持设为默认与删除。
 */
export function InvoiceListPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.invoices')
  const member = readMember()
  /** 个人账号只看个人购金发票，企业账号只看企业发票；未登录（评审直开）看全部 */
  const visibleType: InvoiceOrderType | undefined =
    member?.customerType === 'enterprise'
      ? 'enterprise'
      : member?.customerType === 'individual'
        ? 'sales'
        : undefined
  const [tab, setTab] = useState<InvoiceTab>(() =>
    review.values.filter !== 'auto' || review.values.data === 'empty' ? 'records' : 'orders',
  )
  const [filter, setFilter] = useState<InvoiceFilter>(() => {
    const value = review.values.filter
    return value === 'issuing' || value === 'issued' || value === 'red-flushed' ? value : 'all'
  })
  const [titles, setTitles] = useState<InvoiceTitle[]>(() => readInvoiceTitles())
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const invoiceable = readInvoiceableOrders().filter(
    (order) => !visibleType || order.orderType === visibleType,
  )
  const allRecordsRaw = review.values.data === 'empty' ? [] : readInvoices()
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

  const handleDefault = (id: string) => {
    setDefaultInvoiceTitle(id)
    setTitles(readInvoiceTitles())
    setToast('已设为默认抬头')
  }

  const requestDelete = (title: InvoiceTitle) => {
    if (title.isDefault) {
      setToast('默认抬头不可删除，请先设置其他抬头为默认')
      return
    }
    setDeleteTarget(title.id)
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    try {
      deleteInvoiceTitle(deleteTarget)
      setTitles(readInvoiceTitles())
      setToast('已删除该抬头')
    } catch (error) {
      setToast(error instanceof Error ? error.message : '删除失败，请稍后重试')
    }
    setDeleteTarget(null)
  }

  return (
    <>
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
                      <Badge tone="outline">
                        {order.orderType === 'enterprise' ? '企业订单' : '购买订单'}
                      </Badge>
                    </div>
                    <p className="text-caption text-muted-foreground">{order.subject}</p>
                    {order.note ? <p className="text-caption text-warning">{order.note}</p> : null}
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

        {tab === 'titles' ? (
          <section className="space-y-2">
            {titles.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="还没有发票抬头"
                description="添加个人或单位抬头后，申请开票时可直接选择。"
              />
            ) : (
              <InvoiceTitleGroups
                titles={titles}
                onSetDefault={handleDefault}
                onEdit={(id) => navigate(titleFormPath(id))}
                onDelete={requestDelete}
              />
            )}
            <Button size="lg" block onClick={() => navigate(titleFormPath('new'))}>
              添加发票抬头
            </Button>
          </section>
        ) : null}
      </DetailPage>

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="删除发票抬头"
        description="删除后无法恢复，申请开票时将不能再选择该抬头。"
        confirmText="删除"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
