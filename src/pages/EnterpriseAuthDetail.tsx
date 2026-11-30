import { Card, DetailPage, MediaVisual } from '@/components'
import { readMember, withEnterpriseMock } from '@/mocks/member'

/** 演示兜底：直接从菜单进入详情页时展示完整 mock 数据与图片 */
const DEMO_KYC_VERIFIED_AT = new Date('2026-11-20T10:32:00').getTime()

function formatTime(ts?: number) {
  if (!ts) return '—'
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-body">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="tabular text-right text-foreground">{value || '—'}</span>
    </div>
  )
}

/** 证件照片：有图显示缩略图，无图显示占位说明 */
function PhotoTile({ src, label }: { src?: string; label: string }) {
  return (
    <div className="space-y-1.5">
      {src ? (
        <MediaVisual src={src} alt={label} className="h-28 w-full rounded-md" />
      ) : (
        <div className="flex h-28 items-center justify-center rounded-md bg-surface-2 text-caption text-subtle-foreground">
          暂无照片
        </div>
      )}
      <p className="text-center text-caption text-muted-foreground">{label}</p>
    </div>
  )
}

/** 企业实名认证详情：只读展示企业主体、法人与对公账户信息 */
export function EnterpriseAuthDetailPage() {
  const member = readMember()
  /** 流程提交通过 → 展示表单落库数据；直接进入（菜单/未认证）→ 展示 mock 兜底 */
  const savedKyc = member?.kycStatus === 'passed' ? member.enterpriseKyc : undefined
  const kyc = savedKyc ?? withEnterpriseMock(member?.enterpriseKyc ?? null)
  const verifiedAt =
    member?.kycStatus === 'passed' && member.kycSubmitAt ? member.kycSubmitAt : DEMO_KYC_VERIFIED_AT

  return (
    <DetailPage title="企业认证详情">
      <Card padding="md" className="space-y-1">
        <div className="flex items-center justify-between gap-3 pb-1">
          <span className="text-card-title text-foreground">认证状态</span>
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-caption text-primary">
            已认证
          </span>
        </div>
        <InfoRow label="认证时间" value={formatTime(verifiedAt)} />
        <InfoRow label="企业名称" value={kyc.baseInfo.companyName} />
        <InfoRow label="统一社会信用代码" value={kyc.baseInfo.creditCode} />
        <InfoRow label="企业类型" value={kyc.baseInfo.companyType} />
        <InfoRow label="注册资本" value={kyc.baseInfo.capital} />
      </Card>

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
