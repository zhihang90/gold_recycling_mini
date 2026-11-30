import {
  Badge,
  Button,
  Card,
  DetailPage,
  EmptyState,
  FormField,
  InvoiceTitlePickerSheet,
  PriceText,
  Toast,
} from '@/components'
import { ChevronRight, ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { useReviewState } from '@/lib/useReviewState'
import { readMember } from '@/mocks/member'
import {
  applyInvoice,
  canUseSpecialInvoice,
  defaultInvoiceTitle,
  readInvoiceOrder,
  readInvoiceTitles,
  specialInvoiceBlockReason,
  type InvoiceTitle,
  type InvoiceType,
} from '@/mocks/invoices'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function titleFormPath(titleId: string, type?: string) {
  const base = routePath('me.invoices.titleEdit').replace(':titleId', titleId)
  return type ? `${base}?type=${type}` : base
}

function maskTaxNo(taxNo?: string) {
  if (!taxNo) return '—'
  return taxNo.length > 8 ? `${taxNo.slice(0, 4)}****${taxNo.slice(-4)}` : taxNo
}

/**
 * 申请开票：订单摘要 + 抬头选择（弹层）+ 接收邮箱。
 * 票种跟随所选抬头的票种；订单已开票 / 开票中时直接拦截。
 */
export function InvoiceApplyPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const review = useReviewState('me.invoices.apply')
  const member = readMember()

  const orderId = searchParams.get('orderId')
  const orderType = searchParams.get('orderType')
  const order = readInvoiceOrder(orderId, orderType)

  const titles = review.values.titles === 'empty' ? [] : readInvoiceTitles()
  const initialTitle = defaultInvoiceTitle(titles)
  const [titleId, setTitleId] = useState(initialTitle?.id ?? '')
  const [email, setEmail] = useState(initialTitle?.email ?? '')
  const [remark, setRemark] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const selectedTitle = titles.find((title) => title.id === titleId) ?? initialTitle
  const type: InvoiceType = selectedTitle?.invoiceType === 'special' ? 'special' : 'normal'

  if (!order) {
    const guest = !member
    return (
      <DetailPage
        title="申请开票"
        footer={
          guest ? (
            <Button
              size="lg"
              block
              onClick={() => navigate(paths.login, { state: loginRedirectState() })}
            >
              去登录
            </Button>
          ) : (
            <Button size="lg" block onClick={() => navigate(routePath('me.invoices'))}>
              返回发票管理
            </Button>
          )
        }
      >
        <EmptyState
          icon={ReceiptText}
          title={guest ? '登录后申请开票' : '订单不存在'}
          description={
            guest
              ? '登录后可查看可开票订单并申请电子发票。'
              : '请从可开票订单进入申请开票，或返回发票管理重新选择。'
          }
        />
      </DetailPage>
    )
  }

  const latest = order.latest
  const blockedByReview = review.values.state === 'blocked'
  const alreadyRequested =
    latest !== undefined && (latest.status === 'issuing' || latest.status === 'issued')
  if (alreadyRequested || blockedByReview) {
    const status = latest?.status === 'issuing' ? 'issuing' : 'issued'
    const detailPath = latest
      ? routePath('me.invoices.detail').replace(':invoiceId', latest.id)
      : undefined
    return (
      <DetailPage
        title="申请开票"
        footer={
          detailPath ? (
            <Button size="lg" block onClick={() => navigate(detailPath)}>
              查看发票
            </Button>
          ) : (
            <Button size="lg" block onClick={() => navigate(routePath('me.invoices'))}>
              返回发票管理
            </Button>
          )
        }
      >
        <EmptyState
          icon={ReceiptText}
          title={status === 'issuing' ? '该订单正在开票' : '该订单已开具发票'}
          description="同一笔订单无需重复申请，可前往发票详情查看开票进度与票面信息。"
        />
      </DetailPage>
    )
  }

  const selectTitle = (title: InvoiceTitle) => {
    setTitleId(title.id)
    setEmail(title.email ?? '')
  }

  const submit = () => {
    if (!selectedTitle) {
      setToast('请选择发票抬头')
      return
    }
    if (!EMAIL_RE.test(email.trim())) {
      setToast('请输入正确的接收邮箱')
      return
    }
    if (type === 'special' && !canUseSpecialInvoice(selectedTitle)) {
      setToast(specialInvoiceBlockReason(selectedTitle) || '所选抬头暂不支持开具增值税专用发票')
      return
    }

    setSubmitting(true)
    try {
      const invoice = applyInvoice({
        orderId: order.orderId,
        orderType: order.orderType,
        titleId: selectedTitle.id,
        type,
        email: email.trim(),
        subject: order.subject,
        amount: order.amount,
        remark,
      })
      navigate(routePath('me.invoices.detail').replace(':invoiceId', invoice.id), {
        replace: true,
      })
    } catch (error) {
      setSubmitting(false)
      setToast(error instanceof Error ? error.message : '提交失败，请稍后重试')
    }
  }

  return (
    <>
      <DetailPage
        title="申请开票"
        contentClassName="space-y-3"
        footer={
          <Button
            size="lg"
            block
            loading={submitting}
            disabled={titles.length === 0}
            onClick={submit}
          >
            提交申请
          </Button>
        }
      >
        <Card padding="md" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption text-subtle-foreground">订单号</span>
            <span className="tabular text-body-strong text-foreground">{order.orderId}</span>
          </div>
          {order.latest?.status === 'red-flushed' ? (
            <p className="text-caption text-warning">该订单上一张发票已红冲，可重新申请开票</p>
          ) : null}
          <div className="flex items-end justify-between gap-2 border-t border-border-subtle pt-2">
            <span className="text-caption text-subtle-foreground">实付金额</span>
            <PriceText value={order.amount} size="section" tone="price" />
          </div>
        </Card>

        <section className="space-y-2">
          <p className="px-1 text-caption text-subtle-foreground">发票抬头</p>
          <Card
            padding="md"
            role="button"
            tabIndex={0}
            aria-label="选择发票抬头"
            onClick={() => setPickerOpen(true)}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget) return
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setPickerOpen(true)
              }
            }}
            className="cursor-pointer transition active:bg-surface-2"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-strong text-foreground">
                    {selectedTitle?.name ?? '请选择发票抬头'}
                  </span>
                  {selectedTitle ? (
                    <Badge tone="outline">
                      {selectedTitle.type === 'personal' ? '个人' : '企业'}
                    </Badge>
                  ) : null}
                  {selectedTitle?.isDefault ? <Badge tone="gold">默认</Badge> : null}
                </div>
                {selectedTitle ? (
                  <p className="text-caption tabular text-subtle-foreground">
                    {selectedTitle.type === 'enterprise'
                      ? `税号 ${maskTaxNo(selectedTitle.taxNo)}`
                      : '个人抬头无需税号'}
                  </p>
                ) : (
                  <p className="text-caption text-subtle-foreground">
                    还没有发票抬头，点击选择或添加
                  </p>
                )}
              </div>
              <ChevronRight size={16} className="shrink-0 text-icon-muted" />
            </div>
          </Card>
        </section>

        <FormField
          label="接收邮箱"
          required
          type="email"
          inputMode="email"
          placeholder="请输入接收电子发票的邮箱"
          hint="电子发票开具后将发送至该邮箱"
          value={email}
          onChange={setEmail}
        />

        <FormField
          label="备注"
          multiline
          rows={3}
          maxLength={100}
          placeholder="选填，如发票备注栏需要填写的内容"
          value={remark}
          onChange={setRemark}
        />
      </DetailPage>

      <InvoiceTitlePickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        titles={titles}
        selectedId={selectedTitle?.id ?? null}
        onSelect={selectTitle}
        onAdd={() => navigate(titleFormPath('new'))}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
