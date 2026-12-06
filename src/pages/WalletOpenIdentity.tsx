import { Navigate, useNavigate } from 'react-router-dom'
import { Button, Card, InlineNotice, KeyValueRow, WalletOpeningStepPage, WalletOperationGate } from '@/components'
import { readMember } from '@/mocks/member'
import { useReviewState } from '@/lib/useReviewState'
import {
  REVIEW_WALLET_REAL_NAME,
  confirmWalletIdentity,
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  maskWalletId,
  maskWalletName,
  personalWalletOpeningPath,
  usePersonalWalletOpening,
} from '@/mocks/walletOpening'

export function WalletOpenIdentityPage() {
  const navigate = useNavigate()
  const member = readMember()
  const review = useReviewState('me.wallet.open.identity')
  const reviewing = review.reviewMode
  const auth = member?.realNameAuth ?? (reviewing ? REVIEW_WALLET_REAL_NAME : undefined)
  const application = usePersonalWalletOpening(reviewing ? 'identity' : 'auto')
  const accessBlock = reviewing
    ? null
    : getPersonalWalletOpeningAccessBlock(getWalletViewState(member))

  if (accessBlock) {
    return <WalletOperationGate title="身份信息确认" block={accessBlock} />
  }
  if (!reviewing && application.status !== 'identity') {
    return <Navigate to={personalWalletOpeningPath(application.status)} replace />
  }

  return (
    <WalletOpeningStepPage
      title="身份信息确认"
      step="identity"
      completedIndices={[]}
      footer={
        <Button
          size="lg"
          block
          disabled={!auth?.verifiedAt}
          onClick={() => {
            if (!reviewing) confirmWalletIdentity()
            navigate(review.reviewPath(personalWalletOpeningPath('bank-binding')))
          }}
        >
          下一步
        </Button>
      }
    >
      <Card padding="md">
        <h2 className="text-card-title text-foreground">本人实名资料</h2>
        <p className="mt-1 text-caption text-subtle-foreground">以下资料仅用于本次钱包开户核验</p>
        <div className="mt-3 divide-y divide-border-subtle">
          <KeyValueRow label="姓名" value={maskWalletName(auth?.name ?? '')} />
          <KeyValueRow label="身份证号" value={maskWalletId(auth?.idNo ?? '')} />
          <KeyValueRow label="证件影像" value={auth?.idFront?.length ? '人像面、国徽面已提交' : '已核验'} />
          <KeyValueRow label="实名结果" value="已通过" />
        </div>
      </Card>
      <InlineNotice tone="info" title="资料不可在此修改">
        实名资料由个人实名认证同步。如信息有误，请通过在线客服咨询处理方式。
      </InlineNotice>
    </WalletOpeningStepPage>
  )
}
