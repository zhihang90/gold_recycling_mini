import { useState } from 'react'
import { Clock, MapPin, Wallet } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { images } from '@/assets/images'
import {
  AgreementCheck,
  Badge,
  Card,
  DetailPage,
  KeyValueRow,
  MediaVisual,
  PaymentPasswordSheet,
  PhotoUploader,
  PriceText,
  SummaryActionBar,
  TextLink,
  Toast,
} from '@/components'
import { useLiveGoldPrice } from '@/hooks/useLiveGoldPrice'
import { round2 } from '@/lib/money'
import { writeCheckoutResult } from '@/mocks/checkout'
import {
  createEnterpriseOrder,
  readEnterpriseOrders,
  writeEnterpriseOrders,
} from '@/mocks/enterpriseOrders'
import {
  clearEnterpriseEntrustFiles,
  readEnterpriseEntrustFiles,
  writeEnterpriseEntrustFiles,
} from '@/mocks/enterpriseEntrust'
import { ENTERPRISE_PICKUP_POINT } from '@/mocks/enterprisePickup'
import { maskPhone } from '@/mocks/addressBook'
import { readMember } from '@/mocks/member'
import { enterpriseFeePerGram, enterpriseSalePriceOf } from '@/mocks/pricing'
import { debitWallet, useWalletBalance } from '@/mocks/wallet'
import { paths, routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/** 企业购金起购与步进：与买金页保持同一口径 */
const MIN_GRAMS = 100
const GRAM_STEP = 100

/** 两份委托书模板：放在 public 下，运行时直接下载 docx */
const ENTRUST_DOCUMENTS = [
  {
    key: 'trading' as const,
    title: '授权代表交易委托书',
    href: `${import.meta.env.BASE_URL}company_contract/authorized-trading-entrustment.docx`,
    fileName: '授权代表交易委托书.docx',
  },
  {
    key: 'signing' as const,
    title: '授权代表签署文件委托书',
    href: `${import.meta.env.BASE_URL}company_contract/authorized-signing-entrustment.docx`,
    fileName: '授权代表签署文件委托书.docx',
  },
]

/**
 * 企业买金确认订单：服务点自提 + 仅钱包支付。
 * 与个人确认订单（收货地址 + 微信/支付宝/云闪付）完全分开，
 * 不复用 /checkout，避免企业采购链路出现邮寄与第三方支付选项。
 */
export function BuyEnterpriseCheckoutPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  /** 协议阅读页确认后返回时带上 agreed，回填勾选态 */
  const [agree, setAgree] = useState(
    () => Boolean((location.state as { agreed?: boolean } | null)?.agreed),
  )
  const [payOpen, setPayOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  /** 两份委托书扫描件：去协议页再返回时从内存恢复 */
  const [trading, setTrading] = useState(() => readEnterpriseEntrustFiles().trading)
  const [signing, setSigning] = useState(() => readEnterpriseEntrustFiles().signing)
  /** 与买金页、我的钱包共用同一份余额，充值后回到本页实时更新 */
  const balance = useWalletBalance()
  const review = useReviewState('buy.enterprise.checkout')
  const reviewBalance = review.values.balance ?? 'auto'
  /** 订阅实时金价：页面金额随报价刷新 */
  const livePrice = useLiveGoldPrice()

  // 克重只接受 100 克的整数倍；参数非法时回落到起购克重
  const gramsParam = Number.parseInt(searchParams.get('grams') ?? '', 10)
  const grams =
    Number.isInteger(gramsParam) && gramsParam >= MIN_GRAMS && gramsParam % GRAM_STEP === 0
      ? gramsParam
      : MIN_GRAMS

  const fee = enterpriseFeePerGram(grams)
  const goldAmount = round2(grams * livePrice)
  const feeAmount = round2(grams * fee)
  const total = enterpriseSalePriceOf(grams, livePrice)
  /** 评审指定余额时覆盖展示与校验，不写回真实钱包 */
  const available =
    reviewBalance === 'insufficient'
      ? 0
      : reviewBalance === 'sufficient'
        ? Math.max(balance.available, total)
        : balance.available
  const shortfall = round2(total - available)
  const insufficient = shortfall > 0

  // 提货人取企业主体信息（法人），个人身份直达时回落到登录信息
  const member = readMember()
  const enterprise = member?.enterpriseKyc?.baseInfo
  const companyName = enterprise?.companyName
  const contactName = enterprise?.legalName || member?.realNameAuth?.name || '—'
  const contactPhone = enterprise?.legalPhone || member?.phone || ''

  const goRecharge = () => {
    navigate(paths.meRecharge, {
      state: { from: `${routePath('buy.enterprise.checkout')}?grams=${grams}` },
    })
  }

  const openAgreement = () => {
    navigate(`${routePath('buy.enterprise.agreement')}?grams=${grams}`)
  }

  const changeTrading = (next: string[]) => {
    setTrading(next)
    writeEnterpriseEntrustFiles({ trading: next, signing })
  }

  const changeSigning = (next: string[]) => {
    setSigning(next)
    writeEnterpriseEntrustFiles({ trading, signing: next })
  }

  const submit = () => {
    if (insufficient) {
      setToast(`钱包余额不足，还差 ${shortfall.toFixed(2)} 元，请先充值`)
      return
    }
    if (!agree) {
      setToast('请先阅读并同意企业购金相关协议')
      return
    }
    if (trading.length === 0) {
      setToast('请上传《授权代表交易委托书》扫描件')
      return
    }
    if (signing.length === 0) {
      setToast('请上传《授权代表签署文件委托书》扫描件')
      return
    }
    setPayOpen(true)
  }

  /** 钱包支付成功：扣减余额，落一笔待提货企业订单后进入企业专属成功页 */
  const completePayment = () => {
    debitWallet(total)
    const order = createEnterpriseOrder({
      grams,
      total,
      companyName,
      contactName,
      contactPhone,
    })
    writeEnterpriseOrders([order, ...readEnterpriseOrders()])
    writeCheckoutResult({
      amount: total,
      count: grams,
      createdAt: Date.now(),
      orderId: order.id,
      enterprisePickup: { grams, point: ENTERPRISE_PICKUP_POINT.name },
    })
    clearEnterpriseEntrustFiles()
    setPayOpen(false)
    navigate(routePath('buy.enterprise.success'), { replace: true })
  }

  return (
    <DetailPage
      title="确认订单"
      onBack={() => navigate(routePath('buy.enterprise'))}
      footer={
        <>
          <AgreementCheck
            align="center"
            checked={agree}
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
            amount={total}
            onAction={submit}
            actionLabel="确认付款"
          />
        </>
      }
    >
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
          <PriceText value={total} size="body" tone="price" className="shrink-0" />
        </div>
      </Card>

      {/* 金额明细 */}
      <Card padding="md">
        <KeyValueRow
          label={`金价 ¥${livePrice.toLocaleString('zh-CN')} × ${grams} 克`}
          value={<PriceText value={goldAmount} size="body" tone="ink" />}
        />
        <KeyValueRow
          label={`工费 ¥${fee} × ${grams} 克`}
          value={<PriceText value={feeAmount} size="body" tone="ink" />}
        />
        <div className="mt-1 flex items-center justify-between border-t border-border-subtle pt-3">
          <span className="text-body text-foreground">应付金额</span>
          <PriceText value={total} size="section" tone="price" />
        </div>
      </Card>

      {/* 签署文件：模板下载 + 扫描件上传，两份都必填 */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="text-card-title text-foreground">签署文件</h2>
          <Badge tone="primary">必填</Badge>
        </div>
        <p className="text-caption text-subtle-foreground">
          请下载模板完成签字并盖章后，上传清晰的扫描件
        </p>
        <div className="grid grid-cols-2 gap-3">
          {ENTRUST_DOCUMENTS.map((doc) => (
            <EntrustUpload
              key={doc.key}
              doc={doc}
              value={doc.key === 'trading' ? trading : signing}
              onChange={doc.key === 'trading' ? changeTrading : changeSigning}
            />
          ))}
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
        amount={total}
        channel="钱包支付"
        onClose={() => setPayOpen(false)}
        onPaid={completePayment}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </DetailPage>
  )
}

/** 单份委托书：模板下载 + 一张已签署扫描件 */
function EntrustUpload({
  doc,
  value,
  onChange,
}: {
  doc: (typeof ENTRUST_DOCUMENTS)[number]
  value: string[]
  onChange: (next: string[]) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <PhotoUploader
        value={value}
        onChange={onChange}
        max={1}
        columns={1}
        aspect="wide"
        addLabel="上传扫描件"
        note="JPG/PNG"
        showCount={false}
      />
      <div>
        <p className="text-body-strong leading-snug text-foreground">{doc.title}</p>
        <a
          href={doc.href}
          download={doc.fileName}
          className="mt-1 inline-block text-caption text-link transition active:opacity-60"
        >
          下载模板
        </a>
      </div>
    </div>
  )
}
