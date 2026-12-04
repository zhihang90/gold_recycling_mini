import { BadgeCheck } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'

import { Button, Card, EnterpriseKycStepPage } from '@/components'
import { useEnterpriseKyc } from '@/hooks/useEnterpriseKyc'
import { MOCK_ENTERPRISE_KYC } from '@/mocks/member'
import { paths, routePath } from '@/routes/paths'

/** 企业认证成功页：只展示已认证结果，审核中/驳回等状态由流程页承接。 */
export function EnterpriseKycStatusPage() {
  const navigate = useNavigate()
  const { member, submitted } = useEnterpriseKyc()
  const status = submitted ?? (member?.enterpriseKyc ? 'draft' : 'unstarted')

  // 未认证时回到企业认证 hub，由其分流到对应步骤
  if (status !== 'passed') {
    return <Navigate to={paths.meEnterpriseAuth} replace />
  }

  const base = member?.enterpriseKyc?.baseInfo ?? MOCK_ENTERPRISE_KYC.baseInfo
  const verifiedAt = new Date(member?.kycSubmitAt ?? Date.now()).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  return (
    <EnterpriseKycStepPage
      step="complete"
      completedIndices={[0, 1, 2, 3]}
      footer={null}
      showCurrentCompleted
    >
      <Card padding="lg" className="space-y-4 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
          <BadgeCheck size={38} className="text-success" />
        </div>
        <div className="space-y-1">
          <p className="text-body-lg font-semibold text-foreground">已认证</p>
          <p className="text-body font-medium text-foreground">{base.companyName}</p>
        </div>
        <p className="text-caption text-subtle-foreground">认证时间：{verifiedAt}</p>
      </Card>

      <div className="flex flex-col gap-2 pt-1">
        <Button block onClick={() => navigate(routePath('buy.enterprise'))}>
          去买金
        </Button>
        <Button block variant="secondary" onClick={() => navigate(routePath('me.enterpriseHome'))}>
          返回我的
        </Button>
      </div>
    </EnterpriseKycStepPage>
  )
}
