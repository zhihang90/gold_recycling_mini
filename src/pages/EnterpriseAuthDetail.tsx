import { Card, DetailPage, InfoRow, PhotoTile } from '@/components'
import { formatTime } from '@/lib/format'
import { useReviewState } from '@/lib/useReviewState'
import { readMember, withEnterpriseMock } from '@/mocks/member'

/** 演示兜底：直接从菜单进入详情页时展示完整 mock 数据与图片 */
const DEMO_KYC_VERIFIED_AT = new Date('2026-11-20T10:32:00').getTime()

const KYC_STATUS_META = {
  unstarted: { label: '未提交', className: 'bg-surface-2 text-muted-foreground' },
  draft: { label: '草稿', className: 'bg-surface-2 text-muted-foreground' },
  pending: { label: '待初审', className: 'bg-surface-2 text-muted-foreground' },
  reviewing: { label: '初审中', className: 'bg-surface-2 text-muted-foreground' },
  'pending-bank': { label: '待打款验证', className: 'bg-primary-soft text-primary' },
  rejected: { label: '已驳回', className: 'bg-destructive/10 text-destructive' },
  passed: { label: '已认证', className: 'bg-primary-soft text-primary' },
} as const

const KYC_STATUS_NOTICE = {
  unstarted: '企业资料尚未提交，完成企业认证后才可以对公购金。',
  draft: '企业资料尚未提交初审，请继续完成认证。',
  pending: '资料已提交，等待平台初审。',
  reviewing: '平台正在初审，预计 1–3 个工作日完成。',
  'pending-bank': '初审已通过，等待平台发起打款；收到款项后请回填金额完成验证。',
  rejected: '企业资料未通过初审，请按驳回问题类别修改后重新提交。',
  passed: '',
} as const

/** 企业实名认证详情：只读展示企业主体、法人与对公账户信息 */
export function EnterpriseAuthDetailPage() {
  const member = readMember()
  const review = useReviewState('me.enterprise.detail')
  const autoStatus = member?.kycStatus ?? 'passed'
  const status =
    review.values.status === 'auto' || !review.values.status
      ? autoStatus
      : (review.values.status as keyof typeof KYC_STATUS_META)
  const meta = KYC_STATUS_META[status]
  /** 已提交 → 展示表单落库数据；直接进入（菜单/未认证）→ 展示 mock 兜底 */
  const savedKyc = member?.enterpriseKyc ?? undefined
  const kyc = savedKyc ?? withEnterpriseMock(member?.enterpriseKyc ?? null)
  const verifiedAt =
    member?.kycSubmitAt ?? DEMO_KYC_VERIFIED_AT

  return (
    <DetailPage title="企业认证详情">
      <Card padding="md" className="space-y-1">
        <div className="flex items-center justify-between gap-3 pb-1">
          <span className="text-card-title text-foreground">认证状态</span>
          <span className={`rounded-full px-2.5 py-1 text-caption ${meta.className}`}>
            {meta.label}
          </span>
        </div>
        <InfoRow
          label={status === 'passed' ? '认证时间' : '提交时间'}
          value={formatTime(verifiedAt)}
        />
        <InfoRow label="企业名称" value={kyc.baseInfo.companyName} />
        <InfoRow label="统一社会信用代码" value={kyc.baseInfo.creditCode} />
        <InfoRow label="企业类型" value={kyc.baseInfo.companyType} />
        <InfoRow label="注册资本" value={kyc.baseInfo.capital} />
      </Card>

      {KYC_STATUS_NOTICE[status] && (
        <Card padding="md">
          <p className="text-caption leading-relaxed text-muted-foreground">
            {KYC_STATUS_NOTICE[status]}
          </p>
        </Card>
      )}

      <Card padding="md" className="space-y-1">
        <h2 className="pb-1 text-card-title text-foreground">法人信息</h2>
        <InfoRow label="法定代表人" value={kyc.baseInfo.legalName} />
        <InfoRow label="法人身份证号" value={kyc.baseInfo.legalIdNo} />
        <InfoRow label="法人手机号" value={kyc.baseInfo.legalPhone} />
      </Card>

      <Card padding="md" className="space-y-3">
        <h2 className="text-card-title text-foreground">证件照片</h2>
        <PhotoTile src={kyc.license.front?.[0]} label="营业执照" />
        <div className="grid grid-cols-2 gap-3">
          <PhotoTile src={kyc.legal.idFront?.[0]} label="身份证人像面" />
          <PhotoTile src={kyc.legal.idBack?.[0]} label="身份证国徽面" />
        </div>
      </Card>

      <Card padding="md" className="space-y-1">
        <h2 className="pb-1 text-card-title text-foreground">对公账户</h2>
        <InfoRow label="开户银行" value={kyc.bank.bankName} />
        <InfoRow label="对公账号" value={kyc.bank.accountNo} />
      </Card>

      <p className="px-1 text-caption leading-relaxed text-subtle-foreground">
        企业信息仅用于企业实名核验与交易合规审核，如需变更请联系客户经理。
      </p>
    </DetailPage>
  )
}
