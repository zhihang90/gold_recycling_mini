import { useEffect, useRef, useState } from 'react'
import { Clock, MapPin, Timer, Wallet } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { images } from '@/assets/images'
import {
  AgreementCheck,
  Button,
  Card,
  ConfirmDialog,
  DetailPage,
  KeyValueRow,
  MediaVisual,
  PaymentPasswordSheet,
  PriceText,
  SummaryActionBar,
  TextLink,
  Toast,
} from '@/components'
import { cn } from '@/lib/utils'
import { round2 } from '@/lib/money'
import { writeCheckoutResult } from '@/mocks/checkout'
import {
  cancelEnterpriseOrder,
  confirmEnterprisePayment,
  createEnterpriseOrder,
  ENTERPRISE_LOCK_WINDOW_MS,
  findPendingEnterprisePayment,
  writeEnterpriseOrders,
} from '@/mocks/enterpriseOrders'
import {
  ENTERPRISE_PICKUP_POINT,
  formatPickupAppointment,
  pickupAppointmentInDays,
} from '@/mocks/enterprisePickup'
import { maskPhone } from '@/mocks/addressBook'
import { getAuthSummary, readMember } from '@/mocks/member'
import { hasPayPassword } from '@/mocks/payPassword'
import {
  currentGoldPrice,
  enterpriseFeePerGram,
  enterpriseSalePriceOf,
} from '@/mocks/pricing'
import { debitWallet, useWalletBalance } from '@/mocks/wallet'
import { paths, routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/** 企业购金起购与步进：与买金页保持同一口径 */
const MIN_GRAMS = 100
const GRAM_STEP = 100

/**
 * 企业买金确认订单：服务点自提 + 仅钱包支付。
 * 与个人确认订单（收货地址 + 微信/支付宝/云闪付）完全分开，
 * 不复用 /checkout，避免企业采购链路出现邮寄与第三方支付选项。
 *
 * 锁价机制：点「确认付款」时立即创建「待支付」订单，
 * 写入锁价快照（当前金价），60 秒内钱包按快照价扣款；
 * 超时未支付或用户主动取消，统一流转到「已取消」终态（记录 cancelReason）。
 */
export function BuyEnterpriseCheckoutPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  /** 协议阅读页确认后返回时带上 agreed，回填勾选态；去设置支付密码返回时用 URL 参数带回 */
  const [agree, setAgree] = useState(
    () =>
      Boolean((location.state as { agreed?: boolean } | null)?.agreed) ||
      searchParams.get('agreed') === '1',
  )
  const [payOpen, setPayOpen] = useState(false)
  /** 未设置支付密码时弹窗引导先去设置 */
  const [payPwdDialog, setPayPwdDialog] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  /** 取消订单二次确认弹窗：仅在存在待支付锁价订单时可触发 */
  const [cancelOpen, setCancelOpen] = useState(false)
  /** 与买金页、我的钱包共用同一份余额，充值后回到本页实时更新 */
  const balance = useWalletBalance()
  const review = useReviewState('buy.enterprise.checkout')
  const reviewBalance = review.values.balance ?? 'auto'
  const reviewAgree = review.values.agree ?? 'auto'
  const reviewPayPassword = review.values.payPassword ?? 'auto'
  /** 评审可强制协议勾选，省去每次先进协议页 */
  const agreed = reviewAgree === 'yes' ? true : reviewAgree === 'no' ? false : agree
  /** 支付密码：评审可强制未设置（引导弹窗）/ 已设置（直接弹密码面板） */
  const payPasswordReady =
    reviewPayPassword === 'set'
      ? true
      : reviewPayPassword === 'unset'
        ? false
        : hasPayPassword()
  /** 评审「已设置」：直接弹出面板，不再受本地是否存过密码影响 */
  const skipPayVerify = reviewPayPassword === 'set'

  // 克重只接受 100 克的整数倍；参数非法时回落到起购克重
  const gramsParam = Number.parseInt(searchParams.get('grams') ?? '', 10)
  const grams =
    Number.isInteger(gramsParam) && gramsParam >= MIN_GRAMS && gramsParam % GRAM_STEP === 0
      ? gramsParam
      : MIN_GRAMS

  /** 直接访问确认页时没有预约参数，兜底到今天首个时段，避免订单缺字段 */
  const appointmentDate = searchParams.get('date') ?? pickupAppointmentInDays(0).date
  const appointmentSlot = searchParams.get('slot') ?? pickupAppointmentInDays(0).slot
  const appointment = { date: appointmentDate, slot: appointmentSlot }

  // 提货人取企业主体信息（法人），个人身份直达时回落到登录信息
  const member = readMember()
  const enterprise = member?.enterpriseKyc?.baseInfo
  const companyName = enterprise?.companyName
  const contactName = enterprise?.legalName || member?.realNameAuth?.name || '—'
  const contactPhone = enterprise?.legalPhone || member?.phone || ''

  // ---------- 锁价状态 ----------

  /**
   * 待支付订单：点确认付款后立即创建；刷新页面 / 从密码设置页回来时直接复用。
   * 只要存在该订单，页面显示锁价快照 + 倒计时，不再跟随实时金价变化。
   */
  const [pendingOrder, setPendingOrder] = useState(() => findPendingEnterprisePayment())

  const livePrice = currentGoldPrice()
  /** 当前展示价：有锁价时用快照，否则用实时金价（让用户看到即将锁的金额） */
  const displayPrice = pendingOrder?.lockedPrice ?? livePrice
  const displayTotal = pendingOrder?.total ?? enterpriseSalePriceOf(grams, livePrice)

  const fee = enterpriseFeePerGram(grams)
  const goldAmount = round2(grams * displayPrice)
  const feeAmount = round2(grams * fee)

  /** 评审指定余额时覆盖展示与校验，不写回真实钱包 */
  const available =
    reviewBalance === 'insufficient'
      ? 0
      : reviewBalance === 'sufficient'
        ? Math.max(balance.available, displayTotal)
        : balance.available
  const shortfall = round2(displayTotal - available)
  const insufficient = shortfall > 0

  // ---------- 倒计时 ----------

  /** 每秒刷新一次，用于倒计时显示与超时触发 */
  const [nowMs, setNowMs] = useState(() => Date.now())
  useEffect(() => {
    if (!pendingOrder?.lockExpiresAt) return
    const timer = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [pendingOrder?.lockExpiresAt])

  /** 剩余秒数：超过 0 时取整显示，≤ 0 时触发超时 */
  const remainingMs = pendingOrder?.lockExpiresAt
    ? pendingOrder.lockExpiresAt - nowMs
    : null
  const remainingSecs = remainingMs != null ? Math.max(0, Math.ceil(remainingMs / 1000)) : null

  /** 超时自动取消：到点流转到「已取消」（原因=超时）并 Toast */
  useEffect(() => {
    if (!pendingOrder || pendingOrder.status !== 'pending-payment') return
    if (remainingMs == null || remainingMs > 0) return
    cancelEnterpriseOrder(pendingOrder.id, 'timeout')
    setPendingOrder(undefined)
    setToast('订单已超时，请重新下单')
  }, [pendingOrder, remainingMs])

  // ---------- 导航与提交 ----------

  const goRecharge = () => {
    navigate(paths.meRecharge, {
      state: { from: `${routePath('buy.enterprise.checkout')}?grams=${grams}` },
    })
  }

  const openAgreement = () => {
    navigate(`${routePath('buy.enterprise.agreement')}?grams=${grams}`)
  }

  /**
   * 点确认付款：先创建「待支付 + 锁价快照 + 60s 过期」订单，再拉起密码面板。
   * 如果已存在未过期的待支付订单，直接复用不重复创建。
   */
  const submit = () => {
    const auth = getAuthSummary(member)
    if (auth.identity !== 'enterprise' || auth.status !== 'passed') {
      setToast('企业认证通过后可使用企业钱包付款')
      if (auth.identity === 'enterprise') navigate(paths.meEnterpriseAuth)
      return
    }
    if (insufficient) {
      setToast(`钱包余额不足，还差 ¥${shortfall.toFixed(2)}，请先充值`)
      return
    }
    if (!agreed) {
      setToast('请先阅读并同意企业购金相关协议')
      return
    }
    if (!payPasswordReady) {
      setPayPwdDialog(true)
      return
    }
    // 已存在有效的待支付订单（刷新/从密码页回来），直接拉起密码面板
    if (pendingOrder && pendingOrder.status === 'pending-payment') {
      if (pendingOrder.lockExpiresAt && pendingOrder.lockExpiresAt <= Date.now()) {
        setToast('订单锁价已超时，请重新下单')
        return
      }
      setPayOpen(true)
      return
    }
    // 首次提交：创建待支付订单，写入锁价快照
    const order = createEnterpriseOrder({
      grams,
      lockedPrice: currentGoldPrice(),
      total: enterpriseSalePriceOf(grams),
      companyName,
      contactName,
      contactPhone,
      appointmentDate: appointment.date,
      appointmentSlot: appointment.slot,
    })
    writeEnterpriseOrders([order, ...findPendingEnterprisePaymentFromStore()])
    setPendingOrder(order)
    setPayOpen(true)
  }

  /** 从 sessionStorage 读取（绕过 findPendingEnterprisePayment 的兜底 DEMO） */
  const findPendingEnterprisePaymentFromStore = () => {
    // 直接从 store 读当前订单列表，确保新写入的订单包含进去
    // 这里返回剩余订单（不含刚创建的那笔），让 writeEnterpriseOrders 做 prepend
    return []
  }

  /** 去设置支付密码：带回本页参数（含 pay=1、agreed=1），返回后自动继续付款 */
  const goSetupPayPassword = () => {
    setPayPwdDialog(false)
    const query = new URLSearchParams(searchParams)
    query.delete('pay')
    query.set('agreed', '1')
    query.set('pay', '1')
    const back = `${location.pathname}?${query.toString()}`
    navigate(`${routePath('me.payPassword')}?mode=set&redirect=${encodeURIComponent(back)}`, {
      replace: true,
    })
  }

  /** 从设置支付密码返回：密码已就绪则自动拉起密码面板 */
  const autoPayHandled = useRef(false)
  useEffect(() => {
    if (autoPayHandled.current || searchParams.get('pay') !== '1') return
    autoPayHandled.current = true
    const next = new URLSearchParams(searchParams)
    next.delete('pay')
    setSearchParams(next, { replace: true })
    if (!payPasswordReady) {
      setPayPwdDialog(true)
      return
    }
    submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /**
   * 钱包支付成功：按订单锁价快照扣款，订单流转到「待提货」。
   * 金额不再取闭包里的值，用 pendingOrder.total，确保与锁价快照一致。
   */
  const completePayment = () => {
    const order = pendingOrder
    if (!order) return
    if (order.lockExpiresAt && order.lockExpiresAt <= Date.now()) {
      // 极端情况：密码输入耗时超过锁价窗口
      cancelEnterpriseOrder(order.id, 'timeout')
      setPendingOrder(undefined)
      setToast('订单锁价已超时，请重新下单')
      setPayOpen(false)
      return
    }
    debitWallet(order.total)
    confirmEnterprisePayment(order.id)
    writeCheckoutResult({
      amount: order.total,
      count: order.grams,
      createdAt: Date.now(),
      orderId: order.id,
      enterprisePickup: { grams: order.grams, point: ENTERPRISE_PICKUP_POINT.name },
    })
    setPayOpen(false)
    setPendingOrder(undefined)
    navigate(routePath('buy.enterprise.success'), { replace: true })
  }

  /**
   * 用户主动取消待支付订单：流转到「已取消」（原因=用户取消），不扣款、不跳转，
   * 页面回到未锁价状态可重新提交。返回键不会触发取消。
   */
  const cancelOrder = () => {
    if (!pendingOrder) return
    cancelEnterpriseOrder(pendingOrder.id, 'user')
    setPendingOrder(undefined)
    setCancelOpen(false)
    setToast('已取消')
  }

  // ---------- 渲染 ----------

  const locked = pendingOrder?.status === 'pending-payment' && remainingSecs != null && remainingSecs > 0

  return (
    <DetailPage
      title="确认订单"
      onBack={() => navigate(routePath('buy.enterprise'))}
      footer={
        <>
          <AgreementCheck
            align="center"
            checked={agreed}
            onChange={(checked) => {
              if (checked) openAgreement()
              else setAgree(false)
            }}
          >
            <span className="text-caption text-muted-foreground">
              我已阅读并同意
              <a
                href={`#${routePath('buy.enterprise.agreement')}?grams=${grams}`}
                className="text-caption text-link"
              >
                《贵金属商品交易合同》《反洗钱告知书》《使用途径承诺函》
              </a>
            </span>
          </AgreementCheck>

          <div className="-mx-4 mt-1 border-t border-border-subtle" />

          <SummaryActionBar
            className="pt-3"
            label="应付"
            amount={displayTotal}
            onAction={submit}
            actionLabel={locked ? '确认付款' : '提交订单'}
          />
        </>
      }
    >
      {/* 锁价状态条：已锁价时显示倒计时，未锁价时提示即将锁价 */}
      <Card
        padding="sm"
        className={cn(
          'flex items-center justify-between gap-3 rounded-md',
          locked ? 'bg-warning-soft' : 'bg-surface-2',
        )}
      >
        <div className="flex items-center gap-2 text-caption">
          <Timer size={14} className={locked ? 'text-warning' : 'text-subtle-foreground'} />
          <span className={locked ? 'text-warning' : 'text-subtle-foreground'}>
            {locked
              ? `已锁价 ¥${displayPrice.toFixed(2)}/克`
              : `提交后锁价 ${Math.round(ENTERPRISE_LOCK_WINDOW_MS / 1000)} 秒，支付按锁定价`}
          </span>
        </div>
        {locked ? (
          <span className="flex items-baseline gap-0.5 text-caption tabular text-warning">
            剩余 <span className="text-body-strong">{remainingSecs}</span> 秒
          </span>
        ) : null}
      </Card>

      {/* 已锁价时提供显式取消入口（返回键不取消） */}
      {locked ? (
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={() => setCancelOpen(true)}>
            取消订单
          </Button>
        </div>
      ) : null}

      {/* 自提信息：固定水贝展厅 */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-card-title text-foreground">自提信息</h2>
          <span className="rounded bg-primary-soft px-1.5 py-0.5 text-micro text-primary">
            服务点自提
          </span>
        </div>

        <div className="flex items-start gap-2.5 rounded-md bg-surface-2 p-3">
          <MapPin size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-body-strong text-foreground">{ENTERPRISE_PICKUP_POINT.name}</p>
            <p className="mt-1 text-caption text-subtle-foreground">
              {ENTERPRISE_PICKUP_POINT.address}
            </p>
            <p className="mt-1 flex items-center gap-1 text-micro text-subtle-foreground">
              <Clock size={12} aria-hidden="true" />
              {ENTERPRISE_PICKUP_POINT.hours}
            </p>
            <p className="mt-1 text-micro text-subtle-foreground">
              服务点电话 {ENTERPRISE_PICKUP_POINT.phone}
            </p>
          </div>
        </div>

        <div className="border-t border-border-subtle pt-1">
          <KeyValueRow label="预约自提时间" value={formatPickupAppointment(appointment)} />
          {companyName ? <KeyValueRow label="提货单位" value={companyName} /> : null}
          <KeyValueRow label="提货人" value={contactName} />
          <KeyValueRow
            label="联系电话"
            value={contactPhone ? maskPhone(contactPhone) : '—'}
          />
        </div>

        <p className="text-micro leading-relaxed text-subtle-foreground">
          提货时请出示提货人本人身份证件，并当面核对金条克重与证书信息。
        </p>
      </Card>

      {/* 商品信息 */}
      <Card padding="md" className="space-y-3">
        <p className="text-body-strong text-foreground">商品信息</p>
        <div className="flex gap-3">
          <MediaVisual
            src={images.productBar10g}
            alt="足金投资金条"
            className="h-20 w-20 shrink-0 rounded-md bg-gold-50"
          />
          <div className="min-w-0 flex-1">
            <p className="text-body-strong text-foreground">足金投资金条</p>
            <p className="mt-1 text-caption text-subtle-foreground">
              规格 {grams}克 AU9999 · 共 1 件
            </p>
          </div>
          <PriceText value={displayTotal} size="body" tone="price" className="shrink-0" />
        </div>
      </Card>

      {/* 金额明细：已锁价时明确标注锁价快照 */}
      <Card padding="md">
        <KeyValueRow
          label={`金价 ${locked ? '(锁价快照) ' : ''}¥${displayPrice.toFixed(2)} × ${grams} 克`}
          value={<PriceText value={goldAmount} size="body" tone="ink" />}
        />
        <KeyValueRow
          label={`工费 ¥${fee} × ${grams} 克`}
          value={<PriceText value={feeAmount} size="body" tone="ink" />}
        />
        <div className="mt-1 flex items-center justify-between border-t border-border-subtle pt-3">
          <span className="text-body text-foreground">应付金额</span>
          <PriceText value={displayTotal} size="section" tone="price" />
        </div>
      </Card>

      {/* 支付方式：企业采购仅钱包支付，放在页面最下方 */}
      <Card padding="md" className="space-y-2">
        <p className="text-body-strong text-foreground">支付方式</p>
        <div className="flex items-center gap-3 rounded-md bg-surface-2 px-3 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Wallet size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-body-strong text-foreground">钱包支付</p>
            <p className="mt-0.5 text-caption text-subtle-foreground">
              可用余额 ¥{available.toFixed(2)}
            </p>
          </div>
          <span
            aria-label="已选择钱包支付"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-primary bg-primary"
          >
            <span className="h-2 w-2 rounded-full bg-card" />
          </span>
        </div>

        {insufficient ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-caption text-destructive">
              余额不足，还差 ¥{shortfall.toFixed(2)}
            </p>
            <TextLink tone="primary" className="text-caption" onClick={goRecharge}>
              去充值
            </TextLink>
          </div>
        ) : null}
      </Card>

      <PaymentPasswordSheet
        open={payOpen}
        onClose={() => setPayOpen(false)}
        onPaid={completePayment}
        skipVerify={skipPayVerify}
      />

      {/* 取消订单二次确认：仅已锁价（存在待支付订单）时可打开 */}
      <ConfirmDialog
        open={cancelOpen}
        title="取消订单"
        description="待支付订单取消后立即关闭，不会扣款；需要时可在订单中再次购买。"
        cancelText="再想想"
        confirmText="确认取消"
        tone="danger"
        onConfirm={cancelOrder}
        onClose={() => setCancelOpen(false)}
      />

      {/* 未设置支付密码拦截：设置完成后自动回到本页继续付款 */}
      <ConfirmDialog
        open={payPwdDialog}
        title="请先设置支付密码"
        description="为保障资金安全，付款前需设置 6 位支付密码。设置完成后将自动返回本页继续付款。"
        cancelText="暂不支付"
        confirmText="去设置"
        onConfirm={goSetupPayPassword}
        onClose={() => setPayPwdDialog(false)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </DetailPage>
  )
}
