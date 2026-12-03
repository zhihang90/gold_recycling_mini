import {
  Badge,
  Button,
  Card,
  Chip,
  ChipRow,
  DetailPage,
  EmptyState,
  FormField,
  PriceText,
  Toast,
} from '@/components'
import { ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { useReviewState } from '@/lib/useReviewState'
import { maskTaxNo } from '@/lib/validation'
import { getAuthSummary, readMember } from '@/mocks/member'
import { applyInvoice, readInvoiceBuyer, readInvoiceOrder } from '@/mocks/invoices'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * 申请开票：订单摘要 + 实名购买方信息（只读）+ 发票类型 + 接收邮箱。
 * 购买方必须与账户实名一致，不提供抬头选择；订单已开票 / 开票中时直接拦截。
 */
export function InvoiceApplyPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const review = useReviewState('me.invoices.apply')
  const reviewAccount = review.values.account ?? 'auto'
  const reviewState = review.values.state ?? 'auto'
  const realMember = readMember()
  const member = reviewAccount === 'guest' ? null : realMember
  const buyer = reviewState === 'unverified' ? null : readInvoiceBuyer()

  const orderId = searchParams.get('orderId')
  const orderType = searchParams.get('orderType')
  const order = readInvoiceOrder(orderId, orderType)

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  if (!order || reviewState === 'missing') {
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

  if (!member) {
    return (
      <DetailPage
        title="申请开票"
        footer={
          <Button
            size="lg"
            block
            onClick={() => navigate(paths.login, { state: loginRedirectState() })}
          >
            去登录
          </Button>
        }
      >
        <EmptyState
          icon={ReceiptText}
          title="登录后申请开票"
          description="开票购买方信息须与账户实名信息一致，请先登录。"
        />
      </DetailPage>
    )
  }

  if (!buyer) {
    const auth = getAuthSummary(member)
    const verifyPath =
      auth.identity === 'enterprise'
        ? paths.meEnterpriseAuth
        : auth.identity === 'none'
          ? paths.meAuthType
          : paths.meAuth
    return (
      <DetailPage
        title="申请开票"
        footer={
          <Button size="lg" block onClick={() => navigate(verifyPath)}>
            去完成实名认证
          </Button>
        }
      >
        <EmptyState
          icon={ReceiptText}
          title="请先完成实名认证"
          description="根据监管要求，发票购买方信息须与账户实名信息一致，完成认证后即可申请开票。"
        />
      </DetailPage>
    )
  }

  if (!order.eligible && !order.latest) {
    return (
      <DetailPage
        title="申请开票"
        footer={
          <Button size="lg" block onClick={() => navigate(routePath('me.invoices'))}>
            返回发票管理
          </Button>
        }
      >
        <EmptyState
          icon={ReceiptText}
          title={
            order.orderType === 'enterprise' ? '订单提货后可申请开票' : '订单完成后可申请开票'
          }
          description="仅已完成（企业已提货）且无有效发票的订单可申请开票。"
        />
      </DetailPage>
    )
  }

  const latest = order.latest
  const forcedStatus =
    reviewState === 'issuing' || reviewState === 'issued' ? reviewState : undefined
  const alreadyRequested =
    reviewState !== 'ready' &&
    !forcedStatus &&
    latest !== undefined &&
    (latest.status === 'issuing' || latest.status === 'issued')
  if (forcedStatus || alreadyRequested) {
    const status = forcedStatus ?? (latest?.status === 'issuing' ? 'issuing' : 'issued')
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

  const submit = () => {
    if (!EMAIL_RE.test(email.trim())) {
      setToast('请输入正确的接收邮箱')
      return
    }

    setSubmitting(true)
    try {
      const invoice = applyInvoice({
        orderId: order.orderId,
        orderType: order.orderType,
        type: 'normal',
        email: email.trim(),
        subject: order.subject,
        amount: order.amount,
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
          <Button size="lg" block loading={submitting} onClick={submit}>
            提交申请
          </Button>
        }
      >
        <Card padding="md" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption text-subtle-foreground">订单号</span>
            <span className="tabular text-body-strong text-foreground">{order.orderId}</span>
          </div>
          <div className="flex items-end justify-between gap-2 border-t border-border-subtle pt-2">
            <span className="text-caption text-subtle-foreground">实付金额</span>
            <PriceText value={order.amount} size="section" tone="price" />
          </div>
        </Card>

        <section className="space-y-2">
          <p className="px-1 text-caption text-subtle-foreground">购买方信息</p>
          <Card padding="md" className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-body-strong text-foreground">{buyer.name}</span>
              <Badge tone="outline">{buyer.identity === 'personal' ? '个人' : '企业'}</Badge>
            </div>
            <p className="text-caption tabular text-subtle-foreground">
              {buyer.taxNo ? `统一社会信用代码 ${maskTaxNo(buyer.taxNo)}` : '个人开票无需税号'}
            </p>
          </Card>
        </section>

        <section className="space-y-2">
          <p className="px-1 text-caption text-subtle-foreground">发票类型</p>
          <Card padding="md">
            <ChipRow>
              <Chip active className="pointer-events-none">
                电子普通发票
              </Chip>
            </ChipRow>
          </Card>
        </section>

        <FormField
          label="接收邮箱"
          required
          type="email"
          inputMode="email"
          placeholder="请输入接收电子发票的邮箱"
          value={email}
          onChange={setEmail}
        />
      </DetailPage>

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
