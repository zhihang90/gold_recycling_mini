import { useState } from 'react'
import { ChevronRight, Headset } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import {
  Button,
  Card,
  Chip,
  GoldTrendCard,
  PriceSubscribeSheet,
  TabPage,
  Toast,
} from '@/components'
import { readMember } from '@/mocks/member'
import { salePriceOf } from '@/mocks/pricing'
import { useWalletBalance } from '@/mocks/wallet'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

/** 企业采购快捷克重：与业务说明的 100g 步进保持一致 */
const GRAM_PRESETS = [100, 300, 500, 800, 1000]
const MIN_GRAMS = 100
const GRAM_STEP = 100

/** 企业买金业务说明（文案以设计稿为准） */
const ENTERPRISE_NOTES = [
  '交易时间：与上海黄金交易所时间同步；',
  '交易限制：100克起步，最小加减幅度：100克',
  '付款流程：先在钱包中预付款项，下单生效及从钱包余额进行结算扣款；',
  '交付方式：前往宏恩泽服务点自提、快递邮寄或配送水贝展厅；',
  '有任何疑问，请及时联系在线客服或致电4000-60-60-62',
]

/**
 * 企业买金：按克重直接下单，先用钱包预付款再结算扣款。
 * 与个人买金的商品选购链路完全分开，是独立页面而不是个人买金的身份分支。
 */
export function BuyEnterprisePage() {
  const navigate = useNavigate()
  const [grams, setGrams] = useState(String(MIN_GRAMS))
  const [alertOpen, setAlertOpen] = useState(false)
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
    const total = salePriceOf(gramsValue)
    if (total > balance.available) {
      setToast(`钱包余额不足，还差 ${(total - balance.available).toFixed(2)} 元，请先充值`)
      return
    }
    navigate(`${routePath('buy.enterprise.checkout')}?grams=${gramsValue}`)
  }

  return (
    <TabPage>
      <GoldTrendCard variant="enterprise" onPriceAlert={() => setAlertOpen(true)} />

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

      <EnterpriseNotes />

      <PriceSubscribeSheet open={alertOpen} onClose={() => setAlertOpen(false)} />
      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </TabPage>
  )
}

/** 企业买金业务说明：标准白卡 + 细分隔线，客服入口用文字链，避免大面积主色 */
function EnterpriseNotes() {
  const navigate = useNavigate()

  return (
    <Card padding="md" className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-card-title text-foreground">宏恩泽 投资金业务说明</h2>
        <button
          type="button"
          onClick={() => navigate(routePath('support.home'))}
          className="inline-flex shrink-0 items-center gap-1 text-caption text-primary"
        >
          <Headset size={14} aria-hidden="true" />
          在线客服
        </button>
      </div>
      <ol className="space-y-1.5 text-caption leading-relaxed text-muted-foreground">
        {ENTERPRISE_NOTES.map((note, index) => (
          <li key={note}>
            {index + 1}、{note}
          </li>
        ))}
      </ol>
    </Card>
  )
}
