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
import {
  DEMO_RECHARGE_ORDERS,
  SAMPLE_RECHARGE_ORDER,
  maskAccountNo,
  readRechargeOrder,
  type RechargeStatus,
} from '@/mocks/wallet'
import { paths, routePath } from '@/routes/paths'
import { useNavigate, useSearchParams } from 'react-router-dom'

const STATUS_META: Record<RechargeStatus, { label: string; tone: BadgeTone }> = {
  waiting: { label: '待转账', tone: 'neutral' },
  detecting: { label: '处理中', tone: 'warning' },
  delayed: { label: '处理中', tone: 'warning' },
  pendingClaim: { label: '处理中', tone: 'warning' },
  success: { label: '交易成功', tone: 'success' },
  failed: { label: '交易失败', tone: 'danger' },
  closed: { label: '已关闭', tone: 'neutral' },
}

const DEMO_STATUS: Record<string, RechargeStatus> = {
  success: 'success',
  delayed: 'delayed',
  pendingClaim: 'pendingClaim',
}

/** 充值详情：单据信息，从充值结果或资金流水进入 */
export function RechargeDetailPage() {
  const navigate = useNavigate()
  const demo = useDemoScene()
  const [params] = useSearchParams()
  const orderParam = params.get('order')
  const order =
    (orderParam ? DEMO_RECHARGE_ORDERS[orderParam] : undefined) ??
    readRechargeOrder() ??
    SAMPLE_RECHARGE_ORDER
  const status = demo && DEMO_STATUS[demo] ? DEMO_STATUS[demo] : order.status
  const meta = STATUS_META[status]
  const pending = status === 'delayed' || status === 'pendingClaim'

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
          {status === 'pendingClaim'
            ? '资金已收到但暂未匹配到充值单，核对完成后自动入账；7 天未认领会原路退回。'
            : '到账时间受银行通道影响，可稍后刷新或联系客服协助核对。'}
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
