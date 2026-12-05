import type { ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { DetailPage } from './DetailPage'
import { EmptyState } from './EmptyState'
import { LegalDocument } from './LegalDocument'
import { StepProgress } from './StepProgress'
import { useRouteBack } from '@/hooks/useRouteBack'
import type { WalletOperationBlock } from '@/mocks/walletOpening'

const WALLET_OPENING_STEPS = [
  { key: 'identity', title: '身份确认' },
  { key: 'bank-binding', title: '绑定银行卡' },
  { key: 'signing', title: '签约处理' },
  { key: 'agreement', title: '机构协议' },
  { key: 'face-verifying', title: '人脸识别' },
] as const

export type WalletOpeningStep = (typeof WALLET_OPENING_STEPS)[number]['key']

export function WalletOpeningStepPage({
  title,
  step,
  completedIndices,
  children,
  footer,
  onBack,
}: {
  title: string
  step: WalletOpeningStep
  completedIndices: number[]
  children: ReactNode
  footer?: ReactNode
  onBack?: () => void
}) {
  return (
    <DetailPage
      title={title}
      onBack={onBack}
      stickyBar={
        <StepProgress
          steps={[...WALLET_OPENING_STEPS]}
          currentIndex={WALLET_OPENING_STEPS.findIndex((item) => item.key === step)}
          completedIndices={completedIndices}
        />
      }
      footer={footer}
    >
      {children}
    </DetailPage>
  )
}

export function WalletOperationGate({
  title,
  block,
  onBack,
}: {
  title: string
  block: WalletOperationBlock
  onBack?: () => void
}) {
  const navigate = useNavigate()
  return (
    <DetailPage title={title} onBack={onBack}>
      <EmptyState
        icon={ShieldAlert}
        title={block.title}
        description={block.description}
        className="pt-16"
        action={
          <Button block onClick={() => navigate(block.path)}>
            {block.actionLabel}
          </Button>
        }
      />
    </DetailPage>
  )
}

export function WalletOperationDialog({
  open,
  block,
  onClose,
}: {
  open: boolean
  block: WalletOperationBlock | null
  onClose: () => void
}) {
  const navigate = useNavigate()
  return (
    <ConfirmDialog
      open={open && Boolean(block)}
      title={block?.title ?? '钱包暂不可用'}
      description={block?.description}
      cancelText="取消"
      confirmText={block?.actionLabel ?? '确定'}
      onClose={onClose}
      onConfirm={() => {
        onClose()
        if (block) navigate(block.path)
      }}
    />
  )
}

const WALLET_OPEN_NOTICE = [
  {
    title: '一、服务说明',
    paragraphs: [
      '钱包用于购金支付、充值、提现及售后退款入账。开通前请确认由本人操作，并使用本人实名信息与本人同名储蓄卡。',
    ],
  },
  {
    title: '二、身份与账户核验',
    paragraphs: [
      '开通过程中需核对实名资料、银行卡及银行预留手机号，并完成机构签约与人脸核验。单次核验未通过可按页面提示重试。',
    ],
  },
  {
    title: '三、资金使用',
    paragraphs: [
      '开通成功后，开户银行卡将加入收款账户。充值、提现与钱包支付须遵守页面展示的限额及安全验证要求。',
    ],
  },
  {
    title: '四、信息保护',
    paragraphs: [
      '平台仅在履行客户身份识别、账户开立与资金服务所需范围内处理相关信息，并按适用规则保护个人信息安全。',
    ],
  },
] as const

const WALLET_ACCOUNT_AGREEMENT = [
  {
    title: '一、协议主体与账户用途',
    paragraphs: [
      '本协议适用于本人申请开立的黄金业务资金账户。账户仅限本人使用，用于与平台黄金交易相关的资金收付，不得出租、出借或转让。',
    ],
  },
  {
    title: '二、账户开立与授权',
    paragraphs: [
      '申请人确认所提交的实名资料、银行卡及银行预留手机号真实、准确、有效，并授权机构为开户、签约及身份核验之目的进行必要核验。',
    ],
  },
  {
    title: '三、交易与安全管理',
    paragraphs: [
      '使用余额支付、提现及支付密码服务时，应遵守对应页面规则并妥善保管验证信息。发现账户异常时，应立即通过在线客服申请处理。',
    ],
  },
  {
    title: '四、限制与终止',
    paragraphs: [
      '账户冻结期间可查询余额与明细，主动资金操作将受到限制；既有订单的售后退款不受影响。账户服务终止后，尚未完成的资金事项仍按原业务规则处理。',
    ],
  },
] as const

export function WalletLegalDocument({ kind }: { kind: 'open' | 'account' }) {
  const routeBack = useRouteBack()
  const open = kind === 'open'
  return (
    <DetailPage
      title={open ? '钱包开通须知' : '账户专用协议'}
      footer={
        <Button size="lg" block onClick={routeBack}>
          我已阅读
        </Button>
      }
    >
      <LegalDocument
        title={open ? '钱包开通须知' : '账户专用协议'}
        preamble={
          open
            ? '请在申请开通前仔细阅读以下内容，确认知悉钱包用途、核验要求与资金使用规则。'
            : '请在确认机构协议前仔细阅读本协议，勾选即表示同意按照协议约定开立并使用账户。'
        }
        sections={(open ? WALLET_OPEN_NOTICE : WALLET_ACCOUNT_AGREEMENT).map((section) => ({
          title: section.title,
          paragraphs: [...section.paragraphs],
        }))}
        footer="如有疑问，可通过在线客服咨询。"
      />
    </DetailPage>
  )
}
