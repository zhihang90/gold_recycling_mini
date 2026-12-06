import {
  Badge,
  Button,
  Card,
  DetailPage,
  InlineNotice,
  KeyValueRow,
  PriceText,
  StatusTimeline,
  type BadgeTone,
  type TimelineItem,
} from '@/components'
import { useEffect, useRef, useState } from 'react'

import { formatDateTime } from '@/lib/money'
import { useDemoScene } from '@/lib/useDemoScene'
import { useReviewState } from '@/lib/useReviewState'
import { readMember } from '@/mocks/member'
import {
  DEMO_WITHDRAW_ORDERS,
  SAMPLE_WITHDRAW_ORDER,
  completeWithdrawOrder,
  readWithdrawOrder,
  type WithdrawStatus,
} from '@/mocks/wallet'
import { paths, routePath } from '@/routes/paths'
import { useNavigate, useSearchParams } from 'react-router-dom'

const STATUS_META: Record<WithdrawStatus, { label: string; tone: BadgeTone }> = {
  processing: { label: '处理中', tone: 'warning' },
  success: { label: '交易成功', tone: 'success' },
  failed: { label: '交易失败', tone: 'danger' },
}

const DEMO_STATUS: Record<string, WithdrawStatus> = {
  processing: 'processing',
  success: 'success',
  failed: 'failed',
}

function timelineOf(
  status: WithdrawStatus,
  createdAt: number,
  finishedAt?: number,
): TimelineItem[] {
  const created = formatDateTime(createdAt)
  const finished = finishedAt ? formatDateTime(finishedAt) : undefined
  if (status === 'success') {
    return [
      { key: 'submit', title: '提交提现申请', time: created, state: 'done' },
      { key: 'accepted', title: '机构受理', state: 'done' },
      { key: 'paid', title: '银行到账', time: finished, state: 'done' },
    ]
  }
  if (status === 'failed') {
    return [
      { key: 'submit', title: '提交提现申请', time: created, state: 'done' },
      { key: 'accepted', title: '机构受理', state: 'done' },
      { key: 'returned', title: '银行退回', description: '资金已回到余额', time: finished, state: 'done' },
    ]
  }
  return [
    { key: 'submit', title: '提交提现申请', time: created, state: 'done' },
    { key: 'accepted', title: '机构受理', state: 'done' },
    { key: 'bank', title: '银行处理中', state: 'current' },
    { key: 'paid', title: '到账成功', state: 'pending' },
  ]
}

/** 提现详情：提交后恢复、状态时间轴与失败重试入口 */
export function WithdrawDetailPage() {
  const navigate = useNavigate()
  const demo = useDemoScene('me.withdraw.detail')
  const review = useReviewState('me.withdraw.detail')
  const reviewStatus = review.values.status ?? 'auto'
  const [params] = useSearchParams()
  const orderParam = params.get('order')
  const initial =
    (orderParam ? DEMO_WITHDRAW_ORDERS[orderParam] : undefined) ??
    readWithdrawOrder() ??
    SAMPLE_WITHDRAW_ORDER
  const [order, setOrder] = useState(initial)
  const completedRef = useRef(false)

  // 原型加速：处理中 1.5 秒后自动到账，展示真实终态；评审态下保持所选状态
  useEffect(() => {
    if (reviewStatus !== 'auto' || demo || order.status !== 'processing' || completedRef.current) return
    const timer = window.setTimeout(() => {
      completedRef.current = true
      const next = completeWithdrawOrder(order.id)
      if (next) setOrder(next)
      // 无本地提现单（样例 / 直达）时只做展示态推进，避免定时器空转
      else if (!readWithdrawOrder()) {
        setOrder({ ...order, status: 'success', finishedAt: Date.now() })
      }
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [demo, order.id, order.status, reviewStatus])

  const status =
    reviewStatus !== 'auto'
      ? (reviewStatus as WithdrawStatus)
      : demo && DEMO_STATUS[demo]
        ? DEMO_STATUS[demo]
        : order.status
  const meta = STATUS_META[status]
  const isEnterprise = readMember()?.customerType === 'enterprise'
  const supportPath = `${routePath('support.chat')}?demo=chat`
  const arrived = order.arrivedAmount.toFixed(2)

  return (
    <DetailPage
      title="提现详情"
      onBack={() => navigate(paths.meWallet)}
      footer={
        status === 'success' ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" block onClick={() => navigate(paths.meWallet)}>
              查看余额
            </Button>
            <Button block onClick={() => navigate(paths.meWithdraw)}>
              再提一笔
            </Button>
          </div>
        ) : status === 'failed' ? (
          isEnterprise ? (
            <Button block onClick={() => navigate(paths.meWithdraw)}>
              重新提现
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" block onClick={() => navigate(paths.meAccounts)}>
                更换银行卡
              </Button>
              <Button block onClick={() => navigate(paths.meWithdraw)}>
                重新提现
              </Button>
            </div>
          )
        ) : (
          <Button variant="secondary" block onClick={() => navigate(supportPath)}>
            联系客服
          </Button>
        )
      }
    >
      <Card padding="md" className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-subtle-foreground">提现金额</span>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
        <PriceText value={order.amount} size="display" tone="ink" />
        <p className="text-caption text-subtle-foreground">
          {status === 'success'
            ? `${arrived} 元已到账${order.bank}（尾号 ${order.cardTail}）`
            : status === 'failed'
              ? `${arrived} 元已回到余额，${isEnterprise ? '可重新提现' : '可更换银行卡重试'}`
              : '通常实时到账，最迟 2 小时内'}
        </p>
      </Card>

      {status === 'processing' ? (
        <InlineNotice tone="info">
          已自动提交银行出款，金额在到账前保持冻结；到账后自动更新余额与流水。
        </InlineNotice>
      ) : status === 'failed' ? (
        <InlineNotice tone="warning">
          银行已退回，{arrived} 元已回到余额，请更换本人同名银行卡后重试。
        </InlineNotice>
      ) : null}

      <Card padding="md">
        <h2 className="mb-3 text-body-strong text-foreground">进度</h2>
        <StatusTimeline items={timelineOf(status, order.createdAt, order.finishedAt)} />
      </Card>

      <Card padding="md">
        <KeyValueRow label="提现单号" value={order.id} />
        <KeyValueRow label="到账卡" value={`${order.bank}（尾号 ${order.cardTail}）`} />
        <KeyValueRow label="手续费" value={`${order.fee.toFixed(2)} 元`} />
        <KeyValueRow label="提交时间" value={formatDateTime(order.createdAt)} />
        {status === 'success' && order.finishedAt ? (
          <KeyValueRow label="到账时间" value={formatDateTime(order.finishedAt)} />
        ) : null}
      </Card>
    </DetailPage>
  )
}
