import {
  AddressPickerSheet,
  AgreementCheck,
  BottomActionBar,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  FormField,
  MediaVisual,
  PageHeader,
  PageShell,
  PaymentPasswordSheet,
  PriceText,
  Stepper,
  SummaryActionBar,
  TextLink,
  Toast,
  WalletOperationDialog,
} from '@/components'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BellRing, ChevronRight, Clock, ShieldCheck, Wallet } from 'lucide-react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { images } from '@/assets/images'

import { useLiveGoldPrice } from '@/hooks/useLiveGoldPrice'

import {
  maskPhone,
  readAddresses,
  readSelectedAddress,
  selectAddress,
  DEFAULT_ADDRESSES,
  type ShippingAddress,
} from '@/mocks/addressBook'
import { readCheckout, type CheckoutEntry, type CheckoutItem } from '@/mocks/checkout'
import { clearCheckout, writeCheckout, writeCheckoutResult } from '@/mocks/checkout'
import {
  clearCheckoutDraft,
  clearCheckoutResume,
  readCheckoutDraft,
  readCheckoutResume,
  writeCheckoutDraft,
  writeCheckoutResume,
} from '@/mocks/checkout'
import { isMemberVerified, readMember } from '@/mocks/member'
import { hasPayPassword } from '@/mocks/payPassword'
import { payWithWallet, useWalletBalance } from '@/mocks/wallet'
import { getWalletOperationBlock, getWalletViewState } from '@/mocks/walletOpening'
import { DEMO_CART, readCart, writeCart } from '@/mocks/cart'
import {
  findProduct,
  repairLine,
  variantsOf,
  type GoldProduct,
  type GoldVariant,
} from '@/mocks/goldShop'
import { useDemoScene } from '@/lib/useDemoScene'
import { useReviewState } from '@/lib/useReviewState'
import {
  createSalesOrder,
  readSalesOrders,
  salesTimeNow,
  updateSalesOrder,
  writeSalesOrders,
} from '@/mocks/salesOrders'
import {
  closePaymentOrders,
  createPaymentOrder,
  finishPaymentOrder,
} from '@/mocks/paymentOrders'
import { orderDetailPath, paths, routePath } from '@/routes/paths'

type PayMethod = 'wechat' | 'alipay' | 'unionpay' | 'wallet'

/** 支付方式图标：前三方渠道用品牌图，钱包用内置图标 */
function PayIcon({ method }: { method: PayMethod }) {
  if (method === 'wallet') {
    return (
      <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
        <Wallet size={14} aria-hidden="true" />
      </span>
    )
  }
  const src =
    method === 'wechat'
      ? images.payWechat
      : method === 'alipay'
        ? images.payAlipay
        : images.payUnionpay
  const alt = method === 'wechat' ? '微信支付' : method === 'alipay' ? '支付宝' : '云闪付'
  return (
    <MediaVisual
      src={src}
      alt={alt}
      className="h-[22px] w-[22px] shrink-0 rounded-sm bg-transparent"
    />
  )
}

const PAY_OPTIONS: { id: PayMethod; label: string }[] = [
  { id: 'wechat', label: '微信支付' },
  { id: 'alipay', label: '支付宝' },
  { id: 'unionpay', label: '云闪付' },
  { id: 'wallet', label: '钱包支付' },
]

/** 《金银制品购买须知》完整条款 */
const NOTICE_PARAGRAPHS: { title?: string; body: ReactNode }[] = [
  {
    body: (
      <>
        根据《移动互联网应用程序信息服务管理规定》，将选择拒绝提供订单，订单支付完成将无法退款的风险提示。
        在您下单购买前请仔细、审慎阅读本须知，下单即视为您已理解并同意本须知全部条款。
      </>
    ),
  },
  {
    title: '1. 订单取消与锁价规则',
    body: (
      <>
        黄金属于贵金属特殊品类，根据国家法律法规、《中华人民共和国民法典》及《中华人民共和国消费者权益保护法》
        相关规定，金银类商品不支持"七天无理由退换货"。订单提交后锁价 1 分钟，1 分钟内可主动取消，
        超时未支付系统将自动取消；支付成功后订单不可取消。如商品存在质量问题，可按售后规则申请处理。
        下单前请您仔细核对商品信息，审慎下单。
      </>
    ),
  },
  {
    title: '2. 金价波动相关规定',
    body: (
      <>
        黄金属于特殊商品，价格随市场实时波动。订单提交后按当时金价与工费锁价 1 分钟，
        超时未支付需重新下单并按新金价计价；支付成功后，后续金价波动不影响本单成交价格，
        平台亦不承担金价波动产生的差额。请您在下单前关注实时金价，审慎下单。
      </>
    ),
  },
  {
    title: '3. 收货与检验要求',
    body: (
      <>
        签收商品时请您当面验收商品及包装，如有破损、掉包、少货等情况，请当场拒收并拍照留证，同时联系商家客服处理。
        签收后如未及时反馈上述问题，视为您已确认商品完好无损，后续出现此类问题商家不予受理。请您在验货后再签收，保护您的合法权益。
      </>
    ),
  },
  {
    title: '4. 证书相关说明',
    body: (
      <>
        黄金商品均附带国家认可机构出具的检验证书（如 NGTC
        国检证书），一物一证，证书编号可通过官方渠道查询。
        如您未收到证书或证书信息与商品不符，请及时联系商家客服。证书为商品保值、售后服务的重要凭证，请妥善保管，遗失补发需支付相应费用。
      </>
    ),
  },
  {
    title: '5. 线下提货规则',
    body: (
      <>
        本商品默认支持线上邮寄配送，部分城市可到店自取。选择到店自取的客户需提前预约，携带本人有效身份证件到指定门店提货。
        提货时请当场检验商品质量，确认无误后签字离开。提货后如无质量问题，不支持退换。
      </>
    ),
  },
  {
    title: '6. 异常订单处理',
    body: (
      <>
        为维护正常交易秩序及平台公平，如发现订单存在异常交易行为（包括但不限于：同一人多账号注册下单、频繁大额交易、
        短期内频繁拒收退货、疑似刷单行为等），经平台核实认定后，平台有权对该类订单采取包括但不限于：订单取消、不予交付、
        限制交易、永久封号等措施，相关解释权归平台所有。
      </>
    ),
  },
  {
    title: '7. 系统异常订单处置',
    body: (
      <>
        如因系统故障、网络延迟、支付异常、数据错误等不可抗力因素，导致出现异常订单（包括但不限于：重复扣款、
        未扣款却显示已支付、已扣款却显示支付失败、订单信息错误等），请您及时联系商家客服说明情况。
        商家将核实后进行相应处理，但处理方式需以商家最终方案为准，请您谅解。
      </>
    ),
  },
  {
    title: '8. 下单人脸识别验证',
    body: (
      <>
        为保障您的账户与交易安全，您在提交订单前需完成一次人脸识别验证。下单时进行的人脸识别，
        需与当前账号的实名认证信息保持一致，验证通过后方可继续提交订单。如当前刷脸人与账号实名信息不一致，
        系统将无法完成下单，请由账号实名认证本人操作。如人脸识别失败或识别超时，可根据页面提示重新识别；
        在识别通过前，无法继续后续购买流程。
      </>
    ),
  },
]

/** 全屏确认订单页（立即购买与购物车结算共用） */
export function BuyCheckoutPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  /** 演示直达：?demo=checkout 用购物车样例渲染，不依赖上一步数据 */
  const demo = useDemoScene() === 'checkout'
  const review = useReviewState('checkout')
  const addressMode = review.values.address ?? 'auto'
  const agreeMode = review.values.agree ?? 'auto'
  const walletMode = review.values.wallet ?? 'auto'
  const payPasswordMode = review.values.payPassword ?? 'auto'
  const reviewActive = addressMode !== 'auto' || agreeMode !== 'auto'
  /** 现场快照：去实名认证前写入，返回时恢复商品数量、地址与表单项 */
  const [resume] = useState(() => (demo ? readCheckoutResume() : null))
  const [demoEntries, setDemoEntries] = useState<CheckoutEntry[]>(() =>
    demo ? (resume?.items.length ? resume.items : DEMO_CART) : [],
  )
  const [address, setAddress] = useState<ShippingAddress | null>(() => {
    if (addressMode === 'none') return null
    if (addressMode === 'have') {
      const list = readAddresses()
      return list.find((item) => item.tag === '默认') ?? list[0] ?? DEFAULT_ADDRESSES[0] ?? null
    }
    if (!demo) return readSelectedAddress()
    const resumed = resume?.addressId
      ? readAddresses().find((item) => item.id === resume.addressId)
      : undefined
    return resumed ?? DEFAULT_ADDRESSES[0] ?? null
  })
  const [addressSheet, setAddressSheet] = useState(false)
  /** 表单草稿：去添加/编辑收货地址后返回，备注、支付方式与协议勾选不丢 */
  const [draft] = useState(() => (demo ? null : readCheckoutDraft()))
  const [note, setNote] = useState(resume?.note ?? draft?.note ?? '')
  const [payMethod, setPayMethod] = useState<PayMethod>(() => {
    const candidate = resume?.payMethod ?? draft?.payMethod
    return PAY_OPTIONS.some((option) => option.id === candidate)
      ? (candidate as PayMethod)
      : 'wechat'
  })
  const [agree, setAgree] = useState(
    () => agreeMode === 'yes' || (agreeMode === 'auto' && (resume?.agree ?? draft?.agree ?? false)),
  )
  const [toast, setToast] = useState<string | null>(null)
  /** 提交前拦截：未实名时弹窗引导先去认证 */
  const [authDialog, setAuthDialog] = useState(false)
  /** 提交前拦截：未设置支付密码时弹窗引导先去设置 */
  const [payPwdDialog, setPayPwdDialog] = useState(false)
  /** 钱包支付独立校验开通与冻结状态，不影响第三方支付 */
  const [walletGateOpen, setWalletGateOpen] = useState(false)
  /** 与「我的钱包」共用实时余额：钱包支付可用性与可用余额展示 */
  const balance = useWalletBalance()
  const walletBlock = getWalletOperationBlock(getWalletViewState(readMember()))
  const walletBlocked = Boolean(walletBlock)
  /** 提交中：按钮转圈并禁用，避免重复创建订单 */
  const [submitting, setSubmitting] = useState(false)
  /** 数量变更后触发重渲染，条目从存储重新读取 */
  const [, setReloadKey] = useState(0)
  const [noticeSheet, setNoticeSheet] = useState(false)
  const [noticeSeconds, setNoticeSeconds] = useState(0)
  const [payOpen, setPayOpen] = useState(false)
  /** 拉起支付前已落单，取消支付时用它进入订单详情 */
  const [payOrderId, setPayOrderId] = useState<string | null>(null)
  /** 本次支付窗口截止时间与支付单：用于弹层倒计时与超时关单 */
  const [payDeadline, setPayDeadline] = useState<number | null>(null)
  const paymentIdRef = useRef<string | null>(null)
  /** 提交后结算数据会清空，保留本地快照供支付密码面板与金额展示继续使用 */
  const [submittedItems, setSubmittedItems] = useState<CheckoutItem[] | null>(null)
  /** 结算页金额随实时金价刷新，提交流程内再写入订单快照 */
  useLiveGoldPrice()

  // 购买须知抽屉：打开后 5 秒倒计时，到 0 按钮自动可点
  useEffect(() => {
    if (!noticeSheet) return
    setNoticeSeconds(5)
    const timer = window.setInterval(() => {
      setNoticeSeconds((s) => {
        if (s <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [noticeSheet])

  // 内层滚动容器 ref：传给 BottomSheet 额外锁住，避免打开期间内层仍可滚
  const innerScrollRef = useRef<HTMLDivElement>(null)

  /**
   * 结算条目只存商品与数量，单价在每次渲染时按实时金价重算，
   * 保证商品金额、商品总价、应付金额跟随金价横幅同步变动。
   */
  const entries = demo ? demoEntries : (readCheckout() ?? [])

  const items = submittedItems ?? toCheckoutItems(entries)

  // 表单草稿：离开本页去添加/编辑地址后返回，重挂载时恢复备注、支付方式与协议勾选
  useEffect(() => {
    if (demo || reviewActive) return
    writeCheckoutDraft({ note, payMethod, agree })
  }, [demo, reviewActive, note, payMethod, agree])

  useEffect(() => {
    // 现场快照只在从实名认证返回的这一次挂载使用，读完即清，避免下次进入带入旧数据
    clearCheckoutResume()
  }, [])

  const total = items.reduce((sum, item) => sum + item.variant.price * item.quantity, 0)
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const shipping = 0 // 免运费
  /** 应付金额：钱包支付按含运费的合计判断余额是否充足 */
  const payable = total + shipping
  /** 评审可强制余额充足 / 不足，不写回真实钱包 */
  const available =
    walletMode === 'insufficient'
      ? 0
      : walletMode === 'sufficient'
        ? Math.max(balance.available, payable)
        : balance.available
  const walletInsufficient = available < payable
  /** 支付密码：评审可强制未设置（引导弹窗）/ 已设置（直接弹密码面板） */
  const payPasswordReady =
    payPasswordMode === 'set'
      ? true
      : payPasswordMode === 'unset'
        ? false
        : hasPayPassword()
  /** 评审「已设置」：直接弹出面板，不再受本地是否存过密码影响 */
  const skipPayVerify = payPasswordMode === 'set'

  // 钱包未开通、开通中、失败、冻结或余额不足时不可选；其它支付方式不受影响
  useEffect(() => {
    if (payMethod === 'wallet' && (walletInsufficient || walletBlocked)) setPayMethod('wechat')
  }, [payMethod, walletBlocked, walletInsufficient])

  const updateQuantity = (variantId: string, value: number) => {
    if (demo) {
      // 演示直达只改内存，不写 checkout / cart
      setDemoEntries((prev) =>
        prev.map((entry) => (entry.variantId === variantId ? { ...entry, quantity: value } : entry)),
      )
      return
    }

    const raw = readCheckout() ?? []
    const next = raw.map((r) => (r.variantId === variantId ? { ...r, quantity: value } : r))
    writeCheckout(next)

    const cart = readCart()
    const cartNext = cart.map((c) => (c.variantId === variantId ? { ...c, quantity: value } : c))
    writeCart(cartNext)

    setReloadKey((k) => k + 1)
  }

  const openAddressSheet = () => setAddressSheet(true)

  /** 去实名认证：先存现场快照，认证完成返回后原样恢复 */
  const goAuth = () => {
    if (demo) {
      writeCheckoutResume({
        items: items.map(({ product, variant, quantity }) => ({
          productId: product.id,
          variantId: variant.id,
          quantity,
        })),
        addressId: address?.id ?? null,
        note,
        payMethod,
        agree,
      })
    }
    setAuthDialog(false)
    // replace 掉弹层压入的历史记录，认证成功后按 redirect 回到本页
    const target = demo ? `${paths.checkout}?demo=checkout` : paths.checkout
    navigate(`${paths.meAuth}?redirect=${encodeURIComponent(target)}`, { replace: true })
  }

  /** 提交即创建待支付订单，再拉起支付密码面板 */
  const submit = () => {
    // 必须先实名认证：未实名时弹窗引导，认证完成返回后才能继续提交
    if (!isMemberVerified(readMember())) {
      setAuthDialog(true)
      return
    }
    if (!address) {
      setToast('请先选择收货地址')
      return
    }
    if (!agree) {
      setToast('请先同意《金银制品购买须知》')
      return
    }
    if (payMethod === 'wallet' && walletBlock) {
      setWalletGateOpen(true)
      return
    }
    if (payMethod === 'wallet' && walletInsufficient) {
      setToast('钱包余额不足，请选择其他支付方式')
      return
    }
    // 未设置支付密码：先引导设置，设置完成后回到本页自动拉起付款
    if (!payPasswordReady) {
      setPayPwdDialog(true)
      return
    }

    // 提交中：按钮转圈并禁用，避免重复创建订单
    setSubmitting(true)
    // 结算数据随后会清空，先固定本单商品快照，避免页面因 items 为空跳回购物车
    setSubmittedItems(items)

    window.setTimeout(() => {
      const order = createSalesOrder({
        address,
        note,
        payMethod,
        lines: items.map(({ product, variant, quantity }) => ({
          productId: product.id,
          variantId: variant.id,
          spec: variant.label,
          quantity,
          price: variant.price,
        })),
      })
      writeSalesOrders([order, ...readSalesOrders()])

      // 订单已承接商品明细，清掉购物车与结算数据，避免重复下单
      const raw = readCheckout()
      if (raw) {
        const variantIds = new Set(raw.map((r) => r.variantId))
        writeCart(readCart().filter((item) => !variantIds.has(item.variantId)))
      }
      clearCheckout()
      // 订单已提交：清空表单草稿，避免下次结算带出上一次的备注与勾选
      clearCheckoutDraft()

      setSubmitting(false)
      setPayOrderId(order.id)
      setPayDeadline(order.payDeadline ?? null)
      // 每次发起支付生成一张支付单，失败/取消后重试会再生成新单
      const payment = createPaymentOrder(order.id, payMethod, payable)
      paymentIdRef.current = payment?.id ?? null
      setPayOpen(true)
    }, 500)
  }

  /** 支付成功：订单转为待发货，钱包支付同步扣款，写入结果快照后进入支付成功页 */
  const completePayment = () => {
    if (payOrderId) {
      if (paymentIdRef.current) finishPaymentOrder(paymentIdRef.current, 'success')
      updateSalesOrder(payOrderId, {
        status: 'pending-shipment',
        paidAt: salesTimeNow(),
        payDeadline: undefined,
      })
      if (payMethod === 'wallet') payWithWallet(payable, payOrderId)
    }
    paymentIdRef.current = null
    setPayDeadline(null)
    writeCheckoutResult({ amount: payable, count, createdAt: Date.now() })
    setPayOpen(false)
    // 成功页是独立路由：replace 掉确认订单，返回时不会回到已清空的结算页
    navigate(paths.checkoutSuccess, { replace: true })
  }

  /** 支付超时：关闭支付单并把订单收敛为已取消 */
  const expirePayment = () => {
    if (!payOrderId) return
    // readSalesOrders 会按 deadline 自动收敛过期订单并落盘
    readSalesOrders()
    updateSalesOrder(payOrderId, {
      status: 'cancelled',
      cancelReason: 'timeout',
      cancelledAt: salesTimeNow(),
      payDeadline: undefined,
    })
    closePaymentOrders(payOrderId)
    paymentIdRef.current = null
    setPayDeadline(null)
    setPayOpen(false)
    setToast('支付超时，订单已取消')
  }

  /** 取消支付：关闭本次支付尝试，订单保留待支付，进入详情页可继续支付 */
  const cancelPayment = () => {
    setPayOpen(false)
    if (payOrderId) {
      closePaymentOrders(payOrderId)
      paymentIdRef.current = null
      setPayDeadline(null)
      navigate(orderDetailPath(payOrderId), {
        replace: true,
        state: { fromCheckout: true },
      })
    }
  }

  /** 去设置支付密码：带回本页路径（含 pay=1），设置完成返回后自动继续付款 */
  const goSetupPayPassword = () => {
    setPayPwdDialog(false)
    const query = new URLSearchParams(location.search)
    query.set('pay', '1')
    const back = `${location.pathname}?${query.toString()}`
    const target = `${routePath('me.payPassword')}?mode=set&redirect=${encodeURIComponent(back)}`
    navigate(target, { replace: true })
  }

  /** 从设置支付密码返回：密码已就绪则自动重新发起提交并拉起密码面板 */
  const autoPayHandled = useRef(false)
  useEffect(() => {
    if (autoPayHandled.current || searchParams.get('pay') !== '1') return
    autoPayHandled.current = true
    // 去掉 pay 参数，避免刷新时重复下单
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

  // 结算依赖购物车/立即购买写入的商品快照；没有商品说明未经过结算入口，直接回购物车
  if (items.length === 0) return <Navigate to={paths.cart} replace />

  return (
    <PageShell padded={false} className="relative h-full overflow-hidden box-border">
      <PageHeader title="确认订单" />

      {/* 滚动容器：flex + min-h-0 让子项不会撑爆，overflow-y-auto 成为唯一滚动源
          底部 pb-32 给 absolute 定位的 BottomActionBar（含协议行）预留空间，避免内容被遮挡 */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          ref={innerScrollRef}
          className="hide-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-32"
        >
          <div className="mb-3 flex items-center gap-1.5 rounded-md bg-surface-2 px-3 py-2 text-caption text-muted-foreground">
            <Clock size={14} className="shrink-0 text-primary" aria-hidden="true" />
            提交订单后锁价 1 分钟，超时需按新金价重新下单
          </div>

          {/* 收货地址 */}
          <Card padding="none" className="overflow-hidden">
            <button
              type="button"
              onClick={openAddressSheet}
              className="block w-full p-4 text-left transition active:bg-surface-2"
            >
              {address ? (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-body-strong text-foreground">{address.name}</span>
                      <span className="text-body text-muted-foreground">
                        {maskPhone(address.phone)}
                      </span>
                      {address.tag ? (
                        <span className="rounded bg-gold-100 px-1.5 py-0.5 text-micro text-gold-800">
                          {/* ui-allow: 地址标签 */}
                          {address.tag}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-caption text-subtle-foreground">
                      {address.region} {address.place}
                      {address.doorNo ? ` ${address.doorNo}` : ''}
                    </p>
                  </div>
                  <ChevronRight size={18} className="mt-1 shrink-0 text-muted-foreground" />
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-body text-subtle-foreground">
                    <span>请选择收货地址</span>
                    <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-micro text-destructive">
                      {/* ui-allow: 必填标记 */}
                      必填
                    </span>
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
                </div>
              )}
            </button>
          </Card>

          {/* 保障说明（商品卡片上方） */}
          <div className="mt-3 flex items-center gap-1.5 rounded-md bg-gold-50 px-3 py-2 text-caption text-gold-800">
            <ShieldCheck size={14} className="shrink-0" />
            顺丰保价 · 一物一证 · 不支持 7 天无理由
          </div>

          {/* 商品列表 */}
          <Card padding="md" className="mt-3">
            <div className="space-y-3">
              {items.map(({ product, variant, quantity }) => (
                <CheckoutRow
                  key={variant.id}
                  product={product}
                  variant={variant}
                  quantity={quantity}
                  onQuantityChange={(value) => updateQuantity(variant.id, value)}
                />
              ))}
            </div>
          </Card>

          {/* 配送方式 */}
          <div className="mt-3">
            <Row label="配送" value="顺丰速运" />
          </div>

          {/* 备注 */}
          <FormField
            label="备注"
            value={note}
            onChange={setNote}
            inline
            bare
            placeholder="选填，200字以内"
            maxLength={200}
            className="mt-3"
          />

          {/* 金额明细 */}
          <Card padding="md" className="mt-3">
            <AmountRow label="商品总价" value={total} />
            <AmountRow label="运费" value={shipping} />
            <div className="mt-2 flex items-center justify-between border-t border-border-subtle pt-2">
              <span className="text-body text-foreground">应付金额</span>
              <PriceText value={total + shipping} size="section" tone="price" />
            </div>
          </Card>

          {/* 选择支付方式 */}
          <Card padding="md" className="mt-3">
            <p className="mb-3 text-body-strong text-foreground">选择支付方式</p>
            <div className="space-y-1">
              {PAY_OPTIONS.map((opt) => {
                const selected = payMethod === opt.id
                // 钱包状态拦截提供处理入口；余额不足仅在钱包可用时置灰
                const disabled = opt.id === 'wallet' && !walletBlock && walletInsufficient
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (opt.id === 'wallet' && walletBlock) {
                        setWalletGateOpen(true)
                        return
                      }
                      setPayMethod(opt.id)
                    }}
                    aria-pressed={selected}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition ${
                      disabled ? 'opacity-50' : 'active:bg-surface-2'
                    }`}
                  >
                    <PayIcon method={opt.id} />
                    <span className="flex-1">
                      <span className="block text-body text-foreground">{opt.label}</span>
                      {opt.id === 'wallet' ? (
                        <span
                          className={`block text-micro ${
                            walletBlock || walletInsufficient ? 'text-destructive' : 'text-subtle-foreground'
                          }`}
                        >
                          {walletBlock
                            ? walletBlock.title
                            : walletInsufficient
                              ? `余额不足（可用 ¥${available.toFixed(2)}）`
                              : `可用余额 ¥${available.toFixed(2)}`}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected ? 'border-gold-700 bg-gold-700' : 'border-icon-muted bg-card'
                      }`}
                    >
                      {selected ? <span className="h-2 w-2 rounded-full bg-card" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </Card>

          {/* 购买须知改为随吸底栏常驻 */}
        </div>
      </div>

      {/* 吸底操作栏：absolute 贴 PageShell 底部，永远可见，不跟随任何滚动 */}
      <BottomActionBar className="absolute bottom-0 left-0 right-0">
        <AgreementCheck
          align="center"
          checked={agree}
          onChange={() => {
            setNoticeSheet(true)
          }}
        >
          <span className="text-caption text-muted-foreground">
            我已阅读并同意
            <TextLink
              onClick={() => {
                setNoticeSheet(true)
              }}
              inline
              className="text-caption text-link"
            >
              《金银制品购买须知》
            </TextLink>
          </span>
        </AgreementCheck>

        {/* 协议与金额区之间的分割线，通栏铺满吸底栏 */}
        <div className="-mx-4 mt-1 border-t border-border-subtle" />

        <SummaryActionBar
          className="pt-3"
          label="合计"
          amount={total + shipping}
          onAction={submit}
          actionLabel="提交订单"
          actionLoading={submitting}
        />
      </BottomActionBar>

      {/* 地址选择抽屉—— disablePortal 就地渲染 */}
      <AddressPickerSheet
        open={addressSheet}
        onClose={() => setAddressSheet(false)}
        addresses={readAddresses()}
        selectedId={address?.id ?? null}
        onSelect={(item) => {
          selectAddress(item.id)
          setAddress(item)
          setAddressSheet(false)
        }}
        onAdd={() => navigate(paths.ship.addressForm)}
        extraScrollLocks={[innerScrollRef]}
        disablePortal
      />

      {/* 购买须知抽屉（5 秒倒计时后可同意） */}
      <BottomSheet
        open={noticeSheet}
        onClose={() => setNoticeSheet(false)}
        title="金银制品购买须知"
        disablePortal
        extraScrollLocks={[innerScrollRef]}
        footer={
          <Button
            block
            disabled={noticeSeconds > 0}
            onClick={() => {
              setAgree(true)
              setNoticeSheet(false)
            }}
          >
            {noticeSeconds > 0 ? `${noticeSeconds} 秒后可同意` : '同意'}
          </Button>
        }
      >
        <div className="space-y-4">
          <p className="text-caption text-subtle-foreground">
            根据《移动互联网应用程序信息服务管理规定》，将选择拒绝提供订单，订单支付完成将无法退款的风险提示。
            在您下单购买前请仔细、审慎阅读本须知，下单即视为您已理解并同意本须知全部条款。
          </p>

          {NOTICE_PARAGRAPHS.map((p, i) => (
            <div key={i}>
              {p.title ? (
                <h3 className="mb-1 text-body-strong text-foreground">{p.title}</h3>
              ) : null}
              <p className="text-caption leading-relaxed text-subtle-foreground">{p.body}</p>
            </div>
          ))}

          <div className="rounded-md bg-gold-50 p-3">
            <p className="text-caption leading-relaxed text-gold-800">
              <span className="font-medium">温馨提示：</span>
              请您在下单购买前仔细、审慎阅读本须知，下单即视为您已理解并同意本须知全部条款。
            </p>
          </div>
        </div>
      </BottomSheet>

      <PaymentPasswordSheet
        open={payOpen}
        onClose={cancelPayment}
        onPaid={completePayment}
        skipVerify={skipPayVerify}
        deadline={payDeadline ?? undefined}
        onExpired={expirePayment}
      />

      {/* 未实名拦截：先认证再下单 */}
      <ConfirmDialog
        open={authDialog}
        icon={
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft">
            <BellRing size={26} className="text-primary" aria-hidden="true" />
          </span>
        }
        title="请先完成实名认证"
        cancelText="取消认证"
        confirmText="去认证"
        onConfirm={goAuth}
        onClose={() => setAuthDialog(false)}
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

      <WalletOperationDialog
        open={walletGateOpen}
        block={walletBlock}
        onClose={() => setWalletGateOpen(false)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </PageShell>
  )
}

/** 把轻量条目还原成完整商品对象，无法匹配的条目直接丢弃 */
function toCheckoutItems(entries: CheckoutEntry[]): CheckoutItem[] {
  const result: CheckoutItem[] = []
  for (const raw of entries) {
    const entry = repairLine({
      productId: raw.productId,
      variantId: raw.variantId,
      spec: '',
      quantity: raw.quantity,
    })
    const product = findProduct(entry.productId)
    if (!product) continue
    const variant = variantsOf(product).find((v) => v.id === entry.variantId)
    if (!variant) continue
    result.push({ product, variant, quantity: entry.quantity })
  }
  return result
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-body text-foreground">{label}</span>
      <span className={`text-body ${muted ? 'text-muted-foreground' : 'text-foreground'}`}>
        {value}
      </span>
    </div>
  )
}

function AmountRow({ label, value, prefix }: { label: string; value: number; prefix?: string }) {
  if (prefix) {
    return (
      <div className="flex items-center justify-between py-0.5">
        <span className="text-body text-muted-foreground">{label}</span>
        <span className="text-body text-foreground tabular">
          {prefix}
          {Math.abs(value).toFixed(2)}
        </span>
      </div>
    )
  }
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-body text-muted-foreground">{label}</span>
      <PriceText value={value} size="body" tone="ink" />
    </div>
  )
}

function CheckoutRow({
  product,
  variant,
  quantity,
  onQuantityChange,
}: {
  product: GoldProduct
  variant: GoldVariant
  quantity: number
  onQuantityChange: (value: number) => void
}) {
  return (
    <div className="flex gap-3 border-b border-border-subtle pb-3 last:border-0 last:pb-0">
      <MediaVisual
        src={product.image}
        alt={product.name}
        className="h-20 w-20 shrink-0 rounded-md bg-gold-50"
      />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-body-strong text-foreground">{product.name}</p>
        <p className="mt-1 text-caption text-subtle-foreground">标称金重 {variant.label}</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <PriceText value={variant.price} size="body" tone="price" />
          <Stepper
            size="sm"
            value={quantity}
            max={Math.min(20, variant.stock)}
            onChange={onQuantityChange}
          />
        </div>
      </div>
    </div>
  )
}
