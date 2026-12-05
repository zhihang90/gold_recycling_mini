import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  AgreementCheck,
  Button,
  Card,
  EmptyState,
  KeyValueRow,
  WalletOpeningStepPage,
  WalletOperationGate,
} from '@/components'
import { maskPhone } from '@/mocks/addressBook'
import { maskCardNo } from '@/mocks/bankAccounts'
import { readMember } from '@/mocks/member'
import { useReviewState } from '@/lib/useReviewState'
import {
  confirmWalletAgreement,
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  maskWalletId,
  maskWalletName,
  personalWalletOpeningPath,
  saveWalletAgreementAcceptance,
  usePersonalWalletOpening,
} from '@/mocks/walletOpening'
import { routePath } from '@/routes/paths'

export function WalletOpenAgreementPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.wallet.open.agreement')
  const reviewWallet = review.values.wallet ?? 'auto'
  const reviewing = reviewWallet !== 'auto'
  const application = usePersonalWalletOpening(reviewWallet)
  const auth = readMember()?.realNameAuth
  const bank = application.bank
  const [agreed, setAgreed] = useState(Boolean(application.accountAgreementAccepted))
  const [error, setError] = useState<string | undefined>()
  const accessBlock = getPersonalWalletOpeningAccessBlock(getWalletViewState(readMember()))

  if (accessBlock) {
    return <WalletOperationGate title="机构协议确认" block={accessBlock} />
  }
  if (application.status !== 'signing') {
    return <Navigate to={personalWalletOpeningPath(application.status, reviewWallet)} replace />
  }
  if (!bank) {
    return (
      <WalletOpeningStepPage title="机构协议确认" step="agreement" completedIndices={[0, 1, 2]}>
        <EmptyState
          title="开户资料尚未完整"
          description="请先完成银行卡绑定与签约处理。"
          action={<Button onClick={() => navigate(routePath('me.wallet.open.bank'))}>返回绑卡</Button>}
        />
      </WalletOpeningStepPage>
    )
  }

  return (
    <WalletOpeningStepPage
      title="机构协议确认"
      step="agreement"
      completedIndices={[0, 1, 2]}
      footer={
        <Button
          size="lg"
          block
          onClick={() => {
            if (!agreed) {
              setError('请阅读并勾选账户专用协议')
              return
            }
            if (!reviewing) confirmWalletAgreement()
            navigate(
              reviewing
                ? `${routePath('me.wallet.open.face')}?rv_wallet=face-verifying`
                : routePath('me.wallet.open.face'),
            )
          }}
        >
          下一步
        </Button>
      }
    >
      <Card padding="md">
        <h2 className="text-card-title text-foreground">开户要素</h2>
        <p className="mt-1 text-caption text-subtle-foreground">请核对以下脱敏资料</p>
        <div className="mt-3 divide-y divide-border-subtle">
          <KeyValueRow label="开户人" value={maskWalletName(auth?.name ?? '')} />
          <KeyValueRow label="证件号码" value={maskWalletId(auth?.idNo ?? '')} />
          <KeyValueRow label="开户银行" value={`${bank.bank}${bank.branch}`} />
          <KeyValueRow label="银行卡号" value={maskCardNo(bank.cardNo)} />
          <KeyValueRow label="预留手机号" value={maskPhone(bank.reservedPhone)} />
        </div>
      </Card>

      <Card padding="md">
        <AgreementCheck
          checked={agreed}
          error={error}
          onChange={(checked) => {
            setAgreed(checked)
            setError(undefined)
            if (!reviewing) saveWalletAgreementAcceptance(checked)
          }}
        >
          <span className="text-body text-muted-foreground">
            我已阅读并同意
            <a href={`#${routePath('me.wallet.open.accountAgreement')}`} className="text-link">
              《账户专用协议》
            </a>
            ，确认由本人申请开立账户。
          </span>
        </AgreementCheck>
      </Card>
    </WalletOpeningStepPage>
  )
}
