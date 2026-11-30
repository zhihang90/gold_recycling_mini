import type { ReactNode } from 'react'
import { DetailPage } from './DetailPage'
import { StepProgress } from './StepProgress'

const PERSONAL_KYC_STEPS = [
  { key: 'info', title: '实名信息' },
  { key: 'face', title: '人脸识别' },
  { key: 'esign', title: '电子签名' },
  { key: 'complete', title: '认证完成' },
] as const

type PersonalKycStepKey = (typeof PERSONAL_KYC_STEPS)[number]['key']

/** 个人实名步骤页骨架：与企业认证共用 StepProgress，业务状态由各页面维护。 */
export function PersonalKycStepPage({
  title = '实名认证',
  step,
  completedIndices,
  children,
  footer,
  onBack,
}: {
  title?: string
  step: PersonalKycStepKey
  completedIndices: number[]
  children: ReactNode
  footer?: ReactNode
  onBack?: () => void
}) {
  const currentIndex = PERSONAL_KYC_STEPS.findIndex((item) => item.key === step)

  return (
    <DetailPage
      title={title}
      onBack={onBack}
      stickyBar={
        <StepProgress
          steps={[...PERSONAL_KYC_STEPS]}
          currentIndex={currentIndex}
          completedIndices={completedIndices}
        />
      }
      footer={footer}
    >
      {children}
    </DetailPage>
  )
}
