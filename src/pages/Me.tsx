import {
  TabPage,
  Badge,
  Card,
  Button,
  PriceSubscribeSheet,
  ProfileCard,
  QuickActionGrid,
} from '@/components'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  Bell,
  CircleChevronRight,
  CreditCard,
  ReceiptText,
  Headphones,
  MapPin,
  MessageSquare,
  ScanLine,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'

import { useLiveGoldPrice } from '@/hooks/useLiveGoldPrice'
import { round2 } from '@/lib/money'
import { holdingsOverview } from '@/mocks/holdings'
import { maskPhone } from '@/mocks/addressBook'
import {
  getAuthSummary,
  readMember,
  readMemberLevel,
  readNickname,
  type Member,
} from '@/mocks/member'
import { readPriceSubscription } from '@/mocks/market'
import { useWalletBalance } from '@/mocks/wallet'
import {
  getWalletViewState,
  walletEntryPath,
  walletStatusLabel,
} from '@/mocks/walletOpening'
import { useReviewState } from '@/lib/useReviewState'
import { useIdentity } from '@/lib/features'
import { messageUnreadCount, useMessageReadState } from '@/mocks/messages'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

/** 评审「已登录」但本地没有登录态时使用的演示账户 */
const REVIEW_MEMBER: Member = {
  phone: '13800138000',
  loginAt: 1,
  realNameAuth: { name: '张三', idNo: '440300199001011234', verifiedAt: 1 },
  customerType: 'individual',
}

/**
 * 我的页面：头部账户卡 + 消息卡 + 业务与服务合并卡 + 关于我们入口。
 * 订单不在卡片里展示每个状态，只给「买金订单」入口行，
 * 点进订单中心后再按状态筛选。
 */
export function MeScreen({
  stateId = 'me',
  enterprise = false,
}: {
  stateId?: string
  enterprise?: boolean
}) {
  const navigate = useNavigate()
  const [storedMember] = useState(() => readMember())
  const [subscription, setSubscription] = useState(() => readPriceSubscription())
  const [alertOpen, setAlertOpen] = useState(false)
  const review = useReviewState(stateId)
  const accountMode = review.values.account ?? 'auto'
  const verifyMode = review.values.verify ?? 'auto'
  const walletReview = review.values.wallet ?? 'auto'
  const walletBalance = useWalletBalance()

  /** 评审开关只覆盖展示分支，不改写本地登录数据 */
  const member =
    accountMode === 'guest'
      ? null
      : accountMode === 'member'
        ? (storedMember ?? REVIEW_MEMBER)
        : storedMember

  const state = useMessageReadState()
  const unread = messageUnreadCount(state)
  const goLogin = () => navigate(paths.login, { state: loginRedirectState() })
  /** 钱包入口读取独立开通状态；企业评审状态只覆盖原认证映射，不创建开户申请。 */
  const memberForWallet: Member | null = member
    ? verifyMode === 'personal'
      ? {
          ...member,
          customerType: 'individual',
          realNameAuth: member.realNameAuth ?? REVIEW_MEMBER.realNameAuth!,
        }
      : enterprise && verifyMode === 'enterprise'
        ? { ...member, customerType: 'enterprise', kycStatus: 'passed' }
        : enterprise && verifyMode === 'rejected'
          ? { ...member, customerType: 'enterprise', kycStatus: 'rejected' }
          : enterprise && verifyMode === 'draft'
            ? { ...member, customerType: 'enterprise', kycStatus: 'draft' }
            : member
    : null
  let wallet = getWalletViewState(memberForWallet, walletReview)
  if (enterprise && verifyMode === 'none') {
    wallet = {
      ...wallet,
      identity: 'enterprise',
      verified: false,
      displayStatus: 'unopened',
      detailStatus: 'unstarted',
    }
  }
  const openWallet = () => {
    const target =
      enterprise && (verifyMode === 'none' || verifyMode === 'draft' || verifyMode === 'rejected')
        ? `${routePath('me.enterprise.base-info')}${verifyMode === 'rejected' ? '?reject=1' : ''}`
        : walletEntryPath(wallet)
    const shouldCarryReview = wallet.identity === 'individual' && walletReview !== 'auto'
    const reviewQuery = shouldCarryReview
      ? `${target.includes('?') ? '&' : '?'}rv_wallet=${encodeURIComponent(walletReview)}`
      : ''
    navigate(`${target}${reviewQuery}`, {
      state: {
        from: enterprise ? routePath('me.enterpriseHome') : paths.me,
        walletReview,
      },
    })
  }
  const level = readMemberLevel()
  /** 一个账号只有个人或企业一种身份，徽标统一取认证摘要 */
  const authSummary = getAuthSummary(member)
  const authLabel =
    verifyMode === 'personal'
      ? '个人已实名'
      : verifyMode === 'enterprise'
        ? '企业已认证'
        : verifyMode === 'draft'
          ? '认证中'
          : verifyMode === 'rejected'
            ? '已驳回'
            : verifyMode === 'none' || authSummary.identity === 'none'
              ? '未实名'
              : authSummary.status === 'draft' || authSummary.status === 'in-progress'
                ? '认证中'
                : authSummary.label
  const authVerified =
    verifyMode === 'personal' ||
    verifyMode === 'enterprise' ||
    (verifyMode === 'auto' && authSummary.status === 'passed')
  const authInProgress =
    verifyMode === 'draft' ||
    (verifyMode === 'auto' &&
      authSummary.identity !== 'none' &&
      !authVerified &&
      authSummary.status !== 'rejected')
  /** 实名认证行按状态直达：企业「我的」固定走企业认证，个人「我的」按账号身份分支 */
  const openAuth = () => {
    if (enterprise) {
      if (verifyMode === 'enterprise') return navigate(paths.meEnterpriseAuthDetail)
      if (verifyMode === 'draft' || verifyMode === 'rejected' || verifyMode === 'none') {
        return navigate(paths.meEnterpriseAuth)
      }
      return navigate(
        authSummary.status === 'passed' ? paths.meEnterpriseAuthDetail : paths.meEnterpriseAuth,
      )
    }
    if (verifyMode === 'personal') return navigate(paths.meAuthDetail)
    if (verifyMode === 'enterprise') return navigate(paths.meEnterpriseAuthDetail)
    if (verifyMode === 'rejected') return navigate(paths.meEnterpriseAuthDetail)
    if (verifyMode === 'draft') return navigate(paths.meAuthType)
    if (verifyMode === 'none' || authSummary.identity === 'none') return navigate(paths.meAuthType)
    if (authSummary.identity === 'individual') {
      return navigate(authSummary.status === 'passed' ? paths.meAuthDetail : paths.meAuth)
    }
    return navigate(
      authSummary.status === 'passed' ? paths.meEnterpriseAuthDetail : paths.meEnterpriseAuth,
    )
  }
  /** 提货核销为门店工具，仅企业账号展示入口 */
  const isEnterpriseAccount =
    enterprise || member?.customerType === 'enterprise' || verifyMode === 'enterprise'

  /** 资产概览：仅登录态展示，点击卡片进入「我的资产」 */
  const livePrice = useLiveGoldPrice()
  const overview = holdingsOverview()
  const estValue = round2(overview.grams * livePrice)

  return (
    <TabPage contentClassName={member ? 'pt-0' : undefined}>
      {member ? (
        <Card
          padding="md"
          className="-mx-4 rounded-none bg-gradient-to-br from-gold-800 to-gold-900 text-gold-50 shadow-none ring-0 transition active:brightness-95"
        >
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate(paths.meProfile)}
              className="flex min-w-0 items-center gap-3 text-left"
            >
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-800">
                <UserRound size={30} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-section text-gold-50">{readNickname(member)}</p>
                <p className="mt-1 text-body text-gold-50/80 tabular">{maskPhone(member.phone)}</p>
              </div>
            </button>

            {/* 会员等级标签：已认证显示等级，未认证统一显示待认证 */}
            <button
              type="button"
              onClick={authVerified ? () => navigate(paths.meMemberLevel) : openAuth}
              className="mt-1 shrink-0 rounded-full bg-gold-50/10 px-2.5 py-1 text-caption text-gold-50 ring-1 ring-gold-50/25 transition active:bg-gold-50/20"
            >
              {authVerified ? level.name : '待认证'}
            </button>
          </div>
        </Card>
      ) : (
        <ProfileCard title="登录 / 注册" icon={UserRound} onClick={goLogin} />
      )}

      {/* 资产概览：个人实名后展示主动开通入口；企业各认证阶段均可回到原认证进度 */}
      {member && (authVerified || enterprise) ? (
        <div className="-mx-4 -mt-4 grid grid-cols-3 border-b border-border-subtle bg-card text-center">
          <button
            type="button"
            onClick={openWallet}
            className="px-2 py-3 transition active:bg-surface-2"
          >
            <p className="text-body-strong tabular text-foreground">
              {(wallet.displayStatus === 'opened' ? walletBalance.available : 0).toFixed(2)}
            </p>
            <p className="mt-0.5 text-micro text-subtle-foreground">
              余额(元) · {walletStatusLabel(wallet)}
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate(paths.meGold)}
            className="px-2 py-3 transition active:bg-surface-2"
          >
            <p className="text-body-strong tabular text-foreground">{overview.grams}克</p>
            <p className="mt-0.5 text-micro text-subtle-foreground">实物黄金</p>
          </button>
          <button
            type="button"
            onClick={() => navigate(paths.meGold)}
            className="px-2 py-3 transition active:bg-surface-2"
          >
            <p className="text-body-strong tabular text-gold-700">{estValue.toFixed(2)}</p>
            <p className="mt-0.5 text-micro text-subtle-foreground">预估总价(元)</p>
          </button>
        </div>
      ) : null}

      {/* 消息中心 + 金价涨跌提醒 */}
      <Card padding="none" className="overflow-hidden">
        <button
          type="button"
          onClick={member ? () => navigate(paths.messages) : goLogin}
          className="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-surface-2"
        >
          <MessageSquare size={20} className="shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-body text-foreground">我的消息</p>
          </div>
          {member ? (
            <span className="shrink-0 text-caption text-subtle-foreground">
              {unread > 0 ? `${unread}条未读` : '暂无未读'}
            </span>
          ) : null}
          <CircleChevronRight size={16} className="shrink-0 text-icon-muted" />
        </button>
        <div className="border-t border-border-subtle" />
        <button
          type="button"
          onClick={member ? () => setAlertOpen(true) : goLogin}
          className="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-surface-2"
        >
          <Bell size={20} className="shrink-0 text-price" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-body text-foreground">金价涨跌提醒</p>
          </div>
          {member ? (
            <Badge tone={subscription ? 'success' : 'muted'} className="shrink-0">
              {subscription ? '已订阅' : '未订阅'}
            </Badge>
          ) : null}
          <CircleChevronRight size={16} className="shrink-0 text-icon-muted" />
        </button>
      </Card>

      {/* 业务入口（订单 + 账户工具） */}
      <Card padding="none" className="overflow-hidden">
        {authVerified ? (
          <>
            <EntryRow
              icon={Wallet}
              iconTone="primary"
              title="我的订单"
              onClick={
                member
                  ? () => navigate(enterprise ? routePath('orders.enterprise') : paths.orders)
                  : goLogin
              }
            />
            <div className="border-t border-border-subtle" />
          </>
        ) : null}
        <EntryRow
          icon={ShieldCheck}
          iconTone="primary"
          title={enterprise ? '企业认证' : '实名认证'}
          trailing={
            member ? (
              authVerified ? (
                <Badge tone="gold">{authLabel}</Badge>
              ) : authInProgress ? (
                <Badge tone="primary">{authLabel}</Badge>
              ) : (
                <Badge tone="danger">{authLabel}</Badge>
              )
            ) : null
          }
          onClick={member ? openAuth : goLogin}
        />
        <div className="border-t border-border-subtle" />
        <EntryRow
          icon={MapPin}
          iconTone="price"
          title="寄件地址"
          onClick={member ? () => navigate(paths.ship.addresses) : goLogin}
        />
        <div className="border-t border-border-subtle" />
        <EntryRow
          icon={CreditCard}
          iconTone="success"
          title="收款账户"
          onClick={
            member
              ? () => navigate(enterprise ? paths.meEnterpriseAccount : paths.meAccounts)
              : goLogin
          }
        />
        <div className="border-t border-border-subtle" />
        <EntryRow
          icon={ReceiptText}
          iconTone="info"
          title="发票管理"
          onClick={member ? () => navigate(routePath('me.invoices')) : goLogin}
        />
      </Card>

      {/* 提货核销：门店工具，仅企业账号展示 */}
      {isEnterpriseAccount ? (
        <Card padding="none" className="overflow-hidden">
          <EntryRow
            icon={ScanLine}
            iconTone="success"
            title="提货核销"
            onClick={() => navigate(routePath('me.pickupVerify'))}
          />
        </Card>
      ) : null}

      {/* 常用服务：图标网格，无圆圈底色 */}
      <Card padding="md">
        <h2 className="mb-2 text-card-title text-foreground">常用服务</h2>
        <QuickActionGrid
          columns={4}
          separateLast={false}
          items={[
            {
              key: 'service',
              label: '在线客服',
              icon: Headphones,
              onClick: () => navigate(routePath('support.home')),
            },
            {
              key: 'about',
              label: '关于我们',
              icon: BadgeCheck,
              onClick: () => navigate(paths.meAbout),
            },
          ]}
        />
      </Card>

      {/* 金价涨跌提醒：复用行情页的订阅弹框组件 */}
      <PriceSubscribeSheet
        open={alertOpen}
        onClose={() => setAlertOpen(false)}
        onChanged={() => setSubscription(readPriceSubscription())}
      />
    </TabPage>
  )
}

/** 卡片内统一的「图标 + 标题 + 右侧附加信息 + 右箭头」入口行；图标直接用语义色前景，无圆圈背景。 */
type Tone = 'primary' | 'price' | 'success' | 'gold' | 'info'
const TONE_FG: Record<Tone, string> = {
  primary: 'text-primary',
  price: 'text-price',
  success: 'text-success',
  gold: 'text-gold-700',
  info: 'text-info',
}

function EntryRow({
  icon: Icon,
  iconTone,
  title,
  trailing,
  onClick,
}: {
  icon: typeof Wallet
  iconTone: Tone
  title: string
  trailing?: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-surface-2"
    >
      <Icon size={20} className={`shrink-0 ${TONE_FG[iconTone]}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-body text-foreground">{title}</p>
      </div>
      {trailing}
      <CircleChevronRight size={16} className="shrink-0 text-icon-muted" />
    </button>
  )
}

/** 个人「我的」：企业账号误入时切到企业我的 */
export function MePage() {
  const identity = useIdentity()
  if (identity === 'enterprise') return <Navigate to={routePath('me.enterpriseHome')} replace />
  return <MeScreen />
}
