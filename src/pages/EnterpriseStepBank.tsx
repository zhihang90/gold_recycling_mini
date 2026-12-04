import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'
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
import { submitEnterpriseKyc } from '@/mocks/member'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

export function EnterpriseStepBankPage() {
  const navigate = useNavigate()
  const { member, draft, update, save, completedIndices } = useEnterpriseKyc({ seedMock: true })
  const [toast, setToast] = useState<string | null>(null)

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

  const b = draft.bank
  const status = member.kycStatus
  /** 待初审 / 初审中 / 待打款验证：资料只读，修改需联系客服 */
  const locked = status === 'pending' || status === 'reviewing' || status === 'pending-bank'
  const rejectCategories = member.kycRejectCategories ?? []
  const showReject = status === 'rejected' && rejectCategories.includes('bank')

  return (
    <>
      <EnterpriseKycStepPage
        step="bank-account"
        completedIndices={completedIndices}
        previousPath={paths.meEnterpriseStepBaseInfo}
        nextLabel="提交审核"
        footer={
          locked ? (
            <Button block onClick={() => navigate(routePath('me.enterpriseHome'))}>
              返回我的
            </Button>
          ) : undefined
        }
        onNext={() => {
          if (locked) return
          if (!b.bankName?.trim()) {
            setToast('请填写开户行')
            return
          }
          if (!b.accountNo?.trim()) {
            setToast('请填写对公银行账号')
            return
          }
          save()
          try {
            submitEnterpriseKyc(draft)
            navigate(paths.meEnterpriseBankVerify)
          } catch (err) {
            setToast(err instanceof Error ? err.message : '提交失败，请稍后重试')
          }
        }}
      >
        {locked ? (
          <InlineNotice tone="info" title="资料审核中">
            <p className="text-caption leading-relaxed">
              企业资料正在审核中，暂不可修改。如需更正信息，请联系客服。
            </p>
          </InlineNotice>
        ) : null}

        {showReject ? (
          <InlineNotice tone="danger" title="认证未通过">
            <p className="text-caption leading-relaxed">
              {member.kycRemark || '对公账户信息与营业执照不一致，请核对后重新提交。'}
            </p>
            <p className="mt-1 text-caption text-subtle-foreground">
              请按提示修改后重新提交审核，已填写的资料会为您保留。
            </p>
          </InlineNotice>
        ) : null}

        <InlineNotice tone="info">
          <p className="text-caption text-muted-foreground">
            请填写企业对公账户信息，用于初审通过后的打款验证。提交审核后将进入平台初审，初审通过后才会发起打款。
          </p>
        </InlineNotice>

        <Card padding="lg" className="space-y-3">
          <FormField
            label="开户行"
            required
            value={b.bankName}
            disabled={locked}
            placeholder="例如：招商银行深圳分行"
            onChange={(v) => update('bank', { bankName: v })}
          />
          <FormField
            label="对公银行账号"
            required
            value={b.accountNo}
            disabled={locked}
            placeholder="请输入对公账户完整账号"
            inputMode="numeric"
            onChange={(v) => update('bank', { accountNo: v.replace(/\s/g, '') })}
          />
        </Card>
      </EnterpriseKycStepPage>

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
