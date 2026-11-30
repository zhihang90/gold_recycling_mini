import { Button, Card, EmptyState, ListPage, MediaVisual, PriceText, SegmentedTabs } from '@/components'
import { useState } from 'react'
import { ClipboardList, Store } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { images } from '@/assets/images'

import {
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

/**
 * 企业订单列表：只有企业购金订单，没有回收订单，
 * 状态也只有全部 / 待提货 / 已提货，与个人订单列表完全分开。
 */
export function EnterpriseOrdersPage() {
  const navigate = useNavigate()
  const review = useReviewState('orders.enterprise')
  const reviewFilter = review.values.filter ?? 'auto'
  const [orders] = useState(readEnterpriseOrders)
  const [filter, setFilter] = useState<'all' | EnterpriseOrderStatus>(
    reviewFilter === 'pending-pickup' || reviewFilter === 'picked-up' ? reviewFilter : 'all',
  )

  const rows = filter === 'all' ? orders : orders.filter((order) => order.status === filter)

  return (
    <ListPage
      title="企业订单"
      showBack
      onBack={() => navigate(routePath('home.enterprise'))}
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
          <EnterpriseOrderCard key={order.id} order={order} />
        ))
      )}
    </ListPage>
  )
}

function EnterpriseOrderCard({ order }: { order: EnterpriseOrder }) {
  const navigate = useNavigate()
  const picked = order.status === 'picked-up'
  const openDetail = () => navigate(enterpriseOrderDetailPath(order.id))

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
        <span className="flex items-center gap-1.5 text-caption-strong text-foreground">
          <Store size={14} className="text-gold-700" aria-hidden="true" />
          宏恩泽投资金
        </span>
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
          className="h-16 w-16 shrink-0 rounded-md bg-gold-50"
        />
        <div className="min-w-0 flex-1">
          <p className="text-body text-foreground">足金投资金条</p>
          <p className="mt-1 text-caption text-subtle-foreground">
            规格 {order.grams}克 AU9999 · 共 1 件
          </p>
        </div>
        <PriceText value={order.total} size="body" tone="gold" className="shrink-0" />
      </div>

      <div className="flex items-end justify-between gap-3 border-t border-border-subtle pt-2.5">
        <p className="truncate text-caption text-subtle-foreground">{order.createdAt}</p>
        <p className="shrink-0 text-body-strong text-gold-800">
          合计 ¥{order.total.toLocaleString()}
        </p>
      </div>

      <div
        className="flex flex-wrap justify-end gap-2"
        onClick={(event) => event.stopPropagation()}
      >
        {picked ? (
          <Button size="sm" variant="secondary" onClick={() => navigate(routePath('buy.enterprise'))}>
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
