import {
  AddressCard,
  Button,
  Card,
  ConfirmDialog,
  CountdownBar,
  DetailPage,
  EmptyState,
  InvoiceEntryCard,
  KeyValueRow,
  LogisticsSheet,
  MediaVisual,
  OrderStatusHeader,
  PaymentPasswordSheet,
  PriceText,
  SupportFab,
  Toast,
  WalletOperationDialog,
} from '@/components'
import { useEffect, useRef, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { maskPhone } from '@/mocks/addressBook'
import { addToCart } from '@/mocks/cart'
import { writeCheckoutResult } from '@/mocks/checkout'
import { findProduct } from '@/mocks/goldShop'
import { DEMO_LOGISTICS_GROUPS, formatShippingAddress, type LogisticsInfo } from '@/mocks/logistics'
import { feePerGram } from '@/mocks/pricing'
import {
  AUTO_CONFIRM_MS,
  SALES_FILTERS,
  SALES_PAY_LABEL,
  SALES_STATUS_LABEL,
  SALES_STATUS_TONE,
  findSalesOrder,
  salesCount,
  salesTimeNow,
  salesTotal,
  updateSalesOrder,
  type SalesOrder,
  type SalesStatus,
} from '@/mocks/salesOrders'
import {
  DEMO_AFTER_SALES,
  activeAfterSaleOf,
  canApplyAfterSale,
  AFTER_SALE_STATUS_LABEL,
} from '@/mocks/afterSales'
import { closePaymentOrders, createPaymentOrder, finishPaymentOrder } from '@/mocks/paymentOrders'
import { payWithWallet, useWalletBalance } from '@/mocks/wallet'
import { readMember } from '@/mocks/member'
import { getWalletOperationBlock, getWalletViewState } from '@/mocks/walletOpening'
import { paths, routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/** 评审切换「待收货」时补一条演示运单，避免物流卡缺失 */
const DEMO_EXPRESS_FALLBACK = { company: '顺丰速运', no: 'SF1234567890123' }

/** 取消原因文案：用户取消 / 超时未支付 / 支付异常关闭 */
const CANCEL_REASON_LABEL: Record<NonNullable<SalesOrder['cancelReason']>, string> = {
  user: '用户取消',
  timeout: '超时未支付',
  'payment-error': '支付异常关闭',
}

/** 底部操作标识：具体文案、样式与行为集中在视图内实现 */
type OrderAction =
  | 'cancel'
  | 'pay'
  | 'viewLogistics'
  | 'confirmReceipt'
  | 'rebuy'
  | 'applyAfterSale'
  | 'viewAfterSale'

/**
 * 各状态的页面结构配置：结构差异只看这张表，不再散落在 JSX 条件里。
 * 新增/调整某个状态时只改对应一行，不影响其它状态。
 */
interface StatusView {
  /** 底部操作按钮，按顺序展示 */
  actions: OrderAction[]
}

const STATUS_VIEWS: Record<SalesStatus, StatusView> = {
  'pending-payment': { actions: ['cancel', 'pay'] },
  'pending-shipment': { actions: [] },
  'pending-receipt': { actions: ['viewLogistics', 'confirmReceipt'] },
  completed: { actions: ['viewLogistics', 'rebuy'] },
  cancelled: { actions: ['rebuy'] },
}

/** 订单状态 → 订单列表对应的分类筛选；列表没有该筛选（如已取消）时回到全部 */
function ordersListPath(status: SalesStatus) {
  const filter = SALES_FILTERS.some((item) => item.value === status) ? status : 'all'
  return `${paths.orders}?type=sales&status=${filter}`
}

/** 商品信息卡：与状态无关，所有订单详情共用 */
function OrderGoodsCard({ order }: { order: SalesOrder }) {
  return (
    <Card padding="md" className="space-y-3">
      <p className="text-body-strong text-foreground">商品信息</p>
      {order.lines.map((line) => {
        const product = findProduct(line.productId)
        return (
          <div key={line.variantId} className="flex gap-3">
            {product ? (
              <MediaVisual
                src={product.image}
                alt={product.name}
                className="h-16 w-16 shrink-0 rounded-md bg-gold-50"
              />
            ) : (
              <div className="h-16 w-16 shrink-0 rounded-md bg-gold-50" />
            )}
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-body text-foreground">
                {product?.name ?? '商品已下架'}
              </p>
              <p className="mt-1 text-caption text-subtle-foreground">
                规格 {line.spec} · 共 {line.quantity} 件
              </p>
              <p className="mt-1 text-caption text-subtle-foreground">
                单价 ¥{line.price.toLocaleString()}
                {product ? `（含工费 ${feePerGram(product.grams)} 元/克）` : ''}
              </p>
            </div>
            <PriceText
              value={line.price * line.quantity}
              size="body"
              tone="price"
              className="shrink-0"
            />
          </div>
        )
      })}
    </Card>
  )
}

/** 买金订单详情：收货、商品、金额与支付信息均来自确认订单页 */
export function BuyOrderDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { orderId } = useParams()
  const [order, setOrder] = useState<SalesOrder | undefined>(() =>
    orderId ? findSalesOrder(orderId) : undefined,
  )
  /** 从确认订单页取消支付跳到详情时，返回键应落到订单列表，而不是结算流程 */
  const fromCheckout = Boolean((location.state as { fromCheckout?: boolean } | null)?.fromCheckout)

  // 订单详情之间切换时同步重新读取，避免沿用上一笔订单的状态
  useEffect(() => {
    setOrder(orderId ? findSalesOrder(orderId) : undefined)
  }, [orderId])

  // 桌面评审面板：可原地切换订单状态与「订单不存在」兜底
  const review = useReviewState('orders.detail')
  const reviewStatus = review.values.status
  const missing = review.values.data === 'missing'

  if (!order || missing) {
    return (
      <DetailPage title="订单详情">
        <EmptyState
          icon={ClipboardList}
          title="订单不存在"
          description="该订单可能已被删除，请返回订单列表查看。"
          action={<Button onClick={() => navigate(paths.orders)}>返回订单列表</Button>}
        />
      </DetailPage>
    )
  }

  // 历史评审值可能残留已移除的「售后中」，不在订单主状态内则忽略
  const override = reviewStatus !== 'auto' && reviewStatus in STATUS_VIEWS
  /** 评审「售后中」：切到带进行中售后的演示订单；演示售后单不受会话存储影响 */
  const afterSaleDemo =
    reviewStatus === 'after-sale'
      ? DEMO_AFTER_SALES.find((item) => item.status === 'processing')
      : undefined
  const base = (afterSaleDemo && findSalesOrder(afterSaleDemo.orderId)) || order
  const displayed: SalesOrder = override
    ? {
        ...base,
        status: reviewStatus as SalesStatus,
        express:
          base.express ?? (reviewStatus === 'pending-receipt' ? DEMO_EXPRESS_FALLBACK : undefined),
      }
    : base

  return (
    <BuyOrderDetailView
      order={displayed}
      onOrderChange={setOrder}
      persist={!override && !afterSaleDemo}
      forceAfterSale={Boolean(afterSaleDemo)}
      onBack={
        fromCheckout
          ? () => navigate(ordersListPath(displayed.status), { replace: true })
          : undefined
      }
    />
  )
}

/**
 * 订单详情主体：真实订单与「按状态的演示页」共用同一套内容与操作。
 * 结构差异由 STATUS_VIEWS 配置声明，状态特有的区块通过独立组件组合。
 * persist 为 true 时操作写回会话订单；演示状态页只改当前页面，保证每次进入都是同一状态。
 */
export function BuyOrderDetailView({
  order,
  onOrderChange,
  persist = false,
  onBack,
  forceAfterSale = false,
}: {
  order: SalesOrder
  onOrderChange: (order: SalesOrder) => void
  persist?: boolean
  /** 自定义返回行为：默认按浏览器历史回退 */
  onBack?: () => void
  /** 评审「售后中」：会话存储里的售后单可能已被处理，按演示单兜底展示 */
  forceAfterSale?: boolean
}) {
  const navigate = useNavigate()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [logisticsOpen, setLogisticsOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [walletGateOpen, setWalletGateOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  /** 钱包支付订单再次支付时，先校验可用余额 */
  const balance = useWalletBalance()
  const walletBlock = getWalletOperationBlock(getWalletViewState(readMember()))
  /** 本次支付尝试生成的支付单 */
  const paymentIdRef = useRef<string | null>(null)

  const total = salesTotal(order)
  /** 立即支付：钱包订单余额不足时拦截 */
  const startPay = () => {
    if (order.payMethod === 'wallet' && walletBlock) {
      setWalletGateOpen(true)
      return
    }
    if (order.payMethod === 'wallet' && balance.available < total) {
      setToast('钱包余额不足，请先充值后再支付')
      return
    }
    // 每次发起支付生成一张支付单，取消后重试会再生成新单
    const payment = createPaymentOrder(order.id, order.payMethod ?? 'wechat', total)
    paymentIdRef.current = payment?.id ?? null
    setPayOpen(true)
  }
  const count = salesCount(order)
  /** 已支付：有待支付以外的状态且存在支付时间；评审切到待支付时不展示支付信息 */
  const showPaid = Boolean(order.paidAt) && order.status !== 'pending-payment'
  /** 售后由售后单派生：进行中显示进度，可申请时提供入口 */
  const afterSale =
    activeAfterSaleOf(order.id) ??
    (forceAfterSale ? DEMO_AFTER_SALES.find((item) => item.orderId === order.id) : undefined)
  const canApplyAfterSaleNow = canApplyAfterSale(order)
  /** 待收货：按发货时间计算自动确认剩余天数 */
  const shippedAt = order.status === 'pending-receipt' ? order.shippedAt : undefined
  const autoConfirmDaysLeft = shippedAt
    ? Math.max(0, Math.ceil((shippedAt + AUTO_CONFIRM_MS - Date.now()) / (24 * 60 * 60 * 1000)))
    : null
  const actions: OrderAction[] = [...STATUS_VIEWS[order.status].actions]
  if (order.status === 'completed') {
    // 售后中：售后进度是唯一的主操作，不再提供「再次购买」
    if (afterSale) {
      const rebuyIndex = actions.indexOf('rebuy')
      if (rebuyIndex >= 0) actions.splice(rebuyIndex, 1)
      actions.splice(1, 0, 'viewAfterSale')
    } else if (canApplyAfterSaleNow) actions.splice(1, 0, 'applyAfterSale')
  }

  /** 物流弹层数据：与订单列表共用同一份演示轨迹，缺运单时用演示单号兜底 */
  const logisticsInfo: LogisticsInfo = {
    carrier: order.express?.company ?? DEMO_EXPRESS_FALLBACK.company,
    trackingNo: order.express?.no ?? DEMO_EXPRESS_FALLBACK.no,
    address: formatShippingAddress(order.address),
    groups: DEMO_LOGISTICS_GROUPS,
  }

  const applyStatus = (status: SalesStatus, patch: Partial<SalesOrder> = {}) => {
    if (!persist) {
      onOrderChange({ ...order, status, ...patch })
      return
    }
    const next = updateSalesOrder(order.id, { status, ...patch })
    if (next) onOrderChange(next)
  }

  const copyTracking = async (trackingNo: string) => {
    if (!trackingNo) return
    await navigator.clipboard?.writeText(trackingNo)
    setToast('已复制')
  }

  const rebuy = () => {
    order.lines.forEach((line) => addToCart(line.productId, line.variantId, line.quantity))
    navigate(paths.cart)
  }

  const pay = () => {
    if (order.payMethod === 'wallet' && walletBlock) {
      setPayOpen(false)
      setWalletGateOpen(true)
      return
    }
    // 钱包支付的订单与确认页口径一致：扣减余额并写入余额变动明细
    if (order.payMethod === 'wallet') payWithWallet(total, order.id)
    if (paymentIdRef.current) finishPaymentOrder(paymentIdRef.current, 'success')
    paymentIdRef.current = null
    applyStatus('pending-shipment', { paidAt: salesTimeNow(), payDeadline: undefined })
    writeCheckoutResult({ amount: total, count, createdAt: Date.now() })
    navigate(paths.checkoutSuccess, { replace: true })
  }

  /** 待支付超时：金价波动大，超过 1 分钟自动取消 */
  const expirePay = () => {
    if (order.status !== 'pending-payment') return
    if (paymentIdRef.current) finishPaymentOrder(paymentIdRef.current, 'closed')
    paymentIdRef.current = null
    closePaymentOrders(order.id)
    applyStatus('cancelled', {
      cancelReason: 'timeout',
      cancelledAt: salesTimeNow(),
      payDeadline: undefined,
    })
    setPayOpen(false)
    setToast('支付超时，订单已取消')
  }

  /** 操作标识 → 按钮文案、样式与行为；状态配置只引用标识 */
  const actionMap: Record<
    OrderAction,
    { label: string; variant?: 'secondary'; onClick: () => void }
  > = {
    cancel: { label: '取消订单', variant: 'secondary', onClick: () => setCancelOpen(true) },
    pay: { label: '立即支付', onClick: startPay },
    viewLogistics: {
      label: '查看物流',
      variant: 'secondary',
      onClick: () => setLogisticsOpen(true),
    },
    confirmReceipt: {
      label: '确认收货',
      onClick: () => setReceiptOpen(true),
    },
    rebuy: { label: '再次购买', onClick: rebuy },
    applyAfterSale: {
      label: '申请售后',
      variant: 'secondary',
      onClick: () => navigate(`${routePath('orders.buy.afterSaleApply')}?orderId=${order.id}`),
    },
    viewAfterSale: {
      label: '售后进度',
      onClick: () => {
        if (afterSale) navigate(`${routePath('orders.buy.afterSaleDetail')}?id=${afterSale.id}`)
      },
    },
  }

  const footer =
    actions.length > 0 ? (
      <div className={actions.length > 1 ? 'grid grid-cols-2 gap-2' : undefined}>
        {actions.map((action) => {
          const { label, variant, onClick } = actionMap[action]
          return (
            <Button key={action} block variant={variant} onClick={onClick}>
              {label}
            </Button>
          )
        })}
      </div>
    ) : undefined

  return (
    <DetailPage title="订单详情" footer={footer} onBack={onBack}>
      <OrderStatusHeader
        status={
          afterSale && order.status === 'completed' ? '售后中' : SALES_STATUS_LABEL[order.status]
        }
        note={`共 ${count} 件商品 · 合计 ¥${total.toLocaleString()}`}
        tone={
          afterSale && order.status === 'completed' ? 'violet' : SALES_STATUS_TONE[order.status]
        }
      />

      {order.status === 'pending-payment' && order.payDeadline ? (
        <CountdownBar
          deadline={order.payDeadline}
          tone="danger"
          format="seconds"
          onEnd={expirePay}
          text={(remaining) => (
            <>
              {'请在'}
              <span className="tabular">{remaining}</span>
              {'内完成支付，超时自动取消订单'}
            </>
          )}
        />
      ) : null}

      {order.address ? (
        <AddressCard
          name={order.address.name}
          phone={maskPhone(order.address.phone)}
          region={order.address.region}
          detail={`${order.address.place} ${order.address.doorNo}`.trim()}
        />
      ) : null}

      <OrderGoodsCard order={order} />

      <Card padding="md">
        <KeyValueRow label="配送方式" value="顺丰速运" />
        <KeyValueRow label="备注" value={order.note || '无'} />
      </Card>

      <Card padding="md">
        <KeyValueRow label="商品总价" value={<PriceText value={total} size="body" tone="ink" />} />
        <KeyValueRow label="运费" value={<PriceText value={0} size="body" tone="ink" />} />
        <div className="mt-1 flex items-center justify-between border-t border-border-subtle pt-3">
          <span className="text-body text-foreground">应付金额</span>
          <PriceText value={total} size="section" tone="price" />
        </div>
      </Card>

      <Card padding="md">
        <KeyValueRow label="订单号" value={<span className="tabular">{order.id}</span>} />
        <KeyValueRow label="下单时间" value={order.createdAt} />
        {showPaid ? (
          <KeyValueRow
            label="支付金额"
            value={<PriceText value={total} size="body" tone="ink" />}
          />
        ) : null}
        <KeyValueRow
          label="支付方式"
          value={showPaid && order.payMethod ? SALES_PAY_LABEL[order.payMethod] : '未选择'}
        />
        {showPaid ? <KeyValueRow label="支付时间" value={order.paidAt} /> : null}
        {order.status === 'cancelled' ? (
          <KeyValueRow label="取消原因" value={CANCEL_REASON_LABEL[order.cancelReason ?? 'user']} />
        ) : null}
        {order.status === 'pending-receipt' ? (
          <KeyValueRow
            label="收货说明"
            value={
              autoConfirmDaysLeft === null
                ? '签收后满 3 天自动确认收货'
                : autoConfirmDaysLeft > 0
                  ? `还剩 ${autoConfirmDaysLeft} 天自动确认收货`
                  : '今日将自动确认收货'
            }
          />
        ) : null}
        {afterSale ? (
          <KeyValueRow label="售后状态" value={AFTER_SALE_STATUS_LABEL[afterSale.status]} />
        ) : null}
      </Card>

      <InvoiceEntryCard
        orderId={order.id}
        orderType="sales"
        orderStatus={order.status}
        afterSale={Boolean(afterSale)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="取消订单"
        description="待支付订单取消后立即关闭，不会扣款；需要时可在订单中再次购买。"
        cancelText="再想想"
        confirmText="确认取消"
        tone="danger"
        onConfirm={() => {
          applyStatus('cancelled', {
            cancelReason: 'user',
            cancelledAt: salesTimeNow(),
            payDeadline: undefined,
          })
          closePaymentOrders(order.id)
          setCancelOpen(false)
          setToast('已取消')
        }}
        onClose={() => setCancelOpen(false)}
      />

      <ConfirmDialog
        open={receiptOpen}
        title="确认收货"
        description="请确认已收到商品并检查无误。确认收货后订单将完成，该操作不可撤销。"
        cancelText="再想想"
        confirmText="确认收货"
        onConfirm={() => {
          applyStatus('completed', { completedAt: salesTimeNow() })
          setReceiptOpen(false)
          setToast('已收货')
        }}
        onClose={() => setReceiptOpen(false)}
      />

      <PaymentPasswordSheet
        open={payOpen}
        onClose={() => {
          closePaymentOrders(order.id)
          paymentIdRef.current = null
          setPayOpen(false)
        }}
        onPaid={() => {
          setPayOpen(false)
          pay()
        }}
        deadline={order.payDeadline}
        onExpired={expirePay}
      />

      <LogisticsSheet
        open={logisticsOpen}
        info={logisticsInfo}
        onCopy={copyTracking}
        onClose={() => setLogisticsOpen(false)}
      />

      <SupportFab />

      <WalletOperationDialog
        open={walletGateOpen}
        block={walletBlock}
        onClose={() => setWalletGateOpen(false)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </DetailPage>
  )
}
