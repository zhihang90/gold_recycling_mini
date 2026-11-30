import { BottomSheet, Button, Card, DetailPage, EmptyState } from '@/components'
import { useReviewState } from '@/lib/useReviewState'
import { cn } from '@/lib/utils'
import { Info, MinusCircle, PlusCircle, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { readHoldingLedger, type LedgerEntry } from '@/mocks/holdings'
import { useWalletBalance } from '@/mocks/wallet'
import { paths } from '@/routes/paths'

/**
 * 我的钱包：账户余额 + 充值/提现入口 + 钱包相关资金流水。
 * 从「我的」页面或资产概览卡的余额区进入。
 * 资金流水仅展示钱包账户余额的变动：充值入账、提现扣款、售后退款；
 * 购金扣款、回收到账属于资产侧，不在此展示。
 */
const WALLET_LEDGER_SCENES = ['recharge', 'withdraw', 'refund'] as const
type WalletLedgerScene = (typeof WALLET_LEDGER_SCENES)[number]

const WALLET_LEDGER_ICON: Record<WalletLedgerScene, typeof PlusCircle> = {
  recharge: PlusCircle,
  withdraw: MinusCircle,
  refund: RotateCcw,
}

const WALLET_LEDGER_TONE: Record<'success' | 'warning' | 'muted' | 'danger', string> = {
  success: 'text-success',
  warning: 'text-warning',
  muted: 'text-subtle-foreground',
  danger: 'text-destructive',
}

const WALLET_LEDGER_LINK: Record<string, string> = {
  'lg-20261126-recharge': `${paths.meRechargeDetail}?order=lg-20261126-recharge&demo=success`,
  'lg-20261110-recharge': `${paths.meRechargeDetail}?order=lg-20261110-recharge&demo=success`,
  'lg-20261124-withdraw': `${paths.meWithdrawDetail}?order=lg-20261124-withdraw&demo=processing`,
  'lg-20261112-withdraw': `${paths.meWithdrawDetail}?order=lg-20261112-withdraw&demo=failed`,
}

function walletLedger() {
  return readHoldingLedger().filter((e): e is LedgerEntry & { scene: WalletLedgerScene } =>
    WALLET_LEDGER_SCENES.includes(e.scene as WalletLedgerScene),
  )
}

export function WalletPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [ruleOpen, setRuleOpen] = useState(false)
  const balance = useWalletBalance()
  const review = useReviewState('me.wallet')
  const ledger = review.values.data === 'empty' ? [] : walletLedger()
  /** 返回来源页：入口跳转时带入 from，缺省回「我的」 */
  const backTo = (location.state as { from?: string } | null)?.from ?? paths.me

  return (
    <DetailPage title="我的钱包" onBack={() => navigate(backTo)}>
      {/* 余额主卡：金色渐变 */}
      <div className="-mx-4 -mt-4 bg-gradient-to-b from-gold-600 to-gold-700 px-4 pt-4 pb-5 text-gold-50">
        <div className="flex items-center gap-1">
          <p className="text-caption text-gold-50/75">账户余额(元)</p>
          <button
            type="button"
            aria-label="查看余额说明"
            onClick={() => setRuleOpen(true)}
            className="inline-flex text-gold-50/60 transition active:opacity-60"
          >
            <Info size={12} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 flex items-baseline gap-1">
          <span className="text-body font-medium">¥</span>
          <span className="text-display tabular">{balance.available.toFixed(2)}</span>
        </p>

        <div className="mt-4 border-t border-white/15 pt-3">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(paths.meRecharge, { state: location.state })}
            >
              <PlusCircle size={14} aria-hidden="true" />
              充值
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(paths.meWithdraw, { state: location.state })}
            >
              <MinusCircle size={14} aria-hidden="true" />
              提现
            </Button>
          </div>
        </div>
      </div>

      {/* 钱包资金流水：直接内嵌，仅展示余额变动 */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2.5">
          <h3 className="text-card-title text-foreground">资金流水</h3>
          <span className="text-micro text-subtle-foreground">充值·提现·退款</span>
        </div>
        {ledger.length === 0 ? (
          <div className="p-3">
            <EmptyState title="暂无流水" description="充值、提现与退款记录将在这里展示" />
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {ledger.map((entry) => {
              const Icon = WALLET_LEDGER_ICON[entry.scene as (typeof WALLET_LEDGER_SCENES)[number]]
              const income = entry.amount > 0
              const link = WALLET_LEDGER_LINK[entry.id]
              const inner = (
                <>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-700">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-body text-foreground">{entry.title}</p>
                    <p className="mt-0.5 text-micro tabular text-subtle-foreground">{entry.at}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        'text-body-strong tabular',
                        income ? 'text-success' : 'text-foreground',
                      )}
                    >
                      {income ? '+' : '-'}
                      {Math.abs(entry.amount).toFixed(2)}
                    </p>
                    <p className={cn('mt-0.5 text-micro', WALLET_LEDGER_TONE[entry.statusTone])}>
                      {entry.statusText}
                    </p>
                  </div>
                </>
              )
              if (link) {
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => navigate(link)}
                    className="flex w-full items-start gap-3 px-3 py-3 text-left transition active:bg-surface-2"
                  >
                    {inner}
                  </button>
                )
              }
              return (
                <div key={entry.id} className="flex items-start gap-3 px-3 py-3">
                  {inner}
                </div>
              )
            })}
          </div>
        )}
        {ledger.length > 0 ? (
          <p className="border-t border-border-subtle py-3 text-center text-caption text-subtle-foreground">
            已经到底了
          </p>
        ) : null}
      </Card>

      <BottomSheet
        open={ruleOpen}
        onClose={() => setRuleOpen(false)}
        title="余额说明"
        footer={
          <Button block onClick={() => setRuleOpen(false)}>
            知道了
          </Button>
        }
      >
        <div className="space-y-2.5 text-body leading-relaxed text-muted-foreground">
          <p>账户余额可用于购金，也可直接提现到绑定银行卡。</p>
          <p>可提现余额需等待充值本金满 D+1 方可支取；提现中的金额暂冻结。</p>
          <p>实物黄金持仓市值在「我的存金」查看，需变现后才会转为账户余额。</p>
        </div>
      </BottomSheet>
    </DetailPage>
  )
}
