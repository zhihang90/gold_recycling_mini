import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { CheckCircle2, Loader2, ScanFace, XCircle } from 'lucide-react'
import { Button, Card, InlineNotice, WalletOpeningStepPage, WalletOperationGate } from '@/components'
import { useReviewState } from '@/lib/useReviewState'
import { readMember } from '@/mocks/member'
import {
  completePersonalWalletOpening,
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  personalWalletOpeningPath,
  usePersonalWalletOpening,
} from '@/mocks/walletOpening'
import { routePath } from '@/routes/paths'

type FaceStage = 'idle' | 'scanning' | 'failed' | 'success'

export function WalletOpenFacePage() {
  const navigate = useNavigate()
  const review = useReviewState('me.wallet.open.face')
  const reviewing = review.reviewMode
  const reviewResult = review.values.result
  const reviewPath = review.reviewPath
  const application = usePersonalWalletOpening(reviewing ? 'face-verifying' : 'auto')
  const [stage, setStage] = useState<FaceStage>('idle')
  const [retried, setRetried] = useState(false)

  useEffect(() => {
    if (stage !== 'scanning') return
    const timer = window.setTimeout(() => {
      if (reviewResult === 'failed' && !retried) {
        setStage('failed')
        return
      }
      try {
        if (!reviewing) completePersonalWalletOpening()
        setStage('success')
        navigate(
          reviewing
            ? reviewPath(`${routePath('me.wallet.open.result')}?rv_wallet=opened`)
            : routePath('me.wallet.open.result'),
          { replace: true },
        )
      } catch {
        setStage('failed')
      }
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [navigate, retried, reviewPath, reviewResult, reviewing, stage])

  const accessBlock = reviewing
    ? null
    : getPersonalWalletOpeningAccessBlock(getWalletViewState(readMember()))
  if (accessBlock) {
    return <WalletOperationGate title="人脸识别" block={accessBlock} />
  }
  if (!reviewing && application.status !== 'face-verifying') {
    return <Navigate to={personalWalletOpeningPath(application.status)} replace />
  }

  const Icon =
    stage === 'scanning'
      ? Loader2
      : stage === 'failed'
        ? XCircle
        : stage === 'success'
          ? CheckCircle2
          : ScanFace

  return (
    <WalletOpeningStepPage
      title="人脸识别"
      step="face-verifying"
      completedIndices={[0, 1, 2, 3]}
      footer={
        stage === 'idle' ? (
          <Button size="lg" block onClick={() => setStage('scanning')}>
            开始人脸识别
          </Button>
        ) : stage === 'failed' ? (
          <Button
            size="lg"
            block
            onClick={() => {
              setRetried(true)
              setStage('scanning')
            }}
          >
            重新识别
          </Button>
        ) : stage === 'scanning' ? (
          <Button size="lg" block loading>
            识别中
          </Button>
        ) : null
      }
    >
      <Card padding="lg" className="flex min-h-80 flex-col items-center justify-center text-center">
        <span
          className={`flex h-28 w-28 items-center justify-center rounded-full ${
            stage === 'failed'
              ? 'bg-destructive/10 text-destructive'
              : stage === 'success'
                ? 'bg-success/10 text-success'
                : 'bg-primary-soft text-primary'
          }`}
        >
          <Icon
            size={56}
            strokeWidth={1.5}
            className={stage === 'scanning' ? 'animate-spin' : undefined}
            aria-hidden="true"
          />
        </span>
        <h2 className="mt-6 text-section text-foreground">
          {stage === 'idle'
            ? '请由本人完成人脸识别'
            : stage === 'scanning'
              ? '正在核验，请勿离开'
              : stage === 'failed'
                ? '本次识别未通过'
                : '人脸核验通过'}
        </h2>
        <p className="mt-2 max-w-64 text-body leading-relaxed text-muted-foreground">
          {stage === 'idle'
            ? '请保持光线充足，正对屏幕，并按提示完成动作。'
            : stage === 'scanning'
              ? '核验结果返回后将自动进入开通结果页。'
              : stage === 'failed'
                ? '单次识别失败不会影响开户申请，请调整光线与角度后重新识别。'
                : '正在确认机构开户结果。'}
        </p>
      </Card>
      <InlineNotice tone="info" title="核验说明">
        人脸信息仅用于本次身份核验。中途退出不会判定开通失败，再次进入可继续办理。
      </InlineNotice>
    </WalletOpeningStepPage>
  )
}
