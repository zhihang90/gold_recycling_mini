import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { IdCard, Landmark, ScanFace, ShieldCheck } from 'lucide-react'

import {
  BottomSheet,
  Button,
  Card,
  FormField,
  PersonalKycStepPage,
  PhotoUploader,
  Toast,
} from '@/components'
import {
  readMember,
  readPendingRealNameAuth,
  saveMember,
  savePendingRealNameAuth,
  DEMO_REAL_NAME,
} from '@/mocks/member'
import { paths } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

const DEMO_PHONE = '13800138000'

/** ===== 个人实名认证 ===== */
export function RealNameAuthPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect')

  const member = readMember()
  const saved = member?.realNameAuth
  const pending = readPendingRealNameAuth()
  const stored = saved ?? pending
  const isDemo = member?.phone === DEMO_PHONE
  // 演示用户且还未通过 → 展示预填；已通过则回显实际值
  const prefill = isDemo && !saved?.verifiedAt ? DEMO_REAL_NAME : undefined
  const review = useReviewState('me.auth')
  const submitResult = review.values.submit ?? 'normal'

  const [toast, setToast] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  /** 证件照片提升到页面级：提交认证时与实名信息一起落库，供详情页查看 */
  const [idPhotos, setIdPhotos] = useState<{ front: string[]; back: string[] }>(() => {
    if (stored?.idFront?.length) return { front: stored.idFront, back: stored.idBack ?? [] }
    return prefill?.photos ?? { front: [], back: [] }
  })
  const [permitPhotos, setPermitPhotos] = useState<{ front: string[]; back: string[] }>(() => ({
    front: stored?.permitFront ?? [],
    back: stored?.permitBack ?? [],
  }))

  // 表单状态提升到页面级：提交按钮放入吸底操作栏，需在此持有字段值与校验结果
  const [name, setName] = useState(saved?.name ?? prefill?.name ?? '')
  const [idNo, setIdNo] = useState(saved?.idNo ?? prefill?.idNo ?? '')
  const [permitNo, setPermitNo] = useState(saved?.permitNo ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; idNo?: string }>({})

  const facePath = redirect
    ? `${paths.meAuthFace}?redirect=${encodeURIComponent(redirect)}`
    : paths.meAuthFace
  const goFace = () => navigate(facePath)

  const handleSubmit = () => {
    const next = {
      name: name.trim().length >= 2 ? undefined : '请输入真实姓名（至少 2 个字符）',
      idNo: /^\d{17}[\dXx]$/.test(idNo.trim()) ? undefined : '请输入正确的 18 位身份证号',
    }
    setErrors(next)
    if (Object.values(next).some(Boolean)) {
      setToast('请检查姓名与身份证号后重新提交')
      return
    }
    if (submitResult === 'fail') {
      setToast('提交失败，请稍后重试')
      return
    }
    setSubmitting(true)
    window.setTimeout(() => {
      if (!readMember()) saveMember(DEMO_PHONE)
      const phone = readMember()?.phone ?? DEMO_PHONE
      savePendingRealNameAuth({
        name: name.trim(),
        idNo: idNo.trim().toUpperCase(),
        phone,
        permitNo: permitNo.trim() || undefined,
        idFront: idPhotos.front,
        idBack: idPhotos.back,
        permitFront: permitPhotos.front,
        permitBack: permitPhotos.back,
      })
      setSubmitting(false)
      setConfirmOpen(true)
    }, 500)
  }

  /** 评审直出：PC 原型不因已选企业认证拦截，始终展示个人实名表单 */
  return (
    <>
      <PersonalKycStepPage
        step="info"
        completedIndices={[]}
        footer={
          <Button size="lg" block loading={submitting} onClick={handleSubmit}>
            提交认证
          </Button>
        }
      >
        <Card padding="lg">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-600">
              <ShieldCheck size={22} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-body-strong text-foreground">为什么要实名认证</h2>
              <p className="mt-1 text-caption text-subtle-foreground">监管要求 · 安全交易</p>
            </div>
          </div>
          <p className="mt-3 text-caption leading-relaxed text-muted-foreground">
            根据《贵金属和宝石从业机构反洗钱管理办法》及《移动互联网应用程序信息服务管理规定》，
            贵金属交易需履行反洗钱义务，按"后台实名、前台自愿"原则，对您进行真实身份信息核验。
          </p>
        </Card>

        <Card padding="lg" className="space-y-3">
          <h2 className="font-semibold">上传身份证照片</h2>
          <p className="text-caption text-muted-foreground">
            拍摄时保证证件四角完整、文字清晰，避免反光与遮挡。
          </p>
          <IdPhotoFields value={idPhotos} onChange={setIdPhotos} />
        </Card>

        <Card padding="lg" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-semibold">上传港澳通行证照片</h2>
            <span className="text-caption text-subtle-foreground">选填</span>
          </div>
          <p className="text-caption text-muted-foreground">
            使用港澳通行证办理时，请上传证件正面与反面；不上传不影响本次认证。
          </p>
          <PermitPhotoFields value={permitPhotos} onChange={setPermitPhotos} />
        </Card>

        <Card padding="lg" className="space-y-4">
          <h2 className="font-semibold">填写实名信息</h2>
          <NameIdFields
            name={name}
            idNo={idNo}
            permitNo={permitNo}
            errors={errors}
            onNameChange={(v) => {
              setName(v)
              setErrors((p) => ({ ...p, name: undefined }))
            }}
            onIdNoChange={(v) => {
              setIdNo(v.toUpperCase())
              setErrors((p) => ({ ...p, idNo: undefined }))
            }}
            onPermitNoChange={setPermitNo}
          />
        </Card>
      </PersonalKycStepPage>

      <BottomSheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title="实名认证">
        <div className="pt-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-center">
          <ScanFace size={72} strokeWidth={1.3} className="mx-auto text-gold-500" />
          <p className="mt-5 font-semibold">实名信息已提交</p>
          <p className="mt-2 text-caption text-muted-foreground">
            请继续完成人脸识别与电子签名，全部完成后实名认证生效
          </p>
          <Button size="lg" block className="mt-6" onClick={goFace}>
            前往人脸核验 →
          </Button>
        </div>
      </BottomSheet>

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}

/** 身份证照片上传（两面） */
function IdPhotoFields({
  value,
  onChange,
}: {
  value: { front: string[]; back: string[] }
  onChange: (next: { front: string[]; back: string[] }) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <PhotoUploader
          value={value.front}
          onChange={(front) => onChange({ ...value, front })}
          max={1}
          columns={1}
          aspect="wide"
          showCount={false}
          addLabel="点击上传"
          addIcon={ScanFace}
        />
        <p className="text-center text-caption text-muted-foreground">人像面</p>
      </div>
      <div className="space-y-1.5">
        <PhotoUploader
          value={value.back}
          onChange={(back) => onChange({ ...value, back })}
          max={1}
          columns={1}
          aspect="wide"
          showCount={false}
          addLabel="点击上传"
          addIcon={Landmark}
        />
        <p className="text-center text-caption text-muted-foreground">国徽面</p>
      </div>
    </div>
  )
}

/** 港澳通行证照片上传（正反面，选填） */
function PermitPhotoFields({
  value,
  onChange,
}: {
  value: { front: string[]; back: string[] }
  onChange: (next: { front: string[]; back: string[] }) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <PhotoUploader
          value={value.front}
          onChange={(front) => onChange({ ...value, front })}
          max={1}
          columns={1}
          aspect="wide"
          showCount={false}
          addLabel="点击上传"
          addIcon={IdCard}
        />
        <p className="text-center text-caption text-muted-foreground">正面</p>
      </div>
      <div className="space-y-1.5">
        <PhotoUploader
          value={value.back}
          onChange={(back) => onChange({ ...value, back })}
          max={1}
          columns={1}
          aspect="wide"
          showCount={false}
          addLabel="点击上传"
          addIcon={Landmark}
        />
        <p className="text-center text-caption text-muted-foreground">反面</p>
      </div>
    </div>
  )
}

/** 姓名 + 身份证号 + 港澳通行证号（受控）；提交按钮由页面吸底操作栏持有 */
function NameIdFields({
  name,
  idNo,
  permitNo,
  errors,
  onNameChange,
  onIdNoChange,
  onPermitNoChange,
}: {
  name: string
  idNo: string
  permitNo: string
  errors: { name?: string; idNo?: string }
  onNameChange: (v: string) => void
  onIdNoChange: (v: string) => void
  onPermitNoChange: (v: string) => void
}) {
  return (
    <>
      <FormField
        label="真实姓名"
        placeholder="请输入身份证上的姓名"
        value={name}
        onChange={onNameChange}
        maxLength={20}
        required
        error={errors.name}
      />
      <FormField
        label="身份证号"
        placeholder="请输入 18 位身份证号"
        value={idNo}
        onChange={onIdNoChange}
        maxLength={18}
        inputMode="text"
        required
        error={errors.idNo}
      />
      <FormField
        label="港澳通行证号码（选填）"
        placeholder="请输入港澳通行证号码"
        value={permitNo}
        onChange={onPermitNoChange}
        maxLength={20}
        inputMode="text"
      />
    </>
  )
}
