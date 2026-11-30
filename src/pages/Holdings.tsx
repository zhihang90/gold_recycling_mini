import { BottomSheet, Button, Card, DetailPage, EmptyState } from '@/components'
import { useLiveGoldPrice } from '@/hooks/useLiveGoldPrice'
import { round2 } from '@/lib/money'
import { useReviewState } from '@/lib/useReviewState'
import { holdingsOverview, readHoldingLots } from '@/mocks/holdings'
import { Info } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { paths } from '@/routes/paths'

/**
 * 我的购金：存金概览 + 购金记录。
 * 从首页「我的实物黄金」或「我的」页面资产概览卡进入。
 */
export function HoldingsPage() {
  const navigate = useNavigate()
  const [ruleOpen, setRuleOpen] = useState(false)
  const livePrice = useLiveGoldPrice()
  const review = useReviewState('me.gold')
  const empty = review.values.data === 'empty'
  const overview = empty
    ? { grams: 0, marketValue: 0, cost: 0, profit: 0 }
    : holdingsOverview()
  const lots = empty ? [] : readHoldingLots()
  /** 预估总价 = 总克重 × 上金所实时金价；预估收益 = 预估总价 - 购入总价 */
  const estValue = round2(overview.grams * livePrice)
  const estProfit = round2(estValue - overview.cost)
  const estProfitRate = overview.cost > 0 ? (estProfit / overview.cost) * 100 : 0

  return (
    <DetailPage title="我的购金">
      {/* 存金概览 */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-caption text-subtle-foreground">预估总价(元)</span>
              <button
                type="button"
                aria-label="查看预估总价计算说明"
                onClick={() => setRuleOpen(true)}
                className="inline-flex text-subtle-foreground transition active:opacity-60"
              >
                <Info size={12} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-section tabular text-foreground">{estValue.toFixed(2)}</p>
          </div>
          <Button size="sm" onClick={() => navigate(paths.buy)}>
            去购金
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-2 border-t border-border-subtle pt-3 text-center">
          <div>
            <p className="text-micro text-subtle-foreground">总克重</p>
            <p className="mt-0.5 text-body-strong tabular text-foreground">{overview.grams}克</p>
          </div>
          <div>
            <p className="text-micro text-subtle-foreground">购入总价</p>
            <p className="mt-0.5 text-body-strong tabular text-foreground">
              {overview.cost.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-micro text-subtle-foreground">预估收益</p>
            <p className="mt-0.5 text-body-strong tabular text-price">
              {estProfit >= 0 ? '+' : '-'}
              {Math.abs(estProfit).toFixed(2)}
              <span className="ml-1 text-micro text-subtle-foreground">
                {estProfit >= 0 ? '+' : '-'}
                {Math.abs(estProfitRate).toFixed(2)}%
              </span>
            </p>
          </div>
        </div>
      </Card>

      {/* 购金记录列表 */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-3 py-2.5">
          <p className="text-card-title text-foreground">购金记录</p>
        </div>
        {lots.length === 0 ? (
          <div className="px-3 pb-3">
            <EmptyState title="暂无购金记录" description="买入金条后，这里会展示每笔购金与收益" />
          </div>
        ) : (
          <div className="space-y-2.5 px-3 pb-3">
            {lots.map((lot) => {
              const lotValue = round2(lot.grams * livePrice)
              const lotProfit = round2(lotValue - lot.cost)
              return (
                <div key={lot.id} className="rounded-md bg-surface-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-body-strong text-foreground">{lot.name}</p>
                      <p className="mt-0.5 text-micro tabular text-subtle-foreground">
                        {lot.boughtAt}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-sm bg-gold-50 px-1.5 py-0.5 text-micro tabular text-gold-700 ring-1 ring-gold-200">
                      {lot.spec}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-border-subtle pt-2.5 text-center">
                    <div>
                      <p className="text-micro text-subtle-foreground">购入总价</p>
                      <p className="mt-0.5 text-body-strong tabular text-foreground">
                        {lot.cost.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-micro text-subtle-foreground">预估总价</p>
                      <p className="mt-0.5 text-body-strong tabular text-success">
                        {lotValue.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-micro text-subtle-foreground">预估收益</p>
                      <p className="mt-0.5 text-body-strong tabular text-price">
                        {lotProfit >= 0 ? '+' : '-'}
                        {Math.abs(lotProfit).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* 预估总价说明弹层 */}
      <BottomSheet
        open={ruleOpen}
        onClose={() => setRuleOpen(false)}
        title="预估总价说明"
        footer={
          <Button block onClick={() => setRuleOpen(false)}>
            知道了
          </Button>
        }
      >
        <div className="space-y-2.5 text-body leading-relaxed text-muted-foreground">
          <p>预估总价 = 总克重 × 上金所实时金价，金价刷新时同步更新。</p>
          <p>预估收益 = 预估总价 − 购入总价，仅作持仓参考，不代表实际成交。</p>
          <p>该金额为持仓参考市值，需变现（回收或卖出）后到账，不能直接提现。</p>
        </div>
      </BottomSheet>
    </DetailPage>
  )
}
