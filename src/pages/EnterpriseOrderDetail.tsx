import {
  Button,
  Card,
  ConfirmDialog,
  DetailPage,
  EmptyState,
  KeyValueRow,
  MediaVisual,
  OrderStatusHeader,
  InvoiceEntryCard,
  PriceText,
  Toast,
} from '@/components'
import { useEffect, useState } from 'react'
import { ClipboardList, Clock, MapPin } from 'lucide-react'
import * as QRCode from 'qrcode'
import { useNavigate, useParams } from 'react-router-dom'

import { images } from '@/assets/images'

import { maskPhone } from '@/mocks/addressBook'
import { ENTERPRISE_PICKUP_POINT, formatPickupAppointment } from '@/mocks/enterprisePickup'
import {
  cancelEnterpriseOrder,
  ENTERPRISE_CANCEL_REASON_LABEL,
  ENTERPRISE_STATUS_LABEL,
  ENTERPRISE_STATUS_TONE,
  PICKUP_VERIFIER,
  findEnterpriseOrder,
  type EnterpriseOrder,
  type EnterpriseOrderStatus,
} from '@/mocks/enterpriseOrders'
import { routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/** 评审演示：切换到「已提货」时补一条核销记录 */
const DEMO_PICKED_AT = '2026-11-27 10:20'

/**
 * 企业订单详情：服务点自提 + 钱包已付款。
 * 只保留提货码、自提点、商品、金额与订单信息，没有物流、收货地址与在线支付。
 */
export function EnterpriseOrderDetailPage() {
  const navigate = useNavigate()
  const { orderId } = useParams()
  const [storedOrder, setStoredOrder] = useState<EnterpriseOrder | undefined>(() =>
    orderId ? findEnterpriseOrder(orderId) : undefined,
  )
  const [toast, setToast] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const review = useReviewState('orders.enterprise.detail')
  const reviewStatus = review.values.status ?? 'auto'
  const missing = review.values.data === 'missing'

  // 订单详情之间切换时重新读取，避免沿用上一笔订单
  useEffect(() => {
    setStoredOrder(orderId ? findEnterpriseOrder(orderId) : undefined)
  }, [orderId])

  const displayed: EnterpriseOrder | undefined =
    storedOrder && reviewStatus !== 'auto'
      ? {
          ...storedOrder,
          status: reviewStatus as EnterpriseOrderStatus,
          pickedUpBy:
            reviewStatus === 'picked-up'
              ? (storedOrder.pickedUpBy ?? PICKUP_VERIFIER.name)
              : undefined,
          pickedUpAt:
            reviewStatus === 'picked-up' ? (storedOrder.pickedUpAt ?? DEMO_PICKED_AT) : undefined,
        }
      : storedOrder

  if (!displayed || missing) {
    return (
      <DetailPage title="订单详情">
        <EmptyState
          icon={ClipboardList}
          title="订单不存在"
          description="该订单可能已被删除，请返回企业订单列表查看。"
          action={<Button onClick={() => navigate(routePath('orders.enterprise'))}>返回企业订单</Button>}
        />
      </DetailPage>
    )
  }

  /** 评审覆盖后的最终订单：下方渲染统一读它 */
  const order = displayed

  const continuePay = () =>
    navigate(`${routePath('buy.enterprise.checkout')}?grams=${order.grams}`)
  const rebuy = () => navigate(routePath('buy.enterprise'))

  /** 详情页取消待支付订单：流转到「已取消」（原因=用户取消）后刷新本页 */
  const cancelOrder = () => {
    cancelEnterpriseOrder(order.id, 'user')
    setStoredOrder(findEnterpriseOrder(order.id))
    setCancelOpen(false)
    setToast('已取消')
  }

  const footer =
    order.status === 'pending-payment' ? (
      <div className="grid grid-cols-2 gap-2">
        <Button block variant="secondary" onClick={() => setCancelOpen(true)}>
          取消订单
        </Button>
        <Button block onClick={continuePay}>
          继续支付
        </Button>
      </div>
    ) : order.status === 'picked-up' || order.status === 'cancelled' ? (
      <Button block onClick={rebuy}>
        再次购买
      </Button>
    ) : (
      <Button block variant="secondary" onClick={() => setToast('客服将在 9:00–21:00 回复')}>
        联系客服
      </Button>
    )

  return (
    <DetailPage title="订单详情" footer={footer}>
      <OrderStatusHeader
        status={ENTERPRISE_STATUS_LABEL[order.status]}
        note={`共 1 件商品 · 合计 ¥${order.total.toLocaleString()}`}
        tone={ENTERPRISE_STATUS_TONE[order.status]}
      />

      {order.status === 'picked-up' ? (
        <Card padding="md" className="space-y-1">
          <p className="text-body-strong text-foreground">提货已完成</p>
          <p className="text-caption text-subtle-foreground">
            核销人 {order.pickedUpBy ?? PICKUP_VERIFIER.name} · 核销时间 {order.pickedUpAt}
          </p>
        </Card>
      ) : order.status === 'pending-pickup' ? (
        <PickupQrCode orderId={order.id} seed={order.pickupCode ?? ''} />
      ) : order.status === 'cancelled' ? (
        <Card padding="md" className="space-y-1">
          <p className="text-body-strong text-foreground">订单已取消</p>
          <p className="text-caption text-subtle-foreground">
            {ENTERPRISE_CANCEL_REASON_LABEL[order.cancelReason ?? 'user']}
            {order.cancelledAt ? ` · 取消时间 ${order.cancelledAt}` : ''}
          </p>
        </Card>
      ) : (
        <Card padding="md" className="space-y-1">
          <p className="text-body-strong text-foreground">待支付</p>
          <p className="text-caption text-subtle-foreground">
            已锁价 ¥{order.lockedPrice.toFixed(2)}/克，请在锁价窗口内完成钱包支付
          </p>
        </Card>
      )}

      <Card padding="md" className="space-y-3">
        <p className="text-body-strong text-foreground">自提信息</p>
        <div className="flex items-start gap-2.5 rounded-md bg-surface-2 p-3">
          <MapPin size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-body-strong text-foreground">{ENTERPRISE_PICKUP_POINT.name}</p>
            <p className="mt-1 text-caption text-subtle-foreground">
              {ENTERPRISE_PICKUP_POINT.address}
            </p>
            <p className="mt-1 flex items-center gap-1 text-micro text-subtle-foreground">
              <Clock size={12} aria-hidden="true" />
              {ENTERPRISE_PICKUP_POINT.hours}
            </p>
            <p className="mt-1 text-micro text-subtle-foreground">
              服务点电话 {ENTERPRISE_PICKUP_POINT.phone}
            </p>
          </div>
        </div>
        <div className="border-t border-border-subtle pt-1">
          {order.appointmentDate && order.appointmentSlot ? (
            <KeyValueRow
              label="预约自提时间"
              value={formatPickupAppointment({
                date: order.appointmentDate,
                slot: order.appointmentSlot,
              })}
            />
          ) : null}
          {order.companyName ? <KeyValueRow label="提货单位" value={order.companyName} /> : null}
          <KeyValueRow label="提货人" value={order.contactName} />
          <KeyValueRow label="联系电话" value={maskPhone(order.contactPhone)} />
        </div>
        <p className="text-micro leading-relaxed text-subtle-foreground">
          提货时请出示动态提货码及本人身份证件，由门店扫码核销后完成提货，并当面核对金条克重、钢印与证书信息。
        </p>
      </Card>

      <Card padding="md" className="space-y-3">
        <p className="text-body-strong text-foreground">商品信息</p>
        <div className="flex gap-3">
          <MediaVisual
            src={images.productBar10g}
            alt="足金投资金条"
            className="h-20 w-20 shrink-0 rounded-md bg-gold-50"
          />
          <div className="min-w-0 flex-1">
            <p className="text-body-strong text-foreground">足金投资金条</p>
            <p className="mt-1 text-caption text-subtle-foreground">
              规格 {order.grams}克 AU9999 · 共 1 件
            </p>
          </div>
          <PriceText
            value={order.total}
            size="body"
            tone="price"
            className="shrink-0"
          />
        </div>
      </Card>

      <Card padding="md">
        <KeyValueRow
          label="商品总价"
          value={<PriceText value={order.total} size="body" tone="ink" />}
        />
        <div className="mt-1 flex items-center justify-between border-t border-border-subtle pt-3">
          <span className="text-body text-foreground">实付金额</span>
          <PriceText value={order.total} size="section" tone="price" />
        </div>
      </Card>

      <Card padding="md">
        <KeyValueRow label="订单号" value={<span className="tabular">{order.id}</span>} />
        <KeyValueRow label="下单时间" value={order.createdAt} />
        <KeyValueRow label="支付方式" value="钱包支付" />
        {order.paidAt ? <KeyValueRow label="支付时间" value={order.paidAt} /> : null}
        {order.status === 'cancelled' ? (
          <>
            <KeyValueRow
              label="取消原因"
              value={ENTERPRISE_CANCEL_REASON_LABEL[order.cancelReason ?? 'user']}
            />
            {order.cancelledAt ? (
              <KeyValueRow label="取消时间" value={order.cancelledAt} />
            ) : null}
          </>
        ) : null}
        {order.pickedUpBy ? <KeyValueRow label="核销人" value={order.pickedUpBy} /> : null}
        {order.pickedUpAt ? <KeyValueRow label="核销时间" value={order.pickedUpAt} /> : null}
      </Card>

      <InvoiceEntryCard orderId={order.id} orderType="enterprise" orderStatus={order.status} />

      <ConfirmDialog
        open={cancelOpen}
        title="取消订单"
        description="待支付订单取消后立即关闭，不会扣款；需要时可在订单中再次购买。"
        cancelText="再想想"
        confirmText="确认取消"
        tone="danger"
        onConfirm={cancelOrder}
        onClose={() => setCancelOpen(false)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </DetailPage>
  )
}

/** 提货二维码刷新周期：5 秒一换，截图后很快失效 */
const QR_ROTATE_MS = 5000
const QR_ROTATE_SECONDS = QR_ROTATE_MS / 1000

/**
 * 动态提货二维码：内容带订单号、提货种子与时间戳，
 * 每 5 秒重新生成一次，避免静态截图被他人重复使用。
 */
function PickupQrCode({ orderId, seed }: { orderId: string; seed: string }) {
  const [generation, setGeneration] = useState(0)
  const [seconds, setSeconds] = useState(QR_ROTATE_SECONDS)
  const [qr, setQr] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setGeneration((value) => value + 1), QR_ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    const token = `${orderId}|${seed}|${Date.now()}`
    setSeconds(QR_ROTATE_SECONDS)

    void QRCode.toDataURL(token, {
      margin: 1,
      width: 320,
      errorCorrectionLevel: 'M',
    }).then((url) => {
      if (active) setQr(url)
    })

    const ticker = window.setInterval(() => {
      setSeconds((value) => Math.max(value - 1, 0))
    }, 1000)

    return () => {
      active = false
      window.clearInterval(ticker)
    }
  }, [generation, orderId, seed])

  return (
    <Card padding="md" className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-body-strong text-foreground">提货二维码</p>
        <span className="shrink-0 text-caption tabular text-subtle-foreground">
          {seconds} 秒后自动刷新
        </span>
      </div>

      <div className="flex flex-col items-center rounded-md bg-surface-2 px-4 py-5">
        <div className="flex h-44 w-44 items-center justify-center rounded-sm bg-card p-2">
          {qr ? (
            <MediaVisual src={qr} alt="动态提货二维码" className="h-40 w-40" />
          ) : (
            <span className="text-caption text-subtle-foreground">二维码生成中…</span>
          )}
        </div>
        <p className="mt-3 text-caption text-subtle-foreground">到店请向服务人员出示二维码</p>
      </div>

      <p className="text-micro leading-relaxed text-subtle-foreground">
        二维码每 5 秒自动更新，截图或转发后将失效，请由本人到店出示。
      </p>
    </Card>
  )
}
