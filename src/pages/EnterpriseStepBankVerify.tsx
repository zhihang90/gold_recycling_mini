import { Landmark, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Button,
  Card,
  DetailPage,
  EmptyState,
  EnterpriseKycStepPage,
  FormField,
  InlineNotice,
  Toast,
} from '@/components'
import { useEnterpriseKyc } from '@/hooks/useEnterpriseKyc'
import { useReviewState } from '@/lib/useReviewState'
import { completeEnterpriseKyc, type EnterpriseKyc } from '@/mocks/member'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

/** 打款金额区间（运营在管理平台发起，用户端仅确认收到金额） */
const MIN_AMOUNT = 0.01
const MAX_AMOUNT = 1
/** 打款付款方（平台支付服务商） */
const PAYER_NAME = '上海富友支付服务有限公司'

type Phase = 'reviewing' | 'pending-pay' | 'waiting' | 'failed' | 'rejected' | 'passed'

const NOTICE: Record<Phase, { tone: 'info' | 'warning' | 'danger' | 'success'; title: string; text: string }> = {
  reviewing: {
    tone: 'info',
    title: '资料审核中',
    text: '资料已提交，平台将在 1~3 个工作日内完成初审；审核通过并打款后，请在此回填收到的金额。',
  },
  'pending-pay': {
    tone: 'info',
    title: '初审已通过',
    text: '平台将在 0~3 天内向您的对公账户打款，请留意到账提醒。',
  },
  waiting: {
    tone: 'success',
    title: '已发起打款',
    text: '请核对银行流水，回填收到的金额完成认证。',
  },
  failed: {
    tone: 'warning',
    title: '打款验证已失败',
    text: '对公账户不变可由平台重新发起打款；账户有误请联系客服处理。',
  },
  rejected: {
    tone: 'danger',
    title: '认证未通过',
    text: '请按驳回原因修改资料后重新提交。',
  },
  passed: {
    tone: 'success',
    title: '认证已通过',
    text: '企业认证已完成，可使用企业买金服务。',
  },
}

function maskAccount(accountNo: string): string {
  const cleaned = accountNo.replace(/\s/g, '')
  if (cleaned.length < 8) return cleaned
  return `${cleaned.slice(0, 4)} **** **** ${cleaned.slice(-4)}`
}

export function EnterpriseStepBankVerifyPage() {
  const navigate = useNavigate()
  const { member, draft, update } = useEnterpriseKyc({ seedMock: true })
  const review = useReviewState('me.enterprise.bankVerify')
  const reviewState = review.values.state ?? 'auto'
  const [toast, setToast] = useState<string | null>(null)
  // 演示：默认带出一笔区间内的金额，免去手填
  const [userAmount, setUserAmount] = useState('0.05')
  const [confirmed, setConfirmed] = useState(false)
  const b = draft.bank

  /** 真实状态推导：提交后进入本页先展示审核进度，审核通过并打款后才开放金额回填 */
  const realPhase: Phase = (() => {
    const status = member?.kycStatus
    if (status === 'passed') return 'passed'
    if (status === 'rejected') return 'rejected'
    if (status === 'pending-bank') {
      if (draft.bank.verifyStatus === 'verified') return 'passed'
      if (draft.bank.verifyStatus === 'waiting') return 'waiting'
      if (draft.bank.verifyStatus === 'failed') return 'failed'
      return 'pending-pay'
    }
    return 'reviewing'
  })()
  const phase: Phase = reviewState === 'auto' ? realPhase : (reviewState as Phase)
  const canVerify = phase === 'waiting' && !confirmed
  const notice = NOTICE[phase]

  /** 原型静态页：确认金额即视为认证通过，固定写入完成态再进入认证成功页 */
  const finish = useCallback(() => {
    const finalKyc: EnterpriseKyc = {
      ...draft,
      legal: { ...draft.legal, faceVerified: true },
      bank: { ...draft.bank, verifyStatus: 'verified' },
      agreements: { customerId: true, aml: true, privacy: true },
    }
    try {
      completeEnterpriseKyc(finalKyc)
      navigate(paths.meKycStatus, { replace: true })
    } catch (err) {
      setToast(err instanceof Error ? err.message : '提交失败，请重试')
    }
  }, [draft, navigate])

  // 验证成功写回草稿后，先展示 toast 再自动提交进入结果页
  useEffect(() => {
    if (!confirmed) return
    const timer = window.setTimeout(finish, 900)
    return () => window.clearTimeout(timer)
  }, [confirmed, finish])

  if (!member) {
    return (
      <DetailPage title="企业认证">
        <div className="px-4 pt-10">
          <EmptyState
            icon={ShieldCheck}
            title="请先登录"
            description="登录后可选择个人或企业认证，一个账号仅可选择一种类型。"
            action={
              <Button onClick={() => navigate(paths.login, { state: loginRedirectState() })}>
                去登录
              </Button>
            }
          />
        </div>
      </DetailPage>
    )
  }

  const handleConfirm = () => {
    if (!canVerify) return
    const amt = Number.parseFloat(userAmount)
    if (Number.isNaN(amt) || amt < MIN_AMOUNT || amt > MAX_AMOUNT) {
      setToast(`请输入 ¥${MIN_AMOUNT.toFixed(2)}~¥${MAX_AMOUNT.toFixed(2)} 之间的金额`)
      return
    }
    update('bank', { verifyStatus: 'verified' })
    setToast('校验通过')
    // 等待草稿写回后再提交，确保使用已验证状态
    setConfirmed(true)
  }

  const footer =
    phase === 'passed' ? (
      <Button block onClick={() => navigate(paths.meKycStatus)}>
        查看认证结果
      </Button>
    ) : phase === 'failed' ? (
      <div className="flex gap-3">
        <Button
          variant="tertiary"
          size="lg"
          className="flex-1"
          onClick={() => navigate(routePath('me.enterpriseHome'))}
        >
          返回我的
        </Button>
        <Button size="lg" className="flex-[2]" onClick={() => navigate(routePath('support.home'))}>
          联系客服
        </Button>
      </div>
    ) : phase === 'rejected' ? (
      <Button block onClick={() => navigate(routePath('me.enterprise'))}>
        去修改资料
      </Button>
    ) : (
      <div className="flex gap-3">
        <Button
          variant="tertiary"
          size="lg"
          className="flex-1"
          onClick={() => navigate(paths.meEnterpriseStepBank)}
        >
          上一步
        </Button>
        <Button size="lg" className="flex-[2]" disabled={!canVerify} onClick={handleConfirm}>
          {phase === 'waiting' ? '我已收到打款，开始校验' : '等待打款到账'}
        </Button>
      </div>
    )

  return (
    <>
      <EnterpriseKycStepPage step="bank-verify" completedIndices={[0, 1]} footer={footer}>
        <InlineNotice tone={notice.tone} title={notice.title}>
          <p className="text-caption leading-relaxed">
            {phase === 'rejected' ? member.kycRemark || notice.text : notice.text}
          </p>
        </InlineNotice>

        <Card padding="lg" className="space-y-2">
          <p className="text-card-title text-foreground">注意事项</p>
          <ol className="list-decimal space-y-1.5 pl-4 text-caption text-muted-foreground">
            <li>
              初审通过后，平台将在 0-3 天内通过
              <span className="text-destructive">{PAYER_NAME}</span>
              向您的账户转入 {MIN_AMOUNT.toFixed(2)}-{MAX_AMOUNT.toFixed(2)} 元不等。
            </li>
            <li>
              请您在收到打款入账提醒后，在此页面输入您收到的金额数字（如：0.01 元，则输入“0.01”），
              即可完成认证。
            </li>
            <li>
              若您在 7 天内未完成或核验接收金额出错次数超过 2 次，将打款验证失败；
              账户不变可由平台重新发起，账户有误请联系客服。
            </li>
            <li>
              若超过 3 天未收到打款，请先检查对公账户信息是否错误，确认无误并且仍未收到，
              <span className="text-primary">请联系客服</span>。
            </li>
          </ol>
        </Card>

        {phase === 'waiting' || phase === 'pending-pay' || phase === 'failed' ? (
          <Card padding="lg" className="space-y-3">
            <p className="text-card-title text-foreground flex items-center gap-1">
              <Landmark size={14} /> 收款方信息
            </p>
            <div className="rounded-lg bg-surface-2/50 p-3 space-y-2">
              <div>
                <p className="text-caption text-subtle-foreground">付款方</p>
                <p className="text-body text-foreground font-medium">{PAYER_NAME}</p>
              </div>
              <div>
                <p className="text-caption text-subtle-foreground">银行开户名</p>
                <p className="text-body text-foreground font-medium">
                  {draft.baseInfo.companyName || '—'}
                </p>
              </div>
              <div>
                <p className="text-caption text-subtle-foreground">银行账号</p>
                <p className="text-body text-foreground font-medium tracking-wider tabular-nums">
                  {b.accountNo ? maskAccount(b.accountNo) : '—'}
                </p>
              </div>
              <div>
                <p className="text-caption text-subtle-foreground">开户银行</p>
                <p className="text-body text-foreground font-medium">{b.bankName || '—'}</p>
              </div>
            </div>
          </Card>
        ) : null}

        {phase === 'waiting' ? (
          <Card padding="lg" className="space-y-3">
            <p className="text-caption text-muted-foreground">
              请校验金额，在数字 {MIN_AMOUNT.toFixed(2)}~{MAX_AMOUNT.toFixed(2)} 之间
            </p>
            <FormField
              label="接收金额"
              inline
              placeholder="请填写收到的验证金额"
              inputMode="decimal"
              unit="元"
              value={userAmount}
              onChange={setUserAmount}
            />
          </Card>
        ) : null}
      </EnterpriseKycStepPage>

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
