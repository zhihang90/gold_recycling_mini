import { useEffect, useRef, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  DetailPage,
  InlineNotice,
  KeyValueRow,
  PriceText,
  type BadgeTone,
} from '@/components'
import { formatDateTime } from '@/lib/money'
import { useDemoScene } from '@/lib/useDemoScene'
import { useReviewState } from '@/lib/useReviewState'
import {
  DEMO_RECHARGE_ORDERS,
  SAMPLE_RECHARGE_ORDER,
  completeRechargeOrder,
  creditWallet,
  maskAccountNo,
  readRechargeOrder,
  type RechargeStatus,
} from '@/mocks/wallet'
import { paths, routePath } from '@/routes/paths'
import { useNavigate, useSearchParams } from 'react-router-dom'

const STATUS_META: Record<RechargeStatus, { label: string; tone: BadgeTone }> = {
  waiting: { label: '待转账', tone: 'neutral' },
  detecting: { label: '到账确认中', tone: 'warning' },
  delayed: { label: '延迟未到账', tone: 'warning' },
  success: { label: '交易成功', tone: 'success' },
  failed: { label: '交易失败', tone: 'danger' },
  closed: { label: '已关闭', tone: 'neutral' },
}

const DEMO_STATUS: Record<string, RechargeStatus> = {
  detecting: 'detecting',
  success: 'success',
  delayed: 'delayed',
  failed: 'failed',
}

/** 充值详情：单据信息，从充值结果或资金流水进入 */
export function RechargeDetailPage() {
  const navigate = useNavigate()
  const demo = useDemoScene('me.recharge.detail')
  const review = useReviewState('me.recharge.detail')
  const reviewStatus = review.values.status ?? 'auto'
  const [params] = useSearchParams()
  const orderParam = params.get('order')
  const initial =
    (orderParam ? DEMO_RECHARGE_ORDERS[orderParam] : undefined) ??
    readRechargeOrder() ??
    SAMPLE_RECHARGE_ORDER
  const [order, setOrder] = useState(initial)
  const creditedRef = useRef(false)

  // 原型加速：检测中 8 秒后自动到账并只入账一次；评审态与延迟态不自动完成
  useEffect(() => {
    if (reviewStatus !== 'auto' || demo || order.status !== 'detecting') return
    const timer = window.setTimeout(() => {
      if (creditedRef.current) return
      creditedRef.current = true
      const next = completeRechargeOrder(order.id)
      if (next) {
        creditWallet(next.amount)
        setOrder(next)
      }
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [demo, order.id, order.status, reviewStatus])

  const status =
    reviewStatus !== 'auto'
      ? (reviewStatus as RechargeStatus)
      : demo && DEMO_STATUS[demo]
        ? DEMO_STATUS[demo]
        : order.status
  const meta = STATUS_META[status]
  const pending = status === 'delayed'

  return (
    <DetailPage
      title="充值详情"
      onBack={() => navigate(paths.meWallet)}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            block
            onClick={() => navigate(`${routePath('support.chat')}?demo=chat`)}
          >
            联系客服
          </Button>
          <Button block onClick={() => navigate(paths.meRecharge)}>
            再充一笔
          </Button>
        </div>
      }
    >
      <Card padding="md" className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-subtle-foreground">充值金额</span>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
        <PriceText value={order.amount} size="display" tone="ink" />
      </Card>

      {pending ? (
        <InlineNotice tone="warning">
          到账时间受银行通道影响，请稍后刷新查询；如已转账但未到账，请联系在线客服协助核对。
        </InlineNotice>
      ) : null}

      <Card padding="md">
        <KeyValueRow label="充值单号" value={order.id} />
        <KeyValueRow label="收款账号" value={maskAccountNo(order.accountNo)} />
        <KeyValueRow label="创建时间" value={formatDateTime(order.createdAt)} />
        {status === 'success' && order.paidAt ? (
          <KeyValueRow label="入账时间" value={formatDateTime(order.paidAt)} />
        ) : null}
      </Card>
    </DetailPage>
  )
}
