import { BottomSheet, Button, Card, DetailPage, EmptyState } from '@/components'
import { useReviewState } from '@/lib/useReviewState'
import { cn } from '@/lib/utils'
import { Eye, EyeOff, Info, MinusCircle, PlusCircle, RotateCcw, ShieldCheck, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'

import { readHoldingLedger, type LedgerEntry } from '@/mocks/holdings'
import { readMember } from '@/mocks/member'
import { useWalletBalance } from '@/mocks/wallet'
import { getWalletViewState, walletEntryPath } from '@/mocks/walletOpening'
import { paths } from '@/routes/paths'

/**
 * 我的钱包：账户余额 + 充值/提现入口（个人与企业一致）+ 钱包相关资金流水。
 * 从「我的」页面或资产概览卡的余额区进入。
 * 资金流水仅展示钱包账户余额的变动：充值入账、提现扣款、售后退款、钱包购金扣款；
 * 第三方支付购金属于资产侧，不在此展示。
 */
const WALLET_LEDGER_SCENES = ['recharge', 'withdraw', 'refund', 'wallet-pay'] as const
type WalletLedgerScene = (typeof WALLET_LEDGER_SCENES)[number]

const WALLET_LEDGER_ICON: Record<WalletLedgerScene, typeof PlusCircle> = {
  recharge: PlusCircle,
  withdraw: MinusCircle,
  refund: RotateCcw,
  'wallet-pay': Wallet,
}

const WALLET_LEDGER_TONE: Record<'success' | 'warning' | 'muted' | 'danger', string> = {
  success: 'text-success',
  warning: 'text-warning',
  muted: 'text-subtle-foreground',
  danger: 'text-destructive',
}

const WALLET_LEDGER_LINK: Record<string, string> = {
  'lg-20261130-recharge-waiting': `${paths.meRechargeDetail}?order=lg-20261130-recharge-waiting`,
  'lg-20261129-recharge-detecting': `${paths.meRechargeDetail}?order=lg-20261129-recharge-detecting&demo=detecting`,
  'lg-20261128-recharge-delayed': `${paths.meRechargeDetail}?order=lg-20261128-recharge-delayed&demo=delayed`,
  'lg-20261127-recharge-failed': `${paths.meRechargeDetail}?order=lg-20261127-recharge-failed`,
  'lg-20261126-recharge': `${paths.meRechargeDetail}?order=lg-20261126-recharge&demo=success`,
  'lg-20261125-recharge-closed': `${paths.meRechargeDetail}?order=lg-20261125-recharge-closed`,
  'lg-20261110-recharge': `${paths.meRechargeDetail}?order=lg-20261110-recharge&demo=success`,
  'lg-20261124-withdraw': `${paths.meWithdrawDetail}?order=lg-20261124-withdraw&demo=processing`,
  'lg-20261122-withdraw': `${paths.meWithdrawDetail}?order=lg-20261122-withdraw&demo=success`,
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
  const [balanceHidden, setBalanceHidden] = useState(false)
  const balance = useWalletBalance()
  const review = useReviewState('me.wallet')
  const reviewWallet = review.values.wallet ?? 'auto'
  const wallet = getWalletViewState(readMember(), reviewWallet)
  const frozen = wallet.displayStatus === 'opened' && wallet.usageStatus === 'frozen'
  const ledger = review.values.data === 'empty' ? [] : walletLedger()
  /** 返回来源页：入口跳转时带入 from，缺省回「我的」 */
  const backTo = (location.state as { from?: string } | null)?.from ?? paths.me

  if (wallet.displayStatus !== 'opened') {
    return <Navigate to={walletEntryPath(wallet)} replace />
  }

  return (
    <DetailPage title="我的钱包" onBack={() => navigate(backTo)}>
      {frozen ? (
        <div className="rounded-lg bg-warning/8 px-3 py-3 text-body text-warning ring-1 ring-warning/20">
          钱包已冻结，可查看余额与明细；充值、提现、钱包支付及支付密码操作暂不可用，已有订单售后退款仍可入账。
        </div>
      ) : null}
      {/* 余额主卡：白底，余额 + 充值/提现胶囊按钮 */}
      <div className="-mx-4 -mt-4 border-b border-border-subtle bg-card px-4 pt-4 pb-5">
        <div className="flex items-center gap-2">
          <p className="text-body text-subtle-foreground">我的余额(元)</p>
          <button
            type="button"
            aria-label={balanceHidden ? '显示余额' : '隐藏余额'}
            onClick={() => setBalanceHidden((value) => !value)}
            className="inline-flex text-subtle-foreground transition active:opacity-60"
          >
            {balanceHidden ? (
              <EyeOff size={16} aria-hidden="true" />
            ) : (
              <Eye size={16} aria-hidden="true" />
            )}
          </button>
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-micro text-warning">
            <ShieldCheck size={12} aria-hidden="true" />
            资金保障中
          </span>
          <button
            type="button"
            aria-label="查看余额说明"
            onClick={() => setRuleOpen(true)}
            className="ml-auto inline-flex text-subtle-foreground transition active:opacity-60"
          >
            <Info size={14} aria-hidden="true" />
          </button>
        </div>

        <p
          className={
            'mt-2 text-[40px] leading-none font-semibold tabular text-foreground' // ui-allow
          }
        >
          {balanceHidden ? '****' : balance.available.toFixed(2)}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={frozen}
            onClick={() => navigate(paths.meRecharge, { state: location.state })}
            className="flex h-11 items-center justify-center rounded-full bg-primary-soft text-body-strong text-primary transition active:opacity-80 disabled:opacity-50"
          >
            充值
          </button>
          <button
            type="button"
            disabled={frozen}
            onClick={() => navigate(paths.meWithdraw, { state: location.state })}
            className="flex h-11 items-center justify-center rounded-full bg-primary text-body-strong text-primary-foreground transition active:opacity-80 disabled:opacity-50"
          >
            提现
          </button>
        </div>
      </div>

      {/* 余额变动明细：直接内嵌，仅展示钱包余额的变动 */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2.5">
          <h3 className="text-card-title text-foreground">余额变动明细</h3>
          <span className="text-micro text-subtle-foreground">充值·提现·购金·退款</span>
        </div>
        {ledger.length === 0 ? (
          <div className="p-3">
            <EmptyState title="暂无流水" description="充值、提现、购金与退款记录将在这里展示" />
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
          <p>账户余额可用于购金，也可直接提现到已绑定的收款账户。</p>
          <p>账户余额可随时提现；提现中的金额暂冻结。</p>
          <p>实物黄金持仓市值在「我的存金」查看，需变现后才会转为账户余额。</p>
        </div>
      </BottomSheet>
    </DetailPage>
  )
}
