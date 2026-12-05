import { ShieldCheck } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'

import { Button, DetailPage, EmptyState } from '@/components'
import { ENTERPRISE_KYC_STEPS, findNextStep, useEnterpriseKyc } from '@/hooks/useEnterpriseKyc'
import { loginRedirectState, paths } from '@/routes/paths'

/**
 * 企业认证 hub：仅做前置校验 + 自动路由到下一步。
 * 具体表单在 EnterpriseStepXxx.tsx（4 个独立全屏步骤页 + 1 个结果页）。
 *
 * 路由跳转规则：
 * - 未登录 → 引导登录
 * - 已选择个人认证 → 提示不可变更，不能进入企业流程
 * - 已提交、初审中、待打款验证 → /me/enterprise/bank-verify（审核进度与打款验证）
 * - 已认证 → /me/kyc/status
 * - 已驳回 → 按驳回问题类别回到企业信息页或对公账户页修改
 * - 其他 → 跳到第一个未完成步骤（base-info → bank-account → bank-verify）
 * 对公账户提交审核后进入初审，初审通过后才进入打款验证。
 * 一个账号只能选择个人或企业其中一种认证类型。
 */
export function EnterpriseAuthPage() {
  const navigate = useNavigate()
  const { member, draft, submitted } = useEnterpriseKyc()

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

  // 评审直出：不因已选个人认证拦截，直接进入当前应展示的企业流程步骤
  // 已认证通过 → 状态页
  if (submitted === 'passed') {
    return <Navigate to={paths.meKycStatus} replace />
  }

  // 已驳回 → 按驳回问题类别回到企业信息页或对公账户页修改；默认回企业信息页
  if (submitted === 'rejected') {
    const categories = member?.kycRejectCategories ?? []
    const target =
      categories.length === 1 && categories[0] === 'bank'
        ? paths.meEnterpriseStepBank
        : `${paths.meEnterpriseStepBaseInfo}?reject=1`
    return <Navigate to={target} replace />
  }

  // 已提交（待初审 / 初审中 / 待打款验证）→ 打款验证页展示审核进度
  if (submitted === 'pending' || submitted === 'reviewing' || submitted === 'pending-bank') {
    return <Navigate to={paths.meEnterpriseBankVerify} replace />
  }

  // 草稿 / 未开始 → 跳到第一个未完成步骤
  const nextKey = findNextStep(draft)
  const target = ENTERPRISE_KYC_STEPS.find((s) => s.key === nextKey)!
  return <Navigate to={target.path} replace />
}
