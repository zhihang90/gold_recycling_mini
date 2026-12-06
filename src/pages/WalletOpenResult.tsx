import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Clock3, XCircle } from 'lucide-react'
import { Button, DetailPage, EmptyState, InlineNotice, WalletOperationGate } from '@/components'
import { useReviewState } from '@/lib/useReviewState'
import { readMember } from '@/mocks/member'
import {
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  personalWalletOpeningPath,
  restartPersonalWalletOpening,
  type PersonalWalletOpeningStatus,
} from '@/mocks/walletOpening'
import { routePath } from '@/routes/paths'

export function WalletOpenResultPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.wallet.open.result')
  const reviewing = review.reviewMode
  const reviewWallet = review.values.wallet ?? 'auto'
  const effectiveReviewWallet = reviewing && reviewWallet === 'auto' ? 'opened' : reviewWallet
  const member = readMember()
  const wallet = getWalletViewState(member, effectiveReviewWallet)
  const accessBlock = reviewing ? null : getPersonalWalletOpeningAccessBlock(wallet)
  const status = wallet.detailStatus as PersonalWalletOpeningStatus
  const frozen = status === 'opened' && wallet.usageStatus === 'frozen'

  if (accessBlock) {
    return <WalletOperationGate title="开通结果" block={accessBlock} />
  }

  const view =
    status === 'opened'
      ? {
          icon: CheckCircle2,
          title: '钱包开通成功',
          description: '钱包功能已开放，开户银行卡已加入个人收款账户。可前往钱包查看余额并管理资金。',
          action: '进入钱包',
        }
      : status === 'failed'
        ? {
            icon: XCircle,
            title: '钱包开通失败',
            description:
              wallet.application?.failureReason ?? '机构核验未通过，请核对开户资料后重新申请。',
            action: '重新申请',
          }
        : status === 'unopened'
          ? {
              icon: Clock3,
              title: '钱包尚未开通',
              description: '完成身份确认、银行卡绑定、签约与人脸核验后即可使用钱包。',
              action: '去开通',
            }
          : {
              icon: Clock3,
              title: '钱包开通中',
              description: '当前申请仍在办理，已完成的资料与申请进度均已保留。',
              action: '继续办理',
            }

  const act = () => {
    if (status === 'opened') {
      const walletState = effectiveReviewWallet === 'frozen' ? 'frozen' : 'opened'
      const path = reviewing
        ? `${routePath('me.wallet')}?rv_wallet=${walletState}`
        : personalWalletOpeningPath('opened')
      navigate(review.reviewPath(path), {
        state: { from: routePath('me'), walletReview: effectiveReviewWallet },
      })
      return
    }
    if (status === 'failed') {
      if (!reviewing) restartPersonalWalletOpening()
      navigate(review.reviewPath(personalWalletOpeningPath('identity')))
      return
    }
    navigate(review.reviewPath(personalWalletOpeningPath(status)))
  }

  return (
    <DetailPage title="开通结果">
      {frozen ? (
        <InlineNotice tone="warning" title="钱包当前处于冻结状态">
          开通结果仍为成功。可查看余额与明细，主动资金操作暂不可用，已有订单售后退款仍可入账。
        </InlineNotice>
      ) : null}
      <EmptyState
        icon={view.icon}
        title={view.title}
        description={view.description}
        className="pt-16"
        action={
          <Button size="lg" block onClick={act}>
            {view.action}
          </Button>
        }
      />
    </DetailPage>
  )
}
