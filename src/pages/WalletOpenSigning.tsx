import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { CheckCircle2, MessageSquareText } from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  InlineNotice,
  KeyValueRow,
  Toast,
  WalletOpeningStepPage,
  WalletOperationGate,
} from '@/components'
import { maskPhone } from '@/mocks/addressBook'
import { maskCardNo } from '@/mocks/bankAccounts'
import { readMember } from '@/mocks/member'
import {
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  personalWalletOpeningPath,
  renewWalletSignLink,
  usePersonalWalletOpening,
} from '@/mocks/walletOpening'
import { useReviewState } from '@/lib/useReviewState'
import { routePath } from '@/routes/paths'

export function WalletOpenSigningPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.wallet.open.signing')
  const reviewWallet = review.values.wallet ?? 'auto'
  const reviewing = reviewWallet !== 'auto'
  const application = usePersonalWalletOpening(reviewWallet)
  const [refreshed, setRefreshed] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const bank = application.bank
  const expired =
    !refreshed && (review.values.link === 'expired' || Boolean(application.signLinkExpired))
  const accessBlock = getPersonalWalletOpeningAccessBlock(getWalletViewState(readMember()))

  if (accessBlock) {
    return <WalletOperationGate title="签约处理" block={accessBlock} />
  }
  if (application.status !== 'signing') {
    return <Navigate to={personalWalletOpeningPath(application.status, reviewWallet)} replace />
  }
  if (!bank) {
    return (
      <WalletOpeningStepPage title="签约处理" step="signing" completedIndices={[0, 1]}>
        <EmptyState
          title="请先完成绑卡"
          description="提交银行卡与银行预留手机号后，机构将发送签约通知。"
          action={<Button onClick={() => navigate(routePath('me.wallet.open.bank'))}>去绑卡</Button>}
        />
      </WalletOpeningStepPage>
    )
  }

  return (
    <WalletOpeningStepPage
      title="签约处理"
      step="signing"
      completedIndices={[0, 1]}
      footer={
        <div className="space-y-2">
          <Button
            size="lg"
            block
            onClick={() => {
              if (expired) {
                setToast('签约链接已失效，请重新获取后再继续')
                return
              }
              navigate(
                reviewing
                  ? `${routePath('me.wallet.open.agreement')}?rv_wallet=signing`
                  : routePath('me.wallet.open.agreement'),
              )
            }}
          >
            继续
          </Button>
          <Button
            variant="secondary"
            block
            onClick={() => {
              if (!reviewing) renewWalletSignLink()
              setRefreshed(true)
              setToast('签约链接已重新获取，请查收短信')
            }}
          >
            重新获取签约链接
          </Button>
        </div>
      }
    >
      <Card padding="lg" className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
          <MessageSquareText size={28} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-section text-foreground">开户申请已提交</h2>
        <p className="mt-2 text-body leading-relaxed text-muted-foreground">
          签约短信已发送至银行预留手机号 {maskPhone(bank.reservedPhone)}，请按短信提示完成机构签约。
        </p>
      </Card>

      <Card padding="md">
        <KeyValueRow label="申请编号" value={application.applicationId ?? '待生成'} />
        <KeyValueRow label="开户银行卡" value={`${bank.bank} ${maskCardNo(bank.cardNo)}`} />
        <KeyValueRow
          label="签约链接"
          value={expired ? '已失效' : `剩余有效期 ${Math.ceil((application.signRemainingSeconds ?? 900) / 60)} 分钟`}
        />
      </Card>

      {expired ? (
        <InlineNotice tone="warning" title="签约链接已失效">
          链接失效不会影响开户申请。请重新获取签约链接后继续，已填写的银行卡资料无需重复提交。
        </InlineNotice>
      ) : (
        <InlineNotice tone="success" title="等待短信签约">
          完成短信签约后返回本页点击「继续」。未收到短信或链接失效时可重新获取。
        </InlineNotice>
      )}

      <div className="flex items-center justify-center gap-2 text-caption text-subtle-foreground">
        <CheckCircle2 size={14} aria-hidden="true" />
        中途退出后可从钱包入口继续办理
      </div>
      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </WalletOpeningStepPage>
  )
}
