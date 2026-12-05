import { useState } from 'react'
import { ChevronDown, ChevronRight, ChevronUp, Clock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import {
  Button,
  Card,
  Chip,
  EnterprisePickupTimeSheet,
  KeyValueRow,
  LiveGoldBanner,
  PlatformQualificationsCard,
  PriceText,
  SupportFab,
  TabPage,
  Toast,
} from '@/components'
import { BuyFlowCard, PublicityCard } from './Home'
import { useLiveGoldPrice } from '@/hooks/useLiveGoldPrice'
import { getAuthSummary, readMember } from '@/mocks/member'
import { formatPickupAppointment, type PickupAppointment } from '@/mocks/enterprisePickup'
import {
  currentGoldPrice,
  enterpriseFeePerGram,
  enterpriseSalePriceOf,
} from '@/mocks/pricing'
import { useWalletBalance } from '@/mocks/wallet'
import { loginRedirectState, paths, routePath } from '@/routes/paths'
import { cn } from '@/lib/utils'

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
  const [grams, setGrams] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  /** 价格构成默认展开，实时金价刷新时自动更新 */
  const [priceOpen, setPriceOpen] = useState(true)
  /** 自提时间为必填项，随订单写入并在订单详情展示 */
  const [appointment, setAppointment] = useState<PickupAppointment | null>(null)
  const [appointmentOpen, setAppointmentOpen] = useState(false)
  /** 与「我的钱包」共用同一份余额，充值后回到本页实时更新 */
  const balance = useWalletBalance()
  /** 订阅实时金价，订单价格跟随顶部 Banner 同步刷新 */
  useLiveGoldPrice()

  const gramsValue = Number.parseInt(grams, 10) || 0
  /** 下单金额只有克重为正且是 100 的整数倍时才展示 */
  const validGrams = gramsValue >= MIN_GRAMS && gramsValue % GRAM_STEP === 0
  const livePrice = currentGoldPrice()
  const fee = enterpriseFeePerGram(gramsValue || MIN_GRAMS)
  const orderTotal = validGrams ? enterpriseSalePriceOf(gramsValue) : 0

  const submit = () => {
    const member = readMember()
    if (!member) {
      navigate(paths.login, { state: loginRedirectState() })
      return
    }
    const auth = getAuthSummary(member)
    if (auth.identity !== 'enterprise' || auth.status !== 'passed') {
      setToast('企业认证通过后可使用企业钱包购金')
      if (auth.identity === 'enterprise') navigate(paths.meEnterpriseAuth)
      return
    }
    if (gramsValue < MIN_GRAMS || gramsValue % GRAM_STEP !== 0) {
      setToast(`购买克重需为 ${MIN_GRAMS} 克的整数倍`)
      return
    }
    if (!appointment) {
      setToast('请选择自提时间')
      return
    }
    // 应付金额按实时金价 + 克重档位工费计算；余额充足才允许进入确认订单
    const total = enterpriseSalePriceOf(gramsValue)
    if (total > balance.available) {
      setToast(`钱包余额不足，还差 ${(total - balance.available).toFixed(2)} 元，请先充值`)
      return
    }
    navigate(
      `${routePath('buy.enterprise.checkout')}?grams=${gramsValue}` +
        `&date=${appointment.date}&slot=${encodeURIComponent(appointment.slot)}`,
    )
  }

  return (
    <TabPage>
      <LiveGoldBanner />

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
          <span
            className={cn(
              'tabular text-title text-foreground',
              !gramsValue && 'text-subtle-foreground',
            )}
          >
            {gramsValue || '请选择克重'}
          </span>
          {gramsValue ? <span className="pb-1 text-body text-foreground">克</span> : null}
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

        {/* 订单价格明细：实时金价 + 企业档工费，跟随顶部 Banner 同步刷新 */}
        {validGrams ? (
          <div className="rounded-md bg-surface-2 px-3 py-2">
            <button
              type="button"
              onClick={() => setPriceOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5 text-caption text-subtle-foreground">
                订单价格
                {priceOpen ? (
                  <ChevronUp size={14} aria-hidden="true" />
                ) : (
                  <ChevronDown size={14} aria-hidden="true" />
                )}
              </span>
              <span className="flex items-baseline gap-1">
                <span className="text-caption text-subtle-foreground">合计</span>
                <PriceText value={orderTotal} size="body" tone="price" />
              </span>
            </button>
            {priceOpen ? (
              <div className="mt-2 space-y-0.5 border-t border-border-subtle pt-2">
                <KeyValueRow
                  label="实时金价"
                  value={`¥${livePrice.toFixed(2)}/克 × ${gramsValue}克`}
                />
                <KeyValueRow
                  label="工费"
                  value={`¥${fee.toFixed(2)}/克 × ${gramsValue}克`}
                />
                <KeyValueRow
                  label="应付金额"
                  value={<PriceText value={orderTotal} tone="price" />}
                  className="pt-1.5"
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {/* 只能到服务点自提，下单前必须预约 30 天内的到店时段 */}
        <button
          type="button"
          onClick={() => setAppointmentOpen(true)}
          className="flex w-full items-center justify-between gap-2 rounded-md bg-surface-2 px-3 py-3 text-left transition active:bg-surface-3"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Clock size={16} className="shrink-0 text-primary" aria-hidden="true" />
            <span
              className={cn(
                'truncate text-body',
                appointment ? 'text-foreground' : 'text-subtle-foreground',
              )}
            >
              {appointment ? formatPickupAppointment(appointment) : '请选择自提时间'}
            </span>
          </span>
          <ChevronRight size={16} className="shrink-0 text-subtle-foreground" aria-hidden="true" />
        </button>

        <Button size="lg" block onClick={submit}>
          立即下单
        </Button>
      </Card>

      <BuyFlowCard variant="enterprise" />
      <PublicityCard variant="enterprise" />
      <PlatformQualificationsCard />

      <SupportFab />
      <EnterprisePickupTimeSheet
        open={appointmentOpen}
        value={appointment}
        onClose={() => setAppointmentOpen(false)}
        onSelect={(value) => {
          setAppointment(value)
          setAppointmentOpen(false)
        }}
      />
      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </TabPage>
  )
}
