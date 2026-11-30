import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  FileSignature,
  FileText,
  KeyRound,
  UserRound,
} from 'lucide-react'

import {
  AgreementCheck,
  BottomSheet,
  Button,
  Card,
  FormField,
  InlineNotice,
  PersonalKycStepPage,
  TextLink,
  Toast,
} from '@/components'
import { cn } from '@/lib/utils'
import { useDemoScene } from '@/lib/useDemoScene'
import { isSmsCode } from '@/lib/validation'
import {
  clearPendingRealNameAuth,
  DEMO_INDIVIDUAL_PHONE,
  DEMO_REAL_NAME,
  readMember,
  readPendingRealNameAuth,
  saveMember,
  submitRealNameAuth,
} from '@/mocks/member'
import {
  ESIGN_AGREEMENTS,
  ESIGN_AUTHORIZATIONS,
  ESIGN_INTRO,
  ESIGN_OPENING_NOTICES,
} from '@/mocks/esign'
import { routePath } from '@/routes/paths'

type SheetName = 'authorization' | 'agreements' | 'notice' | null

function authSource() {
  const member = readMember()
  const pending = readPendingRealNameAuth()
  if (pending) return pending
  const saved = member?.realNameAuth
  return {
    name: saved?.name ?? DEMO_REAL_NAME.name,
    idNo: saved?.idNo ?? DEMO_REAL_NAME.idNo,
    phone: member?.phone ?? DEMO_INDIVIDUAL_PHONE,
    permitNo: saved?.permitNo,
    idFront: saved?.idFront ?? DEMO_REAL_NAME.photos.front,
    idBack: saved?.idBack ?? DEMO_REAL_NAME.photos.back,
    permitFront: saved?.permitFront,
    permitBack: saved?.permitBack,
    faceVerifiedAt: saved?.faceVerifiedAt ?? saved?.verifiedAt,
  }
}

/** 个人实名第三步：开通电子签。完成前不会写入最终已认证状态。 */
export function RealNameAuthESignPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const demo = useDemoScene() === 'ready'
  const [source] = useState(authSource)
  const phone = demo ? DEMO_INDIVIDUAL_PHONE : source.phone
  const redirect = searchParams.get('redirect')
  const target = redirect?.startsWith('/') ? redirect : routePath('me.auth.detail')

  const [name] = useState(demo ? DEMO_REAL_NAME.name : source.name)
  const [idNo] = useState(demo ? DEMO_REAL_NAME.idNo : source.idNo)
  const [code, setCode] = useState('123456')
  const [codeError, setCodeError] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const [agreementError, setAgreementError] = useState('')
  const [sheet, setSheet] = useState<SheetName>(null)
  const [expandedAgreement, setExpandedAgreement] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (countdown <= 0) return
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  const openAgreements = (index = 0) => {
    setExpandedAgreement(index)
    setSheet('agreements')
  }

  const requestOpen = () => {
    let valid = true
    if (!isSmsCode(code)) {
      setCodeError('请输入 6 位验证码')
      valid = false
    }
    if (!agreed) {
      setAgreementError('请阅读并同意全部电子签协议')
      valid = false
    }
    if (valid) setSheet('notice')
  }

  const finish = () => {
    setSubmitting(true)
    window.setTimeout(() => {
      try {
        if (!demo) {
          if (!readMember()) saveMember(phone)
          submitRealNameAuth(
            name,
            idNo,
            source.permitNo,
            {
              idFront: source.idFront,
              idBack: source.idBack,
              permitFront: source.permitFront,
              permitBack: source.permitBack,
            },
            { phone, faceVerifiedAt: source.faceVerifiedAt ?? Date.now() },
          )
          clearPendingRealNameAuth()
        }
        navigate(target, { replace: true })
      } catch (error) {
        setSubmitting(false)
        setSheet(null)
        setToast(error instanceof Error ? error.message : '开通失败，请重试')
      }
    }, 700)
  }

  return (
    <>
      <PersonalKycStepPage
        title="开通电子签"
        step="esign"
        completedIndices={[0, 1]}
        footer={
          <>
            <AgreementCheck
              align="center"
              checked={agreed}
              onChange={(checked) => {
                setAgreed(checked)
                if (checked) setAgreementError('')
              }}
              error={agreementError}
            >
              <span className="text-caption text-muted-foreground">
                我已阅读并同意
                {ESIGN_AGREEMENTS.map((agreement, index) => (
                  <span key={agreement.title}>
                    <TextLink inline tone="link" onClick={() => openAgreements(index)}>
                      《{agreement.title}》
                    </TextLink>
                    {index < ESIGN_AGREEMENTS.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </span>
            </AgreementCheck>
            <div className="-mx-4 mt-1 border-t border-border-subtle" />
            <div className="pt-3">
              <Button size="lg" block onClick={requestOpen}>
                立即开通
              </Button>
            </div>
          </>
        }
      >
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-center gap-5 py-1">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <UserRound size={26} aria-hidden="true" />
            </span>
            <ArrowLeftRight size={24} className="text-icon-muted" aria-hidden="true" />
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <FileSignature size={26} aria-hidden="true" />
            </span>
          </div>
          <p className="text-body leading-relaxed text-muted-foreground">{ESIGN_INTRO}</p>
          <button
            type="button"
            onClick={() => setSheet('authorization')}
            className="flex w-full items-center gap-3 border-t border-border-subtle pt-3 text-left"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
              <KeyRound size={19} aria-hidden="true" />
            </span>
            <span className="flex-1 text-body-strong text-foreground">授权内容</span>
            <span className="text-caption text-subtle-foreground">7项授权内容</span>
            <ChevronRight size={17} className="text-icon-muted" aria-hidden="true" />
          </button>
        </Card>

        <Card padding="none">
          <div className="flex items-center border-b border-border-subtle px-4 py-2">
            <h2 className="text-body-strong text-foreground">个人信息</h2>
          </div>
          <div className="space-y-3 px-4 py-4">
            <div className="flex items-start justify-between gap-4">
              <span className="text-muted-foreground">姓名</span>
              <span className="text-right text-foreground">{name}</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="shrink-0 text-muted-foreground">证件号码</span>
              <span className="break-all text-right text-foreground tabular">{idNo}</span>
            </div>
          </div>
        </Card>

        <Card padding="lg" className="space-y-4">
          <h2 className="text-body-strong text-foreground">开通信息</h2>
          <div>
            <p className="text-caption text-muted-foreground">认证方式</p>
            <p className="mt-1 text-body-strong text-foreground">实名手机号方式</p>
          </div>
          <div>
            <p className="text-caption text-muted-foreground">开通电子签的手机号/邮箱</p>
            <p className="mt-1 text-body-strong text-foreground tabular">{phone}</p>
          </div>
          <FormField
            inline
            label="验证码"
            value={code}
            onChange={(value) => {
              setCode(value)
              setCodeError('')
            }}
            type="tel"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="请输入验证码"
            error={codeError}
            hint={countdown > 0 ? '验证码已发送，请注意查收' : undefined}
            trailing={
              <span className="flex w-20 justify-end">
                {countdown > 0 ? (
                  <span className="text-caption text-subtle-foreground tabular">
                    {countdown}s 后重发
                  </span>
                ) : (
                  <TextLink
                    tone="primary"
                    onClick={() => {
                      setCountdown(60)
                      setCodeError('')
                      setToast('验证码已发送')
                    }}
                  >
                    获取验证码
                  </TextLink>
                )}
              </span>
            }
          />
        </Card>

        <p className="text-center text-caption text-subtle-foreground">电子签服务由法大大提供</p>
      </PersonalKycStepPage>

      <BottomSheet
        open={sheet === 'authorization'}
        onClose={() => setSheet(null)}
        title="授权信息"
        historyKey="__esign-authorization"
      >
        <ol className="pb-4">
          {ESIGN_AUTHORIZATIONS.map((item) => (
            <li
              key={item}
              className="flex gap-2 border-b border-border-subtle py-4 text-body leading-relaxed text-foreground last:border-b-0"
            >
              <span className="text-primary">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </BottomSheet>

      <BottomSheet
        open={sheet === 'agreements'}
        onClose={() => setSheet(null)}
        title="请阅读以下协议内容"
        historyKey="__esign-agreements"
        footer={
          <Button
            block
            onClick={() => {
              setAgreed(true)
              setAgreementError('')
              setSheet(null)
            }}
          >
            我已阅读并同意所有协议内容
          </Button>
        }
      >
        <div className="pb-3">
          {ESIGN_AGREEMENTS.map((agreement, index) => {
            const expanded = expandedAgreement === index
            return (
              <section key={agreement.title} className="border-b border-border-subtle last:border-b-0">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpandedAgreement(expanded ? -1 : index)}
                  className="flex w-full items-center gap-2 py-4 text-left"
                >
                  <FileText size={18} className="shrink-0 text-link" aria-hidden="true" />
                  <span className={cn('flex-1 text-body-strong', expanded ? 'text-link' : 'text-foreground')}>
                    《{agreement.title}》
                  </span>
                  <ChevronDown
                    size={18}
                    className={cn('shrink-0 text-icon-muted transition', expanded && 'rotate-180')}
                    aria-hidden="true"
                  />
                </button>
                {expanded ? (
                  <div className="space-y-3 pb-5 text-body leading-relaxed text-muted-foreground">
                    <h3 className="text-body-strong text-foreground">{agreement.title}</h3>
                    {agreement.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>
      </BottomSheet>

      <BottomSheet
        open={sheet === 'notice'}
        onClose={() => !submitting && setSheet(null)}
        title="开通须知"
        historyKey="__esign-notice"
        footer={
          <Button block loading={submitting} onClick={finish}>
            确认开通
          </Button>
        }
      >
        <div className="space-y-4 pb-4">
          <InlineNotice tone="warning">开通过程中，可能采集您的如下信息</InlineNotice>
          <ul className="space-y-3">
            {ESIGN_OPENING_NOTICES.map((item) => (
              <li key={item} className="flex gap-2 text-body leading-relaxed text-muted-foreground">
                <span className="text-primary">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </BottomSheet>

      <Toast open={toast !== null} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
