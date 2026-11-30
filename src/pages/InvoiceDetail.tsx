import {
  Badge,
  Button,
  Card,
  DetailPage,
  EmptyState,
  KeyValueRow,
  MediaVisual,
  PriceText,
  Toast,
} from '@/components'
import { ReceiptText } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { images } from '@/assets/images'
import { formatDateTime } from '@/lib/money'
import { useReviewState } from '@/lib/useReviewState'
import { ORDER_STATUS_BADGE_TONE } from '@/lib/statusTone'
import {
  INVOICE_STATUS_LABEL,
  INVOICE_STATUS_TONE,
  INVOICE_TYPE_LABEL,
  findInvoice,
  type Invoice,
  type InvoiceStatus,
} from '@/mocks/invoices'
import { routePath } from '@/routes/paths'

const SELLER = '深圳市安盛华黄金珠宝有限公司'

/**
 * 发票详情：开票状态、发票信息、票面预览与下载。
 * 开票中每秒刷新一次，开具完成后自动切换为已开票并补齐票号。
 */
export function InvoiceDetailPage() {
  const navigate = useNavigate()
  const { invoiceId } = useParams<{ invoiceId: string }>()
  const review = useReviewState('me.invoices.detail')
  const reviewStatus = review.values.status ?? 'auto'
  const [storedInvoice, setStoredInvoice] = useState<Invoice | undefined>(() =>
    findInvoice(invoiceId),
  )
  const [toast, setToast] = useState<string | null>(null)

  const status = storedInvoice?.status

  useEffect(() => {
    if (reviewStatus !== 'auto' || status !== 'issuing') return
    const timer = window.setInterval(() => {
      const next = findInvoice(invoiceId)
      if (next) setStoredInvoice(next)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [status, invoiceId, reviewStatus])

  /** 评审可覆盖票面状态，不写回真实发票数据 */
  const invoice = useMemo(() => {
    if (!storedInvoice || reviewStatus === 'auto' || reviewStatus === storedInvoice.status) {
      return storedInvoice
    }
    const nextStatus = reviewStatus as InvoiceStatus
    return {
      ...storedInvoice,
      status: nextStatus,
      invoiceNo:
        nextStatus === 'issuing' ? undefined : (storedInvoice.invoiceNo ?? '26442000000000000001'),
      issuedAt: nextStatus === 'issuing' ? undefined : (storedInvoice.issuedAt ?? storedInvoice.appliedAt),
      redReason:
        nextStatus === 'red-flushed'
          ? (storedInvoice.redReason ?? '购买方信息填写错误')
          : storedInvoice.redReason,
      redAt:
        nextStatus === 'red-flushed'
          ? (storedInvoice.redAt ?? storedInvoice.appliedAt)
          : storedInvoice.redAt,
    }
  }, [storedInvoice, reviewStatus])

  if (!invoice) {
    return (
      <DetailPage
        title="发票详情"
        footer={
          <Button size="lg" block onClick={() => navigate(routePath('me.invoices'))}>
            返回发票列表
          </Button>
        }
      >
        <EmptyState
          icon={ReceiptText}
          title="发票不存在"
          description="该发票可能已被删除或链接有误，请返回发票管理重新查看。"
        />
      </DetailPage>
    )
  }

  const issuing = invoice.status === 'issuing'
  const issued = invoice.status === 'issued'
  const redFlushed = invoice.status === 'red-flushed'
  const taxNo = invoice.titleSnapshot.taxNo

  const downloadInvoice = () => {
    const link = document.createElement('a')
    link.href = images.invoiceSample
    link.download = '电子发票.jpg'
    link.click()
  }

  const footer = issued ? (
    <div className="grid grid-cols-2 gap-3">
      <Button onClick={downloadInvoice}>下载发票</Button>
      <Button variant="secondary" onClick={() => setToast(`发票已发送至 ${invoice.email}`)}>
        发送至邮箱
      </Button>
    </div>
  ) : redFlushed ? (
    <Button size="lg" block disabled>
      已红冲，不支持换开
    </Button>
  ) : (
    <Button size="lg" block disabled>
      开票中，预计 T+1 开具
    </Button>
  )

  return (
    <>
      <DetailPage title="发票详情" contentClassName="space-y-3" footer={footer}>
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption text-subtle-foreground">开票状态</span>
            <Badge tone={ORDER_STATUS_BADGE_TONE[INVOICE_STATUS_TONE[invoice.status]]}>
              {INVOICE_STATUS_LABEL[invoice.status]}
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption text-muted-foreground">
              {INVOICE_TYPE_LABEL[invoice.type]}
            </span>
            <span className="tabular text-caption text-subtle-foreground">{invoice.orderId}</span>
          </div>
          {issuing ? (
            <p className="rounded-md bg-surface-2 px-3 py-2 text-caption text-muted-foreground">
              预计 T+1 开具，开具后自动更新发票号码，请稍后刷新查看。
            </p>
          ) : null}
        </Card>

        <Card padding="md">
          <h2 className="pb-1 text-card-title text-foreground">发票信息</h2>
          <KeyValueRow
            label="发票号码"
            value={<span className="tabular">{invoice.invoiceNo ?? '开具中'}</span>}
          />
          <KeyValueRow
            label="发票代码"
            value={<span className="tabular">{invoice.invoiceCode ?? '—'}</span>}
          />
          <KeyValueRow
            label="开票日期"
            value={invoice.issuedAt ? formatDateTime(invoice.issuedAt) : '—'}
          />
          <KeyValueRow label="购买方名称" value={invoice.titleSnapshot.name} />
          <KeyValueRow
            label="购买方税号"
            value={taxNo ? <span className="tabular">{taxNo}</span> : '—'}
          />
          <KeyValueRow label="销售方" value={SELLER} />
          <KeyValueRow label="接收邮箱" value={invoice.email} />
          <div className="my-1 h-px bg-border-subtle" />
          <KeyValueRow label="商品明细" value={invoice.subject} />
          <KeyValueRow
            label="发票金额"
            value={<PriceText value={invoice.amount} size="body" tone="ink" />}
          />
        </Card>

        {redFlushed ? (
          <Card padding="md">
            <h2 className="pb-1 text-card-title text-foreground">红冲信息</h2>
            <KeyValueRow label="红冲原因" value={invoice.redReason ?? '购买方信息填写错误'} />
            <KeyValueRow
              label="红冲时间"
              value={invoice.redAt ? formatDateTime(invoice.redAt) : '—'}
            />
          </Card>
        ) : null}

        <Card padding="sm" className="space-y-2">
          <p className="px-1 text-caption text-subtle-foreground">票面预览</p>
          <MediaVisual
            src={images.invoiceSample}
            alt="电子发票票面"
            ratio="tall"
            className="rounded-md bg-surface-2"
          />
        </Card>

        {redFlushed ? (
          <p className="px-1 text-caption leading-relaxed text-subtle-foreground">
            原发票已红冲作废，不支持线上换开。
          </p>
        ) : null}
      </DetailPage>

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
