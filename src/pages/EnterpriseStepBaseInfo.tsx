import { Check, ImageIcon, ScanFace, ShieldCheck, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  AgreementCheck,
  BottomSheet,
  Button,
  Card,
  DetailPage,
  EmptyState,
  EnterpriseKycStepPage,
  FormField,
  InlineNotice,
  PhotoUploader,
  SelectField,
  TextLink,
  Toast,
} from '@/components'
import { useEnterpriseKyc } from '@/hooks/useEnterpriseKyc'
import { useReviewState } from '@/lib/useReviewState'
import { cn } from '@/lib/utils'
import { revertEnterpriseKycToDraft, saveEnterpriseKycDraft } from '@/mocks/member'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

/** 人脸识别动作提示（半屏内模拟活体检测） */
const FACE_STEPS = ['正对屏幕', '张张嘴', '点点头'] as const

/** 营业执照 OCR 模拟结果：企业信息 + 法人信息自动带出 */
const MOCK_OCR_RESULT = {
  companyName: '周大福珠宝集团有限公司',
  creditCode: '91440300MA5FQ8XK2P',
  companyType: '有限责任公司',
  capital: '500 万元',
  legalName: '张三',
  legalIdNo: '440300199001011234',
  legalPhone: '13800138000',
}

export function EnterpriseStepBaseInfoPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { member, draft, update, save, completedIndices } = useEnterpriseKyc({ seedMock: true })
  const [toast, setToast] = useState<string | null>(null)
  const [faceOpen, setFaceOpen] = useState(false)
  const [faceStage, setFaceStage] = useState<'scanning' | 'success'>('scanning')
  const [faceStep, setFaceStep] = useState(0)
  const faceTimers = useRef<number[]>([])
  const draftRef = useRef(draft)
  draftRef.current = draft
  const review = useReviewState('me.enterprise.base-info')
  const faceReview = review.values.face ?? 'auto'

  // 卸载时清理人脸模拟定时器（必须在任何条件返回之前注册）
  useEffect(
    () => () => {
      faceTimers.current.forEach((id) => window.clearTimeout(id))
    },
    [],
  )

  const clearFaceTimers = () => {
    faceTimers.current.forEach((id) => window.clearTimeout(id))
    faceTimers.current = []
  }

  /** 半屏人脸：模拟活体检测；失败轻提示并停留本页，成功写回草稿后进入对公账户 */
  const startFace = () => {
    clearFaceTimers()
    setFaceStage('scanning')
    setFaceStep(0)
    const at = (fn: () => void, delay: number) => {
      faceTimers.current.push(window.setTimeout(fn, delay))
    }
    at(() => setFaceStep(1), 1200)
    at(() => setFaceStep(2), 2400)
    at(() => {
      if (faceReview === 'failed') {
        setFaceOpen(false)
        setToast('人脸识别未通过，请重新识别')
        return
      }
      const next = {
        ...draftRef.current,
        legal: { ...draftRef.current.legal, faceVerified: true },
      }
      saveEnterpriseKycDraft(next)
      setFaceStage('success')
      setToast('人脸识别已通过')
      at(() => {
        setFaceOpen(false)
        navigate(paths.meEnterpriseStepBank)
      }, 1000)
    }, 4000)
  }

  // 评审面板切换「识别通过 / 识别失败」时立即跑一遍半屏，让切换本身即有反馈。
  // 评审面板经 URL 参数整页重载，故挂载时带非 auto 值也视为一次切换。
  const appliedFaceReview = useRef('auto')
  useEffect(() => {
    if (faceReview === 'auto') {
      appliedFaceReview.current = 'auto'
      return
    }
    if (appliedFaceReview.current === faceReview) return
    appliedFaceReview.current = faceReview
    setFaceOpen(true)
    startFace()
    // startFace 依赖 faceReview，按值变化触发即可
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faceReview])

  // 返回回企业「我的」；人脸识别在「保存并下一步」时以半屏弹出
  const prevPath = routePath('me.enterpriseHome')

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

  const status = member.kycStatus
  /** 待初审 / 初审中 / 待打款验证：资料只读，修改需联系客服 */
  const locked = status === 'pending' || status === 'reviewing' || status === 'pending-bank'
  const rejectCategories = member.kycRejectCategories ?? []
  const b = draft.baseInfo
  const l = draft.legal
  // 基础字段 + 证件照是否完整
  const baseComplete = Boolean(
    b.companyName?.trim() &&
    b.creditCode?.trim() &&
    b.legalName?.trim() &&
    b.legalIdNo?.trim() &&
    b.legalPhone?.trim() &&
    draft.license.front.length > 0 &&
    l.idFront.length > 0 &&
    l.idBack.length > 0 &&
    l.holdPhoto.length > 0,
  )
  // 3 份协议是否都勾选
  const agreementsChecked = Boolean(
    draft.agreements.customerId && draft.agreements.aml && draft.agreements.privacy,
  )

  const handleNext = () => {
    if (!baseComplete) {
      if (!draft.license.front.length) setToast('请先上传营业执照')
      else if (!b.companyName?.trim()) setToast('请填写企业名称')
      else if (!b.creditCode?.trim()) setToast('请填写统一社会信用代码')
      else if (!b.legalName?.trim()) setToast('请填写法人姓名')
      else if (!b.legalIdNo?.trim()) setToast('请填写法人身份证号')
      else if (!l.idFront.length) setToast('请上传法人身份证人像面')
      else if (!l.idBack.length) setToast('请上传法人身份证国徽面')
      else if (!l.holdPhoto.length) setToast('请上传手持身份证照片')
      else setToast('请补全必填信息')
      return
    }
    if (!agreementsChecked) {
      setToast('请先阅读并勾选三份协议')
      return
    }
    // 驳回后修改：点击「保存并下一步」即转草稿，需重新提交审核
    if (status === 'rejected') {
      revertEnterpriseKycToDraft(draft)
      setToast('修改已保存为草稿，请重新提交审核')
    } else {
      save()
    }
    // 评审切换了任何非「跟随真实」的人脸结果，都强制重跑半屏演示
    const forceFace = faceReview !== 'auto'
    if (draft.legal.faceVerified && !forceFace) {
      navigate(paths.meEnterpriseStepBank)
      return
    }
    setFaceOpen(true)
    startFace()
  }

  const handleLicenseChange = (files: string[]) => {
    update('license', { front: files })
    // 模拟 OCR：首次上传且企业名为空 → 自动填充全部
    if (files.length > 0 && !b.companyName?.trim()) {
      // 重新识别出的法人与已通过人脸的身份不一致时，人脸结果失效需重做
      if (
        draft.legal.faceVerified &&
        b.legalIdNo?.trim() &&
        b.legalIdNo.trim() !== MOCK_OCR_RESULT.legalIdNo
      ) {
        update('legal', { faceVerified: false })
      }
      update('baseInfo', {
        companyName: MOCK_OCR_RESULT.companyName,
        creditCode: MOCK_OCR_RESULT.creditCode,
        companyType: MOCK_OCR_RESULT.companyType,
        capital: MOCK_OCR_RESULT.capital,
        legalName: MOCK_OCR_RESULT.legalName,
        legalIdNo: MOCK_OCR_RESULT.legalIdNo,
        legalPhone: MOCK_OCR_RESULT.legalPhone,
      })
    }
  }

  const footer = locked ? (
    <Button block onClick={() => navigate(prevPath)}>
      返回我的
    </Button>
  ) : (
    <div className="space-y-3">
      {/* 3 份协议合并为一个勾选框 */}
      <AgreementCheck
        checked={draft.agreements.customerId && draft.agreements.aml && draft.agreements.privacy}
        onChange={(v) => update('agreements', { customerId: v, aml: v, privacy: v })}
        shape="circle"
        align="center"
      >
        <span className="text-caption text-muted-foreground">
          我已阅读并同意
          <TextLink
            onClick={() => navigate(paths.meAgreementCustomerEnterprise)}
            inline
            className="text-caption text-link"
          >
            《企业客户身份识别协议》
          </TextLink>
          <TextLink
            onClick={() => navigate(paths.meAgreementAmlEnterprise)}
            inline
            className="text-caption text-link"
          >
            《反洗钱告知书》
          </TextLink>
          <TextLink
            onClick={() => navigate(paths.meAgreementPrivacyEnterprise)}
            inline
            className="text-caption text-link"
          >
            《信息使用授权书》
          </TextLink>
        </span>
      </AgreementCheck>

      <div className="flex gap-3">
        <Button variant="tertiary" size="lg" className="flex-1" onClick={() => navigate(prevPath)}>
          返回
        </Button>
        <Button size="lg" className="flex-[2]" onClick={handleNext}>
          保存并下一步
        </Button>
      </div>
    </div>
  )

  const showReject =
    searchParams.get('reject') === '1' ||
    review.values.reject === 'show' ||
    (review.values.reject !== 'none' &&
      member.kycStatus === 'rejected' &&
      rejectCategories.includes('base-info'))
  const rejectReason =
    member.kycRemark || '营业执照或法人信息与工商登记不一致，请核对后重新提交。'

  return (
    <>
      <EnterpriseKycStepPage step="base-info" completedIndices={completedIndices} footer={footer}>
        {locked ? (
          <InlineNotice tone="info" title="资料审核中">
            <p className="text-caption leading-relaxed">
              企业资料正在审核中，暂不可修改。如需更正信息，请联系客服。
            </p>
          </InlineNotice>
        ) : null}

        {showReject ? (
          <InlineNotice tone="danger" title="认证未通过">
            <p className="text-caption leading-relaxed">{rejectReason}</p>
          </InlineNotice>
        ) : null}

        {/* 卡片 1：企业基本信息（营业执照 OCR + 企业字段） */}
        <Card padding="lg" className="space-y-4">
          <p className="text-body font-medium text-foreground flex items-center gap-1.5">
            <ImageIcon size={15} className="text-gold-600" />
            企业基本信息
          </p>

          {/* 大尺寸营业执照上传区 */}
          <PhotoUploader
            value={draft.license.front}
            onChange={handleLicenseChange}
            readOnly={locked}
            max={1}
            columns={1}
            aspect="wide"
            addLabel="点击上传营业执照"
            addIcon={ImageIcon}
            showCount={false}
            className="[&_button]:!h-[200px] [&_button]:!w-full [&_button]:!rounded-xl [&_button_svg]:!size-10 [&_button_span]:!text-sm"
          />

          <div className="h-px bg-border/60 -mx-1" />

          <div className="space-y-3">
            <FormField
              label="企业名称"
              required
              value={b.companyName}
              disabled={locked}
              placeholder="OCR 自动识别或手动输入"
              onChange={(v) => update('baseInfo', { companyName: v })}
            />
            <FormField
              label="统一社会信用代码"
              required
              value={b.creditCode}
              disabled={locked}
              placeholder="18 位统一社会信用代码"
              maxLength={18}
              onChange={(v) => update('baseInfo', { creditCode: v.toUpperCase() })}
            />
            <SelectField
              label="企业类型"
              value={b.companyType}
              disabled={locked}
              placeholder="请选择企业类型（选填）"
              options={[
                { label: '有限责任公司', value: '有限责任公司' },
                { label: '股份有限公司', value: '股份有限公司' },
                { label: '个体工商户', value: '个体工商户' },
                { label: '合伙企业', value: '合伙企业' },
                { label: '外商投资企业', value: '外商投资企业' },
                { label: '国有企业', value: '国有企业' },
                { label: '其他', value: '其他' },
              ]}
              onChange={(v) => update('baseInfo', { companyType: v })}
            />
            <FormField
              label="注册资本"
              value={b.capital}
              disabled={locked}
              placeholder="例如：人民币 100 万元（选填）"
              onChange={(v) => update('baseInfo', { capital: v })}
            />
          </div>
        </Card>

        {/* 卡片 2：法定代表人（证件 + 信息） */}
        <Card padding="lg" className="space-y-4">
          <p className="text-body font-medium text-foreground flex items-center gap-1.5">
            <User size={15} className="text-gold-600" />
            法定代表人
          </p>

          {/* 3 张证件照片一行 */}
          <div className="grid grid-cols-3 gap-2">
            <PhotoUploader
              value={l.idFront}
              onChange={(v) => update('legal', { idFront: v })}
              readOnly={locked}
              max={1}
              columns={1}
              aspect="wide"
              addLabel="人像面"
              showCount={false}
              className="[&_p]:hidden"
            />
            <PhotoUploader
              value={l.idBack}
              onChange={(v) => update('legal', { idBack: v })}
              readOnly={locked}
              max={1}
              columns={1}
              aspect="wide"
              addLabel="国徽面"
              showCount={false}
              className="[&_p]:hidden"
            />
            <PhotoUploader
              value={l.holdPhoto}
              onChange={(v) => update('legal', { holdPhoto: v })}
              readOnly={locked}
              max={1}
              columns={1}
              aspect="wide"
              addLabel="手持证"
              showCount={false}
              className="[&_p]:hidden"
            />
          </div>
          <p className="text-caption text-subtle-foreground">身份证人像面 / 国徽面 / 手持身份证</p>

          <div className="h-px bg-border/60 -mx-1" />

          <div className="space-y-3">
            <FormField
              label="姓名"
              required
              value={b.legalName}
              disabled={locked}
              placeholder="OCR 自动识别或手动输入"
              onChange={(v) => {
                if (draft.legal.faceVerified && v.trim() !== b.legalName.trim()) {
                  update('legal', { faceVerified: false })
                }
                update('baseInfo', { legalName: v })
              }}
            />
            <FormField
              label="身份证号"
              required
              value={b.legalIdNo}
              disabled={locked}
              placeholder="18 位身份证号"
              maxLength={18}
              onChange={(v) => {
                const nextId = v.toUpperCase()
                if (draft.legal.faceVerified && nextId.trim() !== b.legalIdNo.trim()) {
                  update('legal', { faceVerified: false })
                }
                update('baseInfo', { legalIdNo: nextId })
              }}
            />
            <FormField
              label="手机号"
              required
              value={b.legalPhone}
              disabled={locked}
              placeholder="11 位手机号"
              inputMode="numeric"
              maxLength={11}
              onChange={(v) => update('baseInfo', { legalPhone: v.replace(/\D/g, '') })}
            />
          </div>
        </Card>
      </EnterpriseKycStepPage>

      {/* 法人人脸识别半屏：失败轻提示停留本页，成功写回草稿进入对公账户 */}
      <BottomSheet
        open={faceOpen}
        onClose={() => {
          clearFaceTimers()
          setFaceOpen(false)
        }}
        title="法人人脸识别"
        subtitle="请将法人面部置于框内，按提示完成动作"
      >
        <div className="relative mx-auto aspect-square w-full max-w-64 overflow-hidden rounded-lg bg-ink-900">
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={cn(
                'flex h-44 w-36 items-center justify-center rounded-full border-2 border-dashed border-paper/50',
                faceStage === 'scanning' && 'animate-pulse',
              )}
            >
              <ScanFace size={52} strokeWidth={1.2} className="text-paper/40" aria-hidden="true" />
            </div>
          </div>
          {faceStage === 'scanning' ? (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-900 via-ink-900/85 to-transparent px-4 pb-5 pt-10 text-center">
              <p className="text-body-strong text-paper">
                {faceStep === 0 ? '请将法人面部置于框内' : `请${FACE_STEPS[faceStep]}`}
              </p>
              <p className="mt-1 text-caption text-paper/70">保持光线充足，面部不要离开识别框</p>
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary">
                <Check size={28} className="text-primary-foreground" aria-hidden="true" />
              </span>
              <p className="text-body-strong text-paper">识别成功</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-center gap-8">
          {FACE_STEPS.map((label, index) => (
            <div key={label} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full text-caption',
                  index <= faceStep || faceStage === 'success'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-surface-2 text-subtle-foreground',
                )}
              >
                {index < faceStep || faceStage === 'success' ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  'text-caption',
                  index === faceStep && faceStage === 'scanning'
                    ? 'text-foreground'
                    : 'text-subtle-foreground',
                )}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </BottomSheet>

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
