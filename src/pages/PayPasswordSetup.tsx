import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, ShieldAlert } from 'lucide-react'

import { Button, Card, DetailPage, PayPasswordKeypad, WalletOperationGate } from '@/components'
import { useReviewState } from '@/lib/useReviewState'
import { getAuthSummary, readMember } from '@/mocks/member'
import { getWalletOperationBlock, getWalletViewState } from '@/mocks/walletOpening'
import {
  clearPayPasswordFaceVerified,
  hasPayPassword,
  isPayPasswordFaceVerified,
  savePayPassword,
} from '@/mocks/payPassword'
import { paths, routePath } from '@/routes/paths'

/** 支付密码设置/修改：两次输入校验；修改必须先通过人脸识别 */
export function PayPasswordSetupPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectParam = searchParams.get('redirect')
  const redirect = redirectParam?.startsWith('/') ? redirectParam : paths.meProfile

  const review = useReviewState('me.payPassword')
  const reviewAuth = review.values.auth ?? 'auto'
  const reviewMode = review.values.mode ?? 'auto'
  const reviewResult = review.values.result ?? 'auto'

  const authenticated =
    reviewAuth === 'unverified'
      ? false
      : reviewAuth === 'verified'
        ? true
        : getAuthSummary(readMember()).status === 'passed'
  const walletBlock = getWalletOperationBlock(getWalletViewState(readMember()))
  /** 真实状态快照：已有密码时一律按「修改」处理，保存后不翻转标题 */
  const [realChanging] = useState(
    () => hasPayPassword() || searchParams.get('mode') === 'change',
  )
  /** 评审可覆盖设置 / 修改两种模式 */
  const changing = reviewMode === 'change' ? true : reviewMode === 'set' ? false : realChanging
  const [realFaceVerified] = useState(() => !realChanging || isPayPasswordFaceVerified())
  /** 修改模式必须已通过人脸；评审切到修改时直接视为已通过 */
  const faceVerified = reviewMode === 'change' ? true : realFaceVerified

  const [step, setStep] = useState<'enter' | 'confirm' | 'done'>('enter')

  // 评审面板切换「已完成」时直接预览完成页，切回后回到输入态
  useEffect(() => {
    setStep((current) => (reviewResult === 'done' ? 'done' : current === 'done' ? 'enter' : current))
  }, [reviewResult])
  const [first, setFirst] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | undefined>()

  // 修改密码未经过人脸（或已过期）：带回跳地址去人脸识别
  useEffect(() => {
    if (!authenticated || walletBlock || !changing || faceVerified || step === 'done') return
    const query = new URLSearchParams({
      mode: 'change',
      redirect: `${routePath('me.payPassword')}?mode=change&redirect=${encodeURIComponent(redirect)}`,
    })
    navigate(`${routePath('me.payPasswordFace')}?${query.toString()}`, { replace: true })
  }, [authenticated, changing, faceVerified, navigate, redirect, step, walletBlock])

  const handleEnter = (value: string) => {
    setFirst(value)
    setError(undefined)
    if (value.length === 6) {
      window.setTimeout(() => {
        setStep('confirm')
        setConfirm('')
      }, 160)
    }
  }

  const handleConfirm = (value: string) => {
    setConfirm(value)
    setError(undefined)
    if (value.length !== 6) return
    if (value !== first) {
      setError('两次输入的密码不一致，请重新设置')
      setFirst('')
      setConfirm('')
      setStep('enter')
      return
    }
    savePayPassword(value)
    clearPayPasswordFaceVerified()
    setStep('done')
  }

  if (authenticated && walletBlock) {
    return <WalletOperationGate title="支付密码" block={walletBlock} />
  }

  if (!authenticated) {
    const identity = getAuthSummary(readMember()).identity
    const goAuth = () => {
      if (identity === 'enterprise') navigate(paths.meEnterpriseAuth)
      else if (identity === 'individual') navigate(paths.meAuth)
      else navigate(paths.meAuthType)
    }
    return (
      <DetailPage title="支付密码" onBack={() => navigate(-1)} contentClassName="space-y-3">
        <Card className="flex flex-col items-center gap-3 px-4 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
            <ShieldAlert size={24} className="text-warning" aria-hidden="true" />
          </span>
          <p className="text-body-strong text-foreground">需先完成认证</p>
          <p className="text-caption text-muted-foreground">
            个人实名通过后可申请开通钱包，企业认证通过即开通企业钱包；钱包开通成功且未冻结时可设置支付密码。
          </p>
          <Button block onClick={goAuth}>
            去认证
          </Button>
        </Card>
      </DetailPage>
    )
  }

  if (step === 'done') {
    return (
      <DetailPage title={changing ? '修改支付密码' : '设置支付密码'} onBack={() => navigate(redirect, { replace: true })}>
        <div className="flex flex-col items-center gap-3 px-4 pt-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
            <CheckCircle2 size={34} className="text-success" aria-hidden="true" />
          </span>
          <p className="text-section text-foreground">
            {changing ? '支付密码已修改' : '支付密码已设置'}
          </p>
          <p className="text-caption text-muted-foreground">
            支付密码用于余额支付、提现等场景，请妥善保管。
          </p>
        </div>
        <div className="mt-8">
          <Button size="lg" block onClick={() => navigate(redirect, { replace: true })}>
            完成
          </Button>
        </div>
      </DetailPage>
    )
  }

  return (
    <DetailPage
      title={changing ? '修改支付密码' : '设置支付密码'}
      onBack={() => navigate(-1)}
      padded={false}
      contentClassName="flex flex-col p-0"
    >
      <PayPasswordKeypad
        variant="dock"
        label={step === 'enter' ? '请输入6位支付密码' : '请再次输入支付密码'}
        {...(step === 'enter'
          ? { value: first, onChange: handleEnter }
          : { value: confirm, onChange: handleConfirm })}
        error={error}
      />
    </DetailPage>
  )
}
