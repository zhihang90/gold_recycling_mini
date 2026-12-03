import { Card, InfoRow, PersonalKycStepPage, PhotoTile } from '@/components'
import { formatTime } from '@/lib/format'
import { useReviewState } from '@/lib/useReviewState'
import { DEMO_REAL_NAME, readMember, type RealNameAuth } from '@/mocks/member'

/** 演示兜底：直接从菜单进入详情页时展示完整 mock 数据与证件照 */
const DEMO_VERIFIED_AT = new Date('2026-11-20T10:32:00').getTime()

const AUTH_STATUS_META = {
  passed: { label: '已认证', className: 'bg-primary-soft text-primary' },
  reviewing: { label: '审核中', className: 'bg-surface-2 text-muted-foreground' },
  rejected: { label: '已驳回', className: 'bg-destructive/10 text-destructive' },
} as const

/** 个人实名认证详情：只读展示已提交的实名信息与证件照片 */
export function RealNameAuthDetailPage() {
  const review = useReviewState('me.auth.detail')
  const status =
    review.values.status === 'auto' || !review.values.status
      ? 'passed'
      : (review.values.status as keyof typeof AUTH_STATUS_META)
  const meta = AUTH_STATUS_META[status]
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
          <span className={`rounded-full px-2.5 py-1 text-caption ${meta.className}`}>
            {meta.label}
          </span>
        </div>
        <InfoRow
          label={status === 'reviewing' ? '提交时间' : status === 'rejected' ? '驳回时间' : '认证时间'}
          value={formatTime(auth.verifiedAt)}
        />
        <InfoRow label="姓名" value={auth.name} />
        <InfoRow label="身份证号" value={auth.idNo} />
        {auth.permitNo && <InfoRow label="港澳通行证号" value={auth.permitNo} />}
        <InfoRow label="人脸识别" value={status === 'passed' ? '已核验' : '待核验'} />
        <InfoRow label="电子签名" value={status === 'passed' ? '已开通' : '待开通'} />
        {status === 'passed' && (
          <InfoRow label="开通时间" value={formatTime(auth.eSignOpenedAt ?? auth.verifiedAt)} />
        )}
      </Card>

      {status === 'reviewing' && (
        <Card padding="md">
          <p className="text-caption leading-relaxed text-muted-foreground">
            资料已提交，预计 1–2 个工作日完成审核，审核结果会通过站内消息通知。
          </p>
        </Card>
      )}
      {status === 'rejected' && (
        <Card padding="md" className="space-y-1">
          <h2 className="text-card-title text-foreground">驳回原因</h2>
          <p className="text-caption leading-relaxed text-muted-foreground">
            证件照片反光、信息不完整，请重新拍摄并提交实名认证。
          </p>
        </Card>
      )}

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
