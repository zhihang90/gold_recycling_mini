import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import {
  Button,
  Card,
  Chip,
  LiveGoldBanner,
  PlatformQualificationsCard,
  SupportFab,
  TabPage,
  Toast,
} from '@/components'
import { BuyFlowCard, PublicityCard } from './Home'
import { readMember } from '@/mocks/member'
import { enterpriseSalePriceOf } from '@/mocks/pricing'
import { useWalletBalance } from '@/mocks/wallet'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

/** 企业采购快捷克重：与业务说明的 100g 步进保持一致 */
const GRAM_PRESETS = [100, 300, 500, 800, 1000]
const MIN_GRAMS = 100
const GRAM_STEP = 100

/**
 * 企业买金：按克重直接下单，先用钱包预付款再结算扣款。
 * 与个人买金的商品选购链路完全分开，是独立页面而不是个人买金的身份分支。
 */
export function BuyEnterprisePage() {
  const navigate = useNavigate()
  const [grams, setGrams] = useState(String(MIN_GRAMS))
  const [toast, setToast] = useState<string | null>(null)
  /** 与「我的钱包」共用同一份余额，充值后回到本页实时更新 */
  const balance = useWalletBalance()

  const gramsValue = Number.parseInt(grams, 10) || 0

  const submit = () => {
    if (!readMember()) {
      navigate(paths.login, { state: loginRedirectState() })
      return
    }
    if (gramsValue < MIN_GRAMS || gramsValue % GRAM_STEP !== 0) {
      setToast(`购买克重需为 ${MIN_GRAMS} 克的整数倍`)
      return
    }
    // 应付金额按实时金价 + 克重档位工费计算；余额充足才允许进入确认订单
    const total = enterpriseSalePriceOf(gramsValue)
    if (total > balance.available) {
      setToast(`钱包余额不足，还差 ${(total - balance.available).toFixed(2)} 元，请先充值`)
      return
    }
    navigate(`${routePath('buy.enterprise.checkout')}?grams=${gramsValue}`)
  }

  return (
    <TabPage>
      <LiveGoldBanner />
      <BuyFlowCard variant="enterprise" />

      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-card-title text-foreground">购买克重</h2>
          <button
            type="button"
            onClick={() =>
              navigate(paths.meWallet, { state: { from: routePath('buy.enterprise') } })
            }
            className="inline-flex items-center gap-0.5 text-caption text-subtle-foreground"
          >
            钱包余额：<span className="tabular text-foreground">{balance.available.toFixed(2)} 元</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-end justify-center gap-2 rounded-md bg-surface-2 px-4 py-3">
          <input
            type="number"
            inputMode="numeric"
            value={grams}
            onChange={(event) => setGrams(event.target.value)}
            aria-label="购买克重（克）"
            className="w-40 bg-transparent text-center text-display tabular text-foreground outline-none"
          />
          <span className="pb-1 text-body text-foreground">克</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {GRAM_PRESETS.map((preset) => (
            <Chip
              key={preset}
              active={gramsValue === preset}
              onClick={() => setGrams(String(preset))}
              className="min-w-0 justify-center px-0 text-caption"
            >
              {preset}克
            </Chip>
          ))}
        </div>

        <Button size="lg" block onClick={submit}>
          立即下单
        </Button>
      </Card>

      <PublicityCard variant="enterprise" />
      <PlatformQualificationsCard />

      <SupportFab />
      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </TabPage>
  )
}
