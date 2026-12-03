import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  Button,
  Card,
  ChoiceGroup,
  DetailPage,
  EmptyState,
  FormField,
  InlineNotice,
  MediaVisual,
  PhotoUploader,
  PriceText,
} from '@/components'
import {
  AFTER_SALE_REASONS,
  DEMO_AFTER_SALES,
  activeAfterSaleOf,
  canApplyAfterSale,
  createAfterSale,
} from '@/mocks/afterSales'
import { findProduct } from '@/mocks/goldShop'
import { DEMO_SALES_ORDERS, findSalesOrder, salesTotal } from '@/mocks/salesOrders'
import { orderDetailPath, routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/**
 * 申请售后：仅「已完成」且完成后 15 天内、无进行中售后单的订单可进入。
 * 直接访问时参数缺失或已超期，给空态兜底。
 */
export function BuyAfterSaleApplyPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const review = useReviewState('orders.buy.afterSaleApply')
  const reviewState = review.values.state ?? 'auto'
  const orderId = params.get('orderId') ?? ''
  const fallbackOrder = DEMO_SALES_ORDERS.find((item) => item.status === 'completed')
  const order =
    reviewState === 'form'
      ? fallbackOrder
      : (findSalesOrder(orderId) ?? DEMO_SALES_ORDERS.find((item) => item.id === orderId))

  const [reason, setReason] = useState<string>(AFTER_SALE_REASONS[0].value)
  const [description, setDescription] = useState('')
  const [evidence, setEvidence] = useState<string[]>([])
  const [error, setError] = useState('')

  if (!order || reviewState === 'missing') {
    return (
      <DetailPage title="申请售后">
        <EmptyState
          title="订单不存在"
          description="请从订单详情进入售后申请。"
          action={<Button onClick={() => navigate(orderDetailPath(orderId))}>返回订单</Button>}
        />
      </DetailPage>
    )
  }

  const active =
    reviewState === 'active'
      ? (activeAfterSaleOf(order.id) ?? DEMO_AFTER_SALES[0])
      : reviewState === 'form'
        ? undefined
        : activeAfterSaleOf(order.id)
  if (active) {
    return (
      <DetailPage title="申请售后">
        <EmptyState
          title="该订单正在售后处理中"
          description="同一订单同时只能有一条进行中的售后申请。"
          action={
            <Button
              onClick={() =>
                navigate(`${routePath('orders.buy.afterSaleDetail')}?id=${active.id}`)
              }
            >
              查看售后进度
            </Button>
          }
        />
      </DetailPage>
    )
  }

  if (reviewState === 'expired' || (reviewState !== 'form' && !canApplyAfterSale(order))) {
    return (
      <DetailPage title="申请售后">
        <EmptyState
          title="当前订单暂不支持申请售后"
          description="仅已完成且完成时间在 15 天内的订单可申请；待发货请联系客服，待收货请当场拒收并拍照留证。"
          action={<Button onClick={() => navigate(orderDetailPath(order.id))}>返回订单</Button>}
        />
      </DetailPage>
    )
  }

  const product = findProduct(order.lines[0]?.productId ?? '')
  const total = salesTotal(order)

  const submit = () => {
    if (description.trim().length < 5) {
      setError('请至少填写 5 个字的问题描述')
      return
    }
    const record = createAfterSale({
      orderId: order.id,
      reason,
      description,
      evidence,
    })
    navigate(`${routePath('orders.buy.afterSaleDetail')}?id=${record.id}`, { replace: true })
  }

  return (
    <DetailPage
      title="申请售后"
      footer={
        <Button block onClick={submit}>
          提交申请
        </Button>
      }
    >
      <InlineNotice tone="warning" title="黄金商品售后说明">
        黄金不支持七天无理由退换。仅质量问题可申请售后，提交后由运营在 1~3 个工作日内审核；
        是否退货、退款或拒绝以平台审核结果为准。
      </InlineNotice>

      <Card padding="md" className="space-y-3">
        <div className="flex gap-3">
          {product ? (
            <MediaVisual
              src={product.image}
              alt={product.name}
              className="h-16 w-16 shrink-0 rounded-md bg-gold-50"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-body-strong text-foreground">
              {product?.name ?? '足金投资金条'}
            </p>
            <p className="mt-1 text-caption text-subtle-foreground">
              订单号 {order.id} · 完成时间 {order.completedAt ?? order.createdAt}
            </p>
            <p className="mt-1 text-caption text-subtle-foreground">
              规格 {order.lines[0]?.spec ?? '—'} · 共 {order.lines[0]?.quantity ?? 0} 件
            </p>
          </div>
          <PriceText value={total} size="body" tone="price" className="shrink-0" />
        </div>
      </Card>

      <Card padding="md" className="space-y-4">
        <ChoiceGroup
          label="申请原因"
          required
          value={reason}
          onChange={setReason}
          options={AFTER_SALE_REASONS.map((item) => ({
            value: item.value,
            label: item.label,
            description: item.description,
          }))}
        />

        <FormField
          label="问题描述"
          value={description}
          onChange={setDescription}
          multiline
          rows={5}
          maxLength={300}
          required
          placeholder="请描述商品问题、发现时间，以及你希望的处理方式"
          error={error || undefined}
          hint="最多 300 字"
        />

        <div className="space-y-2">
          <p className="text-body-strong text-foreground">图片凭证（选填）</p>
          <PhotoUploader
            value={evidence}
            onChange={setEvidence}
            max={3}
            note="JPG/PNG"
          />
          <p className="text-caption text-subtle-foreground">
            可上传商品瑕疵、包装破损或开箱照片，便于平台核实。
          </p>
        </div>
      </Card>
    </DetailPage>
  )
}
