import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  Button,
  Card,
  ConfirmDialog,
  DetailPage,
  EmptyState,
  KeyValueRow,
  MediaVisual,
  OrderStatusHeader,
  PriceText,
  StatusSteps,
  TextLink,
  Toast,
} from '@/components'
import {
  AFTER_SALE_METHOD_LABEL,
  AFTER_SALE_REASON_LABEL,
  AFTER_SALE_STATUS_LABEL,
  AFTER_SALE_STATUS_TONE,
  DEMO_AFTER_SALES,
  cancelAfterSale,
  findAfterSale,
  type AfterSaleStatus,
} from '@/mocks/afterSales'
import { DEMO_SALES_ORDERS, findSalesOrder } from '@/mocks/salesOrders'
import { useReviewState } from '@/lib/useReviewState'
import { orderDetailPath, paths } from '@/routes/paths'

const STEPS = [
  { key: 'submitted', label: '提交申请' },
  { key: 'review', label: '平台审核' },
  { key: 'processing', label: '处理中' },
  { key: 'done', label: '已完成' },
]

const STATUS_STEP_INDEX: Record<AfterSaleStatus, number> = {
  'pending-review': 1,
  processing: 2,
  completed: 3,
  cancelled: -1,
}

/**
 * 售后进度：状态由售后单驱动；桌面评审可临时切换状态查看各阶段。
 * 退货寄回与检测属于「处理中」，用户端用步骤条与说明表达，不单列状态。
 */
export function BuyAfterSaleDetailPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const id = params.get('id') ?? ''
  const review = useReviewState('orders.buy.afterSaleDetail')

  const [afterSale, setAfterSale] = useState(() =>
    findAfterSale(id) ?? DEMO_AFTER_SALES.find((item) => item.id === id),
  )
  const [cancelOpen, setCancelOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    setAfterSale(findAfterSale(id) ?? DEMO_AFTER_SALES.find((item) => item.id === id))
  }, [id])

  if (!afterSale) {
    return (
      <DetailPage title="售后进度">
        <EmptyState
          title="售后单不存在"
          description="请从订单详情进入售后进度查看。"
          action={<Button onClick={() => navigate(paths.orders)}>返回订单列表</Button>}
        />
      </DetailPage>
    )
  }

  const reviewStatus = review.values.status
  const status: AfterSaleStatus =
    reviewStatus && reviewStatus !== 'auto' ? (reviewStatus as AfterSaleStatus) : afterSale.status
  const order =
    findSalesOrder(afterSale.orderId) ??
    DEMO_SALES_ORDERS.find((item) => item.id === afterSale.orderId)

  const statusNote =
    status === 'pending-review'
      ? '平台将在 1~3 个工作日内完成审核'
      : status === 'processing'
        ? '平台正在核实问题，如需寄回会另行通知'
        : status === 'completed'
          ? '售后已处理完成'
          : '申请已撤销'

  const cancel = () => {
    const next = cancelAfterSale(afterSale.id)
    if (next) {
      setAfterSale(next)
      setToast('已撤销')
    }
    setCancelOpen(false)
  }

  return (
    <DetailPage
      title="售后进度"
      footer={
        <Button
          block
          variant={status === 'pending-review' ? 'secondary' : 'primary'}
          onClick={() => {
            if (status === 'pending-review') setCancelOpen(true)
            else if (afterSale.orderId) navigate(orderDetailPath(afterSale.orderId))
          }}
        >
          {status === 'pending-review' ? '撤销申请' : '查看订单'}
        </Button>
      }
    >
      <OrderStatusHeader
        status={AFTER_SALE_STATUS_LABEL[status]}
        note={statusNote}
        tone={AFTER_SALE_STATUS_TONE[status]}
      />

      {status !== 'cancelled' ? (
        <Card padding="md">
          <StatusSteps steps={STEPS} currentIndex={STATUS_STEP_INDEX[status]} />
        </Card>
      ) : null}

      <Card padding="md">
        <KeyValueRow label="售后单号" value={<span className="tabular">{afterSale.id}</span>} />
        <KeyValueRow
          label="关联订单"
          value={
            <TextLink onClick={() => navigate(orderDetailPath(afterSale.orderId))}>
              {afterSale.orderId}
            </TextLink>
          }
        />
        <KeyValueRow label="申请时间" value={afterSale.createdAt} />
        <KeyValueRow label="更新时间" value={afterSale.updatedAt} />
        {order ? (
          <KeyValueRow
            label="订单金额"
            value={<PriceText value={order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0)} size="body" tone="ink" />}
          />
        ) : null}
      </Card>

      <Card padding="md" className="space-y-3">
        <p className="text-body-strong text-foreground">申请信息</p>
        <KeyValueRow
          label="申请原因"
          value={AFTER_SALE_REASON_LABEL[afterSale.reason] ?? afterSale.reason}
        />
        <div className="space-y-1">
          <p className="text-caption text-muted-foreground">问题描述</p>
          <p className="whitespace-pre-line text-body text-foreground">{afterSale.description}</p>
        </div>
        {afterSale.evidence.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {afterSale.evidence.map((src, index) => (
              <MediaVisual
                key={`${afterSale.id}-evidence-${index}`}
                src={src}
                alt={`凭证 ${index + 1}`}
                className="aspect-square rounded-md bg-surface-2"
              />
            ))}
          </div>
        ) : (
          <p className="text-caption text-subtle-foreground">未上传图片凭证</p>
        )}
      </Card>

      {status === 'completed' ? (
        <Card padding="md" className="space-y-3">
          <p className="text-body-strong text-foreground">处理结果</p>
          <KeyValueRow
            label="处理方式"
            value={
              afterSale.method
                ? AFTER_SALE_METHOD_LABEL[afterSale.method]
                : '平台已处理'
            }
          />
          {typeof afterSale.refundable === 'number' ? (
            <KeyValueRow
              label="应退金额"
              value={<PriceText value={afterSale.refundable} size="body" tone="ink" />}
            />
          ) : null}
          {typeof afterSale.deduction === 'number' ? (
            <KeyValueRow
              label="违约扣减"
              value={<PriceText value={afterSale.deduction} size="body" tone="ink" />}
            />
          ) : null}
          {typeof afterSale.refunded === 'number' ? (
            <KeyValueRow
              label="实退金额"
              value={<PriceText value={afterSale.refunded} size="body" tone="ink" />}
            />
          ) : null}
          {afterSale.returnTracking ? (
            <KeyValueRow label="退货物流" value={afterSale.returnTracking} />
          ) : null}
          {afterSale.inspection ? (
            <KeyValueRow label="检测结论" value={afterSale.inspection} />
          ) : null}
          <p className="text-caption text-subtle-foreground">
            退款按原支付渠道退回；到账时间以支付渠道为准。
          </p>
        </Card>
      ) : null}

      {status === 'processing' ? (
        <Card padding="md" className="space-y-2">
          <p className="text-body-strong text-foreground">处理说明</p>
          <p className="text-caption leading-relaxed text-muted-foreground">
            平台正在核实问题。若需寄回检测，会通过消息中心告知寄回地址；
            寄回后可在本页查看进度。请保持手机畅通，便于运营联系。
          </p>
        </Card>
      ) : null}

      <p className="px-1 text-center text-caption text-subtle-foreground">
        处理进度会同步到消息中心
      </p>

      <ConfirmDialog
        open={cancelOpen}
        title="撤销售后申请"
        description="撤销后如仍需处理，可在订单完成后 15 天内重新申请。"
        cancelText="再想想"
        confirmText="确认撤销"
        tone="danger"
        onConfirm={cancel}
        onClose={() => setCancelOpen(false)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </DetailPage>
  )
}
