import { Card, InfoRow, PersonalKycStepPage, PhotoTile } from '@/components'
import { formatTime } from '@/lib/format'
import { DEMO_REAL_NAME, readMember, type RealNameAuth } from '@/mocks/member'

/** 演示兜底：直接从菜单进入详情页时展示完整 mock 数据与证件照 */
const DEMO_VERIFIED_AT = new Date('2026-11-20T10:32:00').getTime()

/** 个人实名认证详情：只读展示已提交的实名信息与证件照片 */
export function RealNameAuthDetailPage() {
  const member = readMember()
  /** 流程提交通过 → 展示表单落库数据；直接进入（菜单/未认证）→ 展示 mock 兜底 */
  const auth: RealNameAuth = member?.realNameAuth?.verifiedAt
    ? member.realNameAuth
    : {
        name: DEMO_REAL_NAME.name,
        idNo: DEMO_REAL_NAME.idNo,
        idFront: DEMO_REAL_NAME.photos.front,
        idBack: DEMO_REAL_NAME.photos.back,
        verifiedAt: DEMO_VERIFIED_AT,
      }

  const hasPermitPhotos = auth.permitFront?.length || auth.permitBack?.length

  return (
    <PersonalKycStepPage
      title="实名认证详情"
      step="complete"
      completedIndices={[0, 1, 2, 3]}
    >
      <Card padding="md" className="space-y-1">
        <div className="flex items-center justify-between gap-3 pb-1">
          <span className="text-card-title text-foreground">认证状态</span>
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-caption text-primary">
            已认证
          </span>
        </div>
        <InfoRow label="认证时间" value={formatTime(auth.verifiedAt)} />
        <InfoRow label="姓名" value={auth.name} />
        <InfoRow label="身份证号" value={auth.idNo} />
        {auth.permitNo && <InfoRow label="港澳通行证号" value={auth.permitNo} />}
        <InfoRow label="人脸识别" value="已核验" />
        <InfoRow label="电子签名" value="已开通" />
        <InfoRow label="开通时间" value={formatTime(auth.eSignOpenedAt ?? auth.verifiedAt)} />
      </Card>

      <Card padding="md" className="space-y-3">
        <h2 className="text-card-title text-foreground">身份证照片</h2>
        <div className="grid grid-cols-2 gap-3">
          <PhotoTile src={auth.idFront?.[0]} label="人像面" />
          <PhotoTile src={auth.idBack?.[0]} label="国徽面" />
        </div>
      </Card>

      {hasPermitPhotos && (
        <Card padding="md" className="space-y-3">
          <h2 className="text-card-title text-foreground">港澳通行证照片</h2>
          <div className="grid grid-cols-2 gap-3">
            <PhotoTile src={auth.permitFront?.[0]} label="正面" />
            <PhotoTile src={auth.permitBack?.[0]} label="反面" />
          </div>
        </Card>
      )}

      <p className="px-1 text-caption leading-relaxed text-subtle-foreground">
        证件信息仅用于实名核验与反洗钱义务履行，平台对证件信息加密存储。
      </p>
    </PersonalKycStepPage>
  )
}
