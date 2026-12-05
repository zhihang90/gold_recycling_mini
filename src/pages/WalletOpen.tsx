import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowDownToLine, ArrowUpFromLine, ShieldCheck, Wallet } from 'lucide-react'
import {
  AgreementCheck,
  Button,
  Card,
  DetailPage,
  TextLink,
  WalletOperationGate,
} from '@/components'
import { readMember } from '@/mocks/member'
import { useReviewState } from '@/lib/useReviewState'
import {
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  personalWalletOpeningPath,
  startPersonalWalletOpening,
  usePersonalWalletOpening,
} from '@/mocks/walletOpening'
import { routePath } from '@/routes/paths'

const FEATURES = [
  { icon: Wallet, title: '余额购金', description: '开通后可用于个人买金订单支付' },
  { icon: ArrowDownToLine, title: '充值入账', description: '本人同名银行卡转账后计入余额' },
  { icon: ArrowUpFromLine, title: '余额提现', description: '余额可提现至本人收款账户' },
] as const

export function WalletOpenPage() {
  const navigate = useNavigate()
  const [agreed, setAgreed] = useState(false)
  const review = useReviewState('me.wallet.open')
  const reviewWallet = review.values.wallet ?? 'auto'
  const reviewing = reviewWallet !== 'auto'
  const application = usePersonalWalletOpening(reviewWallet)
  const wallet = getWalletViewState(readMember())
  const accessBlock = getPersonalWalletOpeningAccessBlock(wallet)

  if (accessBlock) {
    return <WalletOperationGate title="开通钱包" block={accessBlock} />
  }
  if (application.status !== 'unopened') {
    return <Navigate to={personalWalletOpeningPath(application.status, reviewWallet)} replace />
  }

  return (
    <DetailPage
      title="开通钱包"
      footer={
        <Button
          size="lg"
          block
          disabled={!agreed}
          onClick={() => {
            if (!reviewing) startPersonalWalletOpening()
            navigate(personalWalletOpeningPath('identity', reviewing ? 'identity' : 'auto'))
          }}
        >
          个人开通
        </Button>
      }
    >
      <Card padding="lg" className="bg-gradient-to-br from-gold-50 to-card">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Wallet size={24} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-section text-foreground">黄金资金，集中管理</h1>
        <p className="mt-2 text-body leading-relaxed text-muted-foreground">
          完成本人身份与银行卡核验后，即可使用余额购金、充值、提现及售后退款入账服务。
        </p>
      </Card>

      <Card padding="md">
        <h2 className="text-card-title text-foreground">钱包用途</h2>
        <div className="mt-3 space-y-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3">
              <Icon size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-body-strong text-foreground">{title}</p>
                <p className="mt-0.5 text-caption text-subtle-foreground">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card padding="md">
        <div className="flex items-start gap-2">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
          <p className="text-caption leading-relaxed text-muted-foreground">
            实名通过仅代表具备开通资格。请在网络稳定、光线充足的环境下，由本人完成后续核验。
          </p>
        </div>
        <AgreementCheck checked={agreed} onChange={setAgreed} className="mt-3">
          <span className="text-caption text-muted-foreground">
            我已阅读并知悉
            <a href={`#${routePath('me.wallet.open.notice')}`} className="text-link">
              《钱包开通须知》
            </a>
          </span>
        </AgreementCheck>
        <div className="mt-2 flex items-center justify-between gap-3 pl-8 text-caption">
          <TextLink tone="link" onClick={() => navigate(routePath('me.wallet.open.notice'))}>
            查看开通须知
          </TextLink>
          <TextLink tone="link" onClick={() => navigate(routePath('me.wallet.open.accountAgreement'))}>
            查看账户专用协议
          </TextLink>
        </div>
      </Card>
    </DetailPage>
  )
}
