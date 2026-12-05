import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, ScanFace } from 'lucide-react'

import { Button, DetailPage, WalletOperationGate } from '@/components'
import { cn } from '@/lib/utils'
import { readMember } from '@/mocks/member'
import { getWalletOperationBlock, getWalletViewState } from '@/mocks/walletOpening'
import { markPayPasswordFaceVerified } from '@/mocks/payPassword'
import { routePath } from '@/routes/paths'

const STEPS = ['正对屏幕', '张张嘴', '点点头'] as const

/** 修改/重置支付密码前的人脸识别（演示：约 3 秒自动通过） */
export function PayPasswordFacePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  /** 识别通过后回到设置页；默认按修改流程回到个人中心 */
  const redirect = searchParams.get('redirect') ?? routePath('me.profile')
  const [stage, setStage] = useState<'scanning' | 'success'>('scanning')
  const [step, setStep] = useState(0)
  const walletBlock = getWalletOperationBlock(getWalletViewState(readMember()))
  const walletBlocked = Boolean(walletBlock)

  useEffect(() => {
    if (walletBlocked) return
    const timers: number[] = []
    const at = (fn: () => void, delay: number) => timers.push(window.setTimeout(fn, delay))
    at(() => setStep(1), 900)
    at(() => setStep(2), 1900)
    at(() => {
      markPayPasswordFaceVerified()
      setStage('success')
    }, 3000)
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [walletBlocked])

  const next = () => {
    const query = new URLSearchParams({ mode: 'change', redirect })
    navigate(`${routePath('me.payPassword')}?${query.toString()}`, { replace: true })
  }

  if (walletBlock) {
    return <WalletOperationGate title="人脸识别" block={walletBlock} />
  }

  return (
    <DetailPage
      title="人脸识别"
      onBack={() => navigate(-1)}
      footer={
        stage === 'success' ? (
          <Button size="lg" block onClick={next}>
            下一步：设置支付密码
          </Button>
        ) : null
      }
    >
      <div className="flex items-center justify-between text-caption text-subtle-foreground">
        <span>身份核验</span>
        <span>{stage === 'success' ? '人脸核验完成' : '活体检测中'}</span>
      </div>

      <div className="relative mx-auto mt-2 aspect-3/4 w-full max-w-72 overflow-hidden rounded-lg bg-ink-900">
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className={cn(
              'flex h-56 w-44 items-center justify-center rounded-full border-2 border-dashed border-paper/50',
              stage === 'scanning' && 'animate-pulse',
            )}
          >
            <ScanFace size={64} strokeWidth={1.2} className="text-paper/40" aria-hidden="true" />
          </div>
        </div>

        {stage === 'scanning' ? (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-900 via-ink-900/85 to-transparent px-4 pt-12 pb-6 text-center">
            <p className="text-body-strong text-paper">
              {step === 0 ? '请将面部置于框内' : `请${STEPS[step]}`}
            </p>
            <p className="mt-1 text-caption text-paper/70">保持光线充足，面部不要离开识别框</p>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary">
              <Check size={30} className="text-primary-foreground" aria-hidden="true" />
            </span>
            <p className="text-body-strong text-paper">识别成功</p>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-center gap-8">
        {STEPS.map((label, index) => (
          <div key={label} className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full text-caption',
                index <= step || stage === 'success'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface-2 text-subtle-foreground',
              )}
            >
              {index < step || stage === 'success' ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                index + 1
              )}
            </span>
            <span className="text-caption text-subtle-foreground">{label}</span>
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-caption text-subtle-foreground">
        人脸信息仅用于本次身份核验，不会保存。
      </p>
    </DetailPage>
  )
}
