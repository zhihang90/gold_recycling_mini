import { Button, Card, DetailPage, EmptyState, KeyValueRow } from '@/components'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  PICKUP_VERIFIER,
  findEnterpriseOrder,
  type EnterpriseOrder,
} from '@/mocks/enterpriseOrders'
import { enterpriseOrderDetailPath, routePath } from '@/routes/paths'

/** 核销成功结果页：独立路由，展示订单摘要与核销人、核销时间 */
export function PickupVerifyResultPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const orderId = params.get('orderId') ?? ''
  const order: EnterpriseOrder | undefined = orderId
    ? findEnterpriseOrder(orderId)
    : undefined

  if (!order || order.status !== 'picked-up') {
    return (
      <DetailPage title="核销成功">
        <div className="pt-10">
          <EmptyState
            icon={CircleAlert}
            title="暂无核销结果"
            description="核销结果仅在门店扫描提货二维码成功后展示。"
            action={<Button onClick={() => navigate(routePath('me.pickupVerify'))}>返回提货核销</Button>}
          />
        </div>
      </DetailPage>
    )
  }

  return (
    <DetailPage
      title="核销成功"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => navigate(routePath('me.pickupVerify.scan'))}>
            继续扫码
          </Button>
          <Button onClick={() => navigate(enterpriseOrderDetailPath(order.id))}>
            查看订单详情
          </Button>
        </div>
      }
    >
      <div className="pb-2 pt-6 text-center">
        <CheckCircle2 size={64} strokeWidth={1.4} className="mx-auto text-success" aria-hidden="true" />
        <p className="mt-3 text-section text-foreground">核销成功</p>
        <p className="mt-1 text-caption text-muted-foreground">订单已更新为已提货</p>
      </div>

      <Card padding="md">
        <KeyValueRow
          label="订单号"
          value={<span className="tabular">{order.id}</span>}
          emphasis
        />
        <KeyValueRow label="提货单位" value={order.companyName ?? '—'} />
        <KeyValueRow label="商品规格" value={`足金投资金条 ${order.grams}克 · 共 1 件`} />
        <KeyValueRow label="实付金额" value={`¥${order.total.toLocaleString()}`} />
        <KeyValueRow label="核销人" value={order.pickedUpBy ?? PICKUP_VERIFIER.name} />
        <KeyValueRow label="核销时间" value={order.pickedUpAt ?? '—'} />
        <KeyValueRow label="核销门店" value={PICKUP_VERIFIER.store} />
      </Card>

      <p className="px-1 text-caption leading-relaxed text-subtle-foreground">
        核销记录已保存，可在提货核销工作台查看。
      </p>
    </DetailPage>
  )
}
