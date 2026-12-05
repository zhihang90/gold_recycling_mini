import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  CountdownBar,
  EmptyState,
  ListPage,
  LogisticsSheet,
  MediaVisual,
  PaymentPasswordSheet,
  PriceText,
  SegmentedTabs,
  Toast,
  WalletOperationDialog,
} from '@/components'
import { useEffect, useRef, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { addToCart } from '@/mocks/cart'
import { writeCheckoutResult } from '@/mocks/checkout'
import { findProduct } from '@/mocks/goldShop'
import { DEMO_LOGISTICS_GROUPS, formatShippingAddress, type LogisticsInfo } from '@/mocks/logistics'
import {
  SALES_FILTERS,
  SALES_STATUS_LABEL,
  SALES_STATUS_TONE,
  readSalesOrders,
  salesCount,
  salesTimeNow,
  salesTotal,
  writeSalesOrders,
  type SalesFilter,
  type SalesOrder,
  type SalesStatus,
} from '@/mocks/salesOrders'
import {
  closePaymentOrders,
  createPaymentOrder,
  finishPaymentOrder,
} from '@/mocks/paymentOrders'
import { payWithWallet, useWalletBalance } from '@/mocks/wallet'
import { readMember } from '@/mocks/member'
import { getWalletOperationBlock, getWalletViewState } from '@/mocks/walletOpening'
import { cn } from '@/lib/utils'
import { useReviewState } from '@/lib/useReviewState'
import {
  ORDER_STATUS_BADGE_TONE,
  ORDER_STATUS_ICON,
  ORDER_STATUS_TONE_CLASS,
} from '@/lib/statusTone'
import { paths, orderDetailPath, routePath } from '@/routes/paths'
import {
  activeAfterSaleOf,
  canApplyAfterSale,
} from '@/mocks/afterSales'

/** 评审面板可选筛选值 */
const REVIEW_SALES_FILTERS: readonly SalesFilter[] = [
  'pending-payment',
  'pending-shipment',
  'pending-receipt',
  'completed',
  'after-sale',
]
/** 订单：买金订单列表与售后进度。 */
export function OrdersPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const review = useReviewState('orders')
  const reviewScope = review.values.scope ?? 'auto'
  const [, scopeFilter = 'auto'] = reviewScope.split(':')
  const reviewEmpty = review.values.data === 'empty'

  const [salesFilter, setSalesFilter] = useState<SalesFilter>(() => {
    if (REVIEW_SALES_FILTERS.includes(scopeFilter as SalesFilter)) {
      return scopeFilter as SalesFilter
    }
    return (params.get('status') as SalesFilter | null) ?? 'all'
  })
  const [salesOrders, setSalesOrders] = useState(readSalesOrders)
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [receiptId, setReceiptId] = useState<string | null>(null)
  const [payId, setPayId] = useState<string | null>(null)
  const [walletGateOpen, setWalletGateOpen] = useState(false)
  const [logistics, setLogistics] = useState<LogisticsInfo | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  /** 钱包支付订单再次支付时，先校验可用余额 */
  const balance = useWalletBalance()
  const walletBlock = getWalletOperationBlock(getWalletViewState(readMember()))
  /** 本次支付尝试生成的支付单 */
  const paymentIdRef = useRef<string | null>(null)

  const statusParam = params.get('status')

  // 评审面板切换筛选后同步页面状态（URL 变化不会重建组件）
  useEffect(() => {
    if (REVIEW_SALES_FILTERS.includes(scopeFilter as SalesFilter)) {
      setSalesFilter(scopeFilter as SalesFilter)
    }
  }, [scopeFilter])

  // 个人中心的订单入口带参数直达：参数变化时同步状态筛选
  useEffect(() => {
    setSalesFilter((statusParam as SalesStatus | null) ?? 'all')
  }, [statusParam])

  const moveOrder = (id: string, status: SalesStatus, patch?: Partial<SalesOrder>) => {
    setSalesOrders((prev) => {
      const next = prev.map((order) =>
        order.id === id ? { ...order, ...patch, status } : order,
      )
      writeSalesOrders(next)
      return next
    })
  }

  const salesRows = reviewEmpty
    ? []
    : salesFilter === 'all'
      ? salesOrders
      : salesFilter === 'after-sale'
        ? salesOrders.filter((order) => Boolean(activeAfterSaleOf(order.id)))
        : salesOrders.filter((order) => order.status === salesFilter)

  const filters = SALES_FILTERS
  const activeFilter = salesFilter

  const rebuy = (order: SalesOrder) => {
    order.lines.forEach((line) => addToCart(line.productId, line.variantId, line.quantity))
    navigate(paths.cart)
  }

  const payOrder = salesOrders.find((order) => order.id === payId)

  /** 立即支付：钱包订单余额不足时拦截，避免支付后扣款失败 */
  const startPay = (order: SalesOrder) => {
    if (order.payMethod === 'wallet' && walletBlock) {
      setWalletGateOpen(true)
      return
    }
    if (order.payMethod === 'wallet' && balance.available < salesTotal(order)) {
      setToast('钱包余额不足，请先充值后再支付')
      return
    }
    // 每次发起支付生成一张支付单，取消后重试会再生成新单
    const payment = createPaymentOrder(order.id, order.payMethod ?? 'wechat', salesTotal(order))
    paymentIdRef.current = payment?.id ?? null
    setPayId(order.id)
  }

  /** 支付成功：更新订单状态并进入统一的支付成功页 */
  const finishPay = (order: SalesOrder) => {
    if (order.payMethod === 'wallet' && walletBlock) {
      setPayId(null)
      setWalletGateOpen(true)
      return
    }
    // 钱包支付的订单与确认页口径一致：扣减余额并写入余额变动明细
    if (order.payMethod === 'wallet') payWithWallet(salesTotal(order), order.id)
    if (paymentIdRef.current) finishPaymentOrder(paymentIdRef.current, 'success')
    paymentIdRef.current = null
    moveOrder(order.id, 'pending-shipment', {
      paidAt: salesTimeNow(),
      payDeadline: undefined,
    })
    writeCheckoutResult({
      amount: salesTotal(order),
      count: salesCount(order),
      createdAt: Date.now(),
    })
    setPayId(null)
    navigate(paths.checkoutSuccess)
  }

  /** 待支付超时：金价波动大，超过 1 分钟自动取消 */
  const expirePay = (id: string) => {
    const target = salesOrders.find((order) => order.id === id)
    if (!target || target.status !== 'pending-payment') return
    if (paymentIdRef.current) finishPaymentOrder(paymentIdRef.current, 'closed')
    paymentIdRef.current = null
    closePaymentOrders(id)
    moveOrder(id, 'cancelled', {
      cancelReason: 'timeout',
      cancelledAt: salesTimeNow(),
      payDeadline: undefined,
    })
    setPayId((current) => (current === id ? null : current))
    setToast('支付超时，订单已取消')
  }

  /** 物流弹层：复制运单号 */
  const copyTracking = async (trackingNo: string) => {
    await navigator.clipboard?.writeText(trackingNo)
    setToast('已复制')
  }

  return (
    <ListPage
      title="我的订单"
      showBack
      onBack={() => navigate(paths.me)}
      contentClassName="space-y-3"
    >
      {/* 状态下划线页签吸顶：滚长列表时始终可切换筛选 */}
      <div className="sticky top-0 z-20 -mx-4 -mt-3 bg-background/95 px-4 backdrop-blur">
        <SegmentedTabs
          items={filters.map((item) => ({ value: item.value, label: item.label }))}
          value={activeFilter}
          onChange={(value) => {
            setSalesFilter(value as 'all' | SalesStatus)
          }}
          variant="underline"
        />
      </div>

      {
        salesRows.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="暂无相关订单"
            action={
              <Button size="sm" variant="secondary" onClick={() => navigate(paths.buy)}>
                去看看商品
              </Button>
            }
          />
        ) : (
          salesRows.map((order) => (
            <Card
              key={order.id}
              padding="sm"
              role="link"
              tabIndex={0}
              aria-label={`查看订单 ${order.id} 详情`}
              onClick={() => navigate(orderDetailPath(order.id))}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  navigate(orderDetailPath(order.id))
                }
              }}
              className="cursor-pointer space-y-3 transition active:bg-surface-2"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-caption text-subtle-foreground">
                  {order.createdAt}
                </span>
                <span className="flex items-center gap-1.5">
                  {activeAfterSaleOf(order.id) ? (
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-micro',
                        ORDER_STATUS_BADGE_TONE.violet,
                      )}
                    >
                      售后中
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      'text-caption-strong',
                      ORDER_STATUS_TONE_CLASS[SALES_STATUS_TONE[order.status]],
                    )}
                  >
                    {SALES_STATUS_LABEL[order.status]}
                  </span>
                </span>
              </div>

              {order.lines.map((line) => {
                const product = findProduct(line.productId)
                return (
                  <div key={line.variantId} className="flex gap-3">
                    {product ? (
                      <MediaVisual
                        src={product.image}
                        alt={product.name}
                        className="h-11 w-11 shrink-0 rounded-md bg-gold-50"
                      />
                    ) : (
                      <div className="h-11 w-11 shrink-0 rounded-md bg-gold-50" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-body text-foreground">
                        {product?.name ?? '商品已下架'}
                      </p>
                      <p className="mt-1 text-caption text-subtle-foreground">
                        规格 {line.spec} · 共 {line.quantity} 件
                      </p>
                    </div>
                    <PriceText value={line.price} size="body" tone="gold" />
                  </div>
                )
              })}

              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-caption text-subtle-foreground">{order.id}</p>
                <span className="shrink-0 text-caption text-subtle-foreground">
                  合计：<PriceText value={salesTotal(order)} size="body" />
                </span>
              </div>

              <div
                className={cn(
                  'flex flex-wrap items-center gap-2 border-t border-border-subtle pt-2.5',
                  order.status === 'pending-payment' && order.payDeadline ? '' : 'justify-end',
                )}
                onClick={(event) => event.stopPropagation()}
              >
                {order.status === 'pending-payment' && order.payDeadline ? (
                  <CountdownBar
                    plain
                    deadline={order.payDeadline}
                    tone="danger"
                    format="seconds"
                    onEnd={() => expirePay(order.id)}
                    className="mr-auto min-w-0"
                    text={(remaining) => (
                      <>
                        {'请在'}
                        <span className="tabular">{remaining}</span>
                        {'内完成支付'}
                      </>
                    )}
                  />
                ) : null}

                {order.status === 'pending-payment' ? (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => setCancelId(order.id)}>
                      取消订单
                    </Button>
                    <Button size="sm" onClick={() => startPay(order)}>
                      立即支付
                    </Button>
                  </>
                ) : null}

                {order.status === 'pending-shipment' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setToast('客服将在 9:00–21:00 回复')}
                  >
                    联系客服
                  </Button>
                ) : null}

                {order.status === 'pending-receipt' ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setLogistics({
                          carrier: order.express?.company ?? '顺丰速运',
                          trackingNo: order.express?.no ?? 'SF1234567890123',
                          address: formatShippingAddress(order.address),
                          groups: DEMO_LOGISTICS_GROUPS,
                        })
                      }
                    >
                      查看物流
                    </Button>
                    <Button
                      size="sm"
                      onClick={(event) => {
                        event.stopPropagation()
                        setReceiptId(order.id)
                      }}
                    >
                      确认收货
                    </Button>
                  </>
                ) : null}

                {order.status === 'completed' ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setLogistics({
                          carrier: order.express?.company ?? '顺丰速运',
                          trackingNo: order.express?.no ?? 'SF1234567890123',
                          address: formatShippingAddress(order.address),
                          groups: DEMO_LOGISTICS_GROUPS,
                        })
                      }
                    >
                      查看物流
                    </Button>
                    {activeAfterSaleOf(order.id) ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          const record = activeAfterSaleOf(order.id)
                          if (record)
                            navigate(
                              `${routePath('orders.buy.afterSaleDetail')}?id=${record.id}`,
                            )
                        }}
                      >
                        售后进度
                      </Button>
                    ) : canApplyAfterSale(order) ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          navigate(
                            `${routePath('orders.buy.afterSaleApply')}?orderId=${order.id}`,
                          )
                        }
                      >
                        申请售后
                      </Button>
                    ) : null}
                    <Button size="sm" onClick={() => rebuy(order)}>
                      再次购买
                    </Button>
                  </>
                ) : null}

                {order.status === 'cancelled' ? (
                  <Button size="sm" onClick={() => rebuy(order)}>
                    再次购买
                  </Button>
                ) : null}
              </div>
            </Card>
          ))
        )
      }

      <ConfirmDialog
        open={cancelId !== null}
        title="取消订单"
        description="待支付订单取消后立即关闭，不会扣款；需要时可在订单中再次购买。"
        cancelText="再想想"
        confirmText="确认取消"
        tone="danger"
        onConfirm={() => {
          if (cancelId) {
            closePaymentOrders(cancelId)
            moveOrder(cancelId, 'cancelled', {
              cancelReason: 'user',
              cancelledAt: salesTimeNow(),
              payDeadline: undefined,
            })
          }
          setCancelId(null)
          setToast('已取消')
        }}
        onClose={() => setCancelId(null)}
      />

      <ConfirmDialog
        open={receiptId !== null}
        title="确认收货"
        description="请确认已收到商品并检查无误。确认收货后订单将完成，该操作不可撤销。"
        cancelText="再想想"
        confirmText="确认收货"
        onConfirm={() => {
          if (receiptId) {
            moveOrder(receiptId, 'completed', { completedAt: salesTimeNow() })
          }
          setReceiptId(null)
          setToast('已收货')
        }}
        onClose={() => setReceiptId(null)}
      />

      <LogisticsSheet
        open={logistics !== null}
        info={logistics}
        onCopy={copyTracking}
        onClose={() => setLogistics(null)}
      />

      <PaymentPasswordSheet
        open={Boolean(payOrder)}
        onClose={() => {
          if (payOrder) closePaymentOrders(payOrder.id)
          paymentIdRef.current = null
          setPayId(null)
        }}
        onPaid={() => {
          if (payOrder) finishPay(payOrder)
        }}
        deadline={payOrder?.payDeadline}
        onExpired={() => {
          if (payOrder) expirePay(payOrder.id)
        }}
      />

      <WalletOperationDialog
        open={walletGateOpen}
        block={walletBlock}
        onClose={() => setWalletGateOpen(false)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </ListPage>
  )
}
