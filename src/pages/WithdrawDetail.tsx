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
import { formatDateTime } from '@/lib/money'
import { useDemoScene } from '@/lib/useDemoScene'
import {
  DEMO_WITHDRAW_ORDERS,
  SAMPLE_WITHDRAW_ORDER,
  readWithdrawOrder,
  type WithdrawStatus,
} from '@/mocks/wallet'
import { paths, routePath } from '@/routes/paths'
import { useNavigate, useSearchParams } from 'react-router-dom'

const STATUS_META: Record<WithdrawStatus, { label: string; tone: BadgeTone }> = {
  processing: { label: '处理中', tone: 'warning' },
  reviewing: { label: '审核中', tone: 'warning' },
  success: { label: '交易成功', tone: 'success' },
  failed: { label: '交易失败', tone: 'danger' },
  cancelled: { label: '已取消', tone: 'neutral' },
}

const DEMO_STATUS: Record<string, WithdrawStatus> = {
  processing: 'processing',
  reviewing: 'reviewing',
  success: 'success',
  failed: 'failed',
  cancelled: 'cancelled',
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
  if (status === 'reviewing') {
    return [
      { key: 'submit', title: '提交提现申请', time: created, state: 'done' },
      { key: 'review', title: '人工审核', description: '预计 2 小时内完成', state: 'current' },
      { key: 'accepted', title: '机构受理', state: 'pending' },
      { key: 'paid', title: '银行到账', state: 'pending' },
    ]
  }
  if (status === 'failed') {
    return [
      { key: 'submit', title: '提交提现申请', time: created, state: 'done' },
      { key: 'accepted', title: '机构受理', state: 'done' },
      { key: 'returned', title: '银行退回', description: '资金已回到余额', time: finished, state: 'done' },
    ]
  }
  if (status === 'cancelled') {
    return [
      { key: 'submit', title: '提交提现申请', time: created, state: 'done' },
      { key: 'cancelled', title: '已取消', description: '未出款，金额已回到余额', time: finished, state: 'done' },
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
  const demo = useDemoScene()
  const [params] = useSearchParams()
  const orderParam = params.get('order')
  const order =
    (orderParam ? DEMO_WITHDRAW_ORDERS[orderParam] : undefined) ??
    readWithdrawOrder() ??
    SAMPLE_WITHDRAW_ORDER
  const status = demo && DEMO_STATUS[demo] ? DEMO_STATUS[demo] : order.status
  const meta = STATUS_META[status]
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
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" block onClick={() => navigate(paths.meAccounts)}>
              更换银行卡
            </Button>
            <Button block onClick={() => navigate(paths.meWithdraw)}>
              重新提现
            </Button>
          </div>
        ) : status === 'cancelled' ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" block onClick={() => navigate(supportPath)}>
              联系客服
            </Button>
            <Button block onClick={() => navigate(paths.meWithdraw)}>
              再提一笔
            </Button>
          </div>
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
              ? `${arrived} 元已回到余额，可更换银行卡重试`
              : status === 'cancelled'
                ? '提现已取消，金额已回到余额'
                : status === 'reviewing'
                  ? '人工审核中，预计 2 小时内完成'
                  : '通常实时到账，最迟 2 小时内'}
        </p>
      </Card>

      {status === 'processing' ? (
        <InlineNotice tone="info">
          机构未确认前金额保持冻结；到账后自动扣减冻结并更新流水。
        </InlineNotice>
      ) : status === 'reviewing' ? (
        <InlineNotice tone="info">
          为保障资金安全，本笔提现需人工审核，预计 2 小时内完成。
        </InlineNotice>
      ) : status === 'failed' ? (
        <InlineNotice tone="warning">
          银行已退回，{arrived} 元已回到余额，请更换本人同名银行卡后重试。
        </InlineNotice>
      ) : status === 'cancelled' ? (
        <InlineNotice tone="info">提现已取消，不产生资金流水。</InlineNotice>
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
