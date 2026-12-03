import {
  Button,
  Card,
  ConfirmDialog,
  CountdownBar,
  EmptyState,
  ListPage,
  MediaVisual,
  PriceText,
  SegmentedTabs,
  Toast,
} from '@/components'
import { useEffect, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { images } from '@/assets/images'

import {
  cancelEnterpriseOrder,
  ENTERPRISE_CANCEL_REASON_LABEL,
  ENTERPRISE_FILTERS,
  ENTERPRISE_STATUS_LABEL,
  ENTERPRISE_STATUS_TONE,
  readEnterpriseOrders,
  type EnterpriseOrder,
  type EnterpriseOrderStatus,
} from '@/mocks/enterpriseOrders'
import { cn } from '@/lib/utils'
import { ORDER_STATUS_TONE_CLASS } from '@/lib/statusTone'
import { enterpriseOrderDetailPath, routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/** 可选筛选值集合：ENTERPRISE_FILTERS 为静态常量，提到模块级避免 effect 依赖抖动 */
const VALID_FILTER_VALUES = ENTERPRISE_FILTERS.map((item) => item.value)
function resolveEnterpriseFilter(value: string): 'all' | EnterpriseOrderStatus {
  return VALID_FILTER_VALUES.includes(value as 'all' | EnterpriseOrderStatus)
    ? (value as 'all' | EnterpriseOrderStatus)
    : 'all'
}

/**
 * 企业订单列表：只有企业购金订单，没有回收订单，
 * 筛选包含全部 / 待支付 / 待提货 / 已提货 / 已取消，与个人订单列表完全分开。
 */
export function EnterpriseOrdersPage() {
  const navigate = useNavigate()
  const review = useReviewState('orders.enterprise')
  const reviewFilter = review.values.filter ?? 'auto'
  const [orders, setOrders] = useState(readEnterpriseOrders)
  const [filter, setFilter] = useState<'all' | EnterpriseOrderStatus>(() =>
    resolveEnterpriseFilter(reviewFilter),
  )
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // 面板切换后同步列表筛选
  useEffect(() => {
    setFilter(resolveEnterpriseFilter(reviewFilter))
  }, [reviewFilter])

  /** 列表行取消订单：二次确认后流转到「已取消」（原因=用户取消）并刷新列表 */
  const confirmCancel = () => {
    if (!cancelId) return
    cancelEnterpriseOrder(cancelId, 'user')
    setOrders(readEnterpriseOrders())
    setCancelId(null)
    setToast('已取消')
  }

  const sourceRows = review.values.data === 'empty' ? [] : orders
  const rows = filter === 'all' ? sourceRows : sourceRows.filter((order) => order.status === filter)

  /** 列表行锁价倒计时到点：按超时取消，并刷新列表 */
  const expireOrder = (orderId: string) => {
    cancelEnterpriseOrder(orderId, 'timeout')
    setOrders(readEnterpriseOrders())
  }

  return (
    <ListPage
      title="企业订单"
      showBack
      onBack={() => navigate(routePath('buy.enterprise'))}
      contentClassName="space-y-3"
    >
      <div className="sticky top-0 z-20 -mx-4 -mt-3 bg-background/95 px-4 backdrop-blur">
        <SegmentedTabs
          items={ENTERPRISE_FILTERS.map((item) => ({ value: item.value, label: item.label }))}
          value={filter}
          onChange={(value) => setFilter(value as 'all' | EnterpriseOrderStatus)}
          variant="underline"
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="暂无相关订单"
          description="企业购金完成支付后，待提货订单会出现在这里。"
          action={
            <Button size="sm" variant="secondary" onClick={() => navigate(routePath('buy.enterprise'))}>
              去企业买金
            </Button>
          }
        />
      ) : (
        rows.map((order) => (
          <EnterpriseOrderCard
            key={order.id}
            order={order}
            onCancel={setCancelId}
            onExpire={expireOrder}
          />
        ))
      )}

      <ConfirmDialog
        open={cancelId !== null}
        title="取消订单"
        description="待支付订单取消后立即关闭，不会扣款；需要时可在订单中再次购买。"
        cancelText="再想想"
        confirmText="确认取消"
        tone="danger"
        onConfirm={confirmCancel}
        onClose={() => setCancelId(null)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </ListPage>
  )
}

function EnterpriseOrderCard({
  order,
  onCancel,
  onExpire,
}: {
  order: EnterpriseOrder
  onCancel: (orderId: string) => void
  onExpire: (orderId: string) => void
}) {
  const navigate = useNavigate()
  const openDetail = () => navigate(enterpriseOrderDetailPath(order.id))
  const continuePay = () =>
    navigate(`${routePath('buy.enterprise.checkout')}?grams=${order.grams}`)
  const rebuy = () => navigate(routePath('buy.enterprise'))

  return (
    <Card
      padding="sm"
      role="link"
      tabIndex={0}
      aria-label={`查看企业订单 ${order.id} 详情`}
      onClick={openDetail}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          openDetail()
        }
      }}
      className="cursor-pointer space-y-3 transition active:bg-surface-2"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-caption text-subtle-foreground">{order.createdAt}</span>
        <span
          className={cn(
            'text-caption-strong',
            ORDER_STATUS_TONE_CLASS[ENTERPRISE_STATUS_TONE[order.status]],
          )}
        >
          {ENTERPRISE_STATUS_LABEL[order.status]}
        </span>
      </div>

      <div className="flex gap-3">
        <MediaVisual
          src={images.productBar10g}
          alt="足金投资金条"
          className="h-11 w-11 shrink-0 rounded-md bg-gold-50"
        />
        <div className="min-w-0 flex-1">
          <p className="text-body text-foreground">足金投资金条</p>
          <p className="mt-1 text-caption text-subtle-foreground">
            规格 {order.grams}克 AU9999 · 共 1 件
          </p>
        </div>
        <PriceText value={order.total} size="body" tone="gold" className="shrink-0" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-caption text-subtle-foreground">{order.id}</p>
        <span className="shrink-0 text-caption text-subtle-foreground">
          合计：<PriceText value={order.total} size="body" />
        </span>
      </div>

      {order.status === 'cancelled' ? (
        <p className="text-caption text-subtle-foreground">
          取消原因：{ENTERPRISE_CANCEL_REASON_LABEL[order.cancelReason ?? 'user']}
        </p>
      ) : null}

      <div
        className={cn(
          'flex flex-wrap items-center gap-2 border-t border-border-subtle pt-2.5',
          order.status === 'pending-payment' && order.lockExpiresAt ? '' : 'justify-end',
        )}
        onClick={(event) => event.stopPropagation()}
      >
        {order.status === 'pending-payment' && order.lockExpiresAt ? (
          <CountdownBar
            plain
            deadline={order.lockExpiresAt}
            tone="danger"
            format="seconds"
            onEnd={() => onExpire(order.id)}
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
            <Button size="sm" variant="secondary" onClick={() => onCancel(order.id)}>
              取消订单
            </Button>
            <Button size="sm" onClick={continuePay}>
              继续支付
            </Button>
          </>
        ) : order.status === 'cancelled' || order.status === 'picked-up' ? (
          <Button size="sm" variant="secondary" onClick={rebuy}>
            再次购买
          </Button>
        ) : (
          <Button size="sm" onClick={openDetail}>
            查看提货码
          </Button>
        )}
      </div>
    </Card>
  )
}
