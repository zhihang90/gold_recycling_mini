import { STORAGE_KEYS } from './keys'
import { images } from '@/assets/images'
import { isPhoneNumber, isIdCard } from '@/lib/validation'
import { readSession, removeSession, writeSession } from './storage'

/** 客户类型 */
type CustomerType = 'individual' | 'enterprise'

/** KYC 审核状态（架构文档 §状态机） */
export type KycStatus =
  | 'draft' // 0 草稿
  | 'pending' // 1 待初审
  | 'reviewing' // 2 初审中
  | 'pending-bank' // 3 待打款验证
  | 'passed' // 4 已通过
  | 'rejected' // 5 已驳回

/** 企业基本信息（含法人信息，OCR 从营业执照自动识别） */
interface EnterpriseBaseInfo {
  companyName: string
  creditCode: string // 统一社会信用代码 18 位
  companyType: string // 下拉选填
  capital: string // 注册资本 选填
  // 法定代表人（OCR 自动带出，可手动调整）
  legalName: string
  legalIdNo: string
  legalPhone: string
}

/** 营业执照照片 */
interface EnterpriseLicensePhotos {
  front: string[] // 必填，正面
  back: string[] // 选填，反面
}

/** 法定代表人信息（保留字段，兼容旧代码；已合进 base-info 页） */
interface EnterpriseLegalPerson {
  name: string
  idNo: string
  phone: string
  idFront: string[]
  idBack: string[]
  holdPhoto: string[]
  faceVerified: boolean
}

/** 对公银行账户 */
interface EnterpriseBankAccount {
  bankName: string // 开户行名称（含支行）
  accountNo: string // 对公账号
  /** 打款验证状态 */
  verifyStatus: 'pending' | 'waiting' | 'verified' | 'failed'
  /** 系统打出的金额（发起打款时后端返回） */
  verifyAmount?: number
  /** 用户输入的确认金额 */
  userAmount?: number
}

/** 企业客户完整 KYC 信息 */
export interface EnterpriseKyc {
  baseInfo: EnterpriseBaseInfo
  license: EnterpriseLicensePhotos
  legal: EnterpriseLegalPerson
  bank: EnterpriseBankAccount
  /** 3 份协议勾选 */
  agreements: {
    customerId: boolean
    aml: boolean
    privacy: boolean
  }
}

/** 扩展后的 Member：兼容已有 realNameAuth + 新增企业客户字段 */
export interface Member {
  phone: string
  loginAt: number
  /** 用户昵称；未设置时展示默认昵称 */
  nickname?: string
  /** 客户类型；缺失或 individual = 个人 */
  customerType?: CustomerType
  /** 个人实名认证信息 */
  realNameAuth?: RealNameAuth
  /** 企业客户 KYC 信息 */
  enterpriseKyc?: EnterpriseKyc
  /** KYC 审核状态 */
  kycStatus?: KycStatus
  /** 审核备注（驳回原因等） */
  kycRemark?: string
  /** 驳回问题类别：驳回消息据此定位到企业信息页或对公账户页，可多选 */
  kycRejectCategories?: ('base-info' | 'bank')[]
  /** 提交时间 */
  kycSubmitAt?: number
}

export interface RealNameAuth {
  name: string
  idNo: string
  /** 港澳通行证号码，选填 */
  permitNo?: string
  /** 认证时上传的证件照片，详情页只读展示 */
  idFront?: string[]
  idBack?: string[]
  permitFront?: string[]
  permitBack?: string[]
  verifiedAt: number
  /** 人脸核验通过时间 */
  faceVerifiedAt?: number
  /** 电子签开通信息；电子签完成是个人实名最终通过的必要条件 */
  eSignOpenedAt?: number
  eSignPhone?: string
}

/** 人脸与电子签步骤的暂存信息：电子签完成后才写入最终实名状态 */
interface PendingRealNameAuth {
  name: string
  idNo: string
  phone: string
  permitNo?: string
  idFront?: string[]
  idBack?: string[]
  permitFront?: string[]
  permitBack?: string[]
  faceVerifiedAt?: number
}

export function savePendingRealNameAuth(auth: PendingRealNameAuth) {
  writeSession(STORAGE_KEYS.PENDING_AUTH, auth)
}

export function markPendingRealNameFaceVerified(): PendingRealNameAuth | null {
  const auth = readPendingRealNameAuth()
  if (!auth) return null
  const next = { ...auth, faceVerifiedAt: Date.now() }
  writeSession(STORAGE_KEYS.PENDING_AUTH, next)
  return next
}

/** 读取人脸核验暂存信息；缺失时由人脸页使用兜底数据 */
export function readPendingRealNameAuth(): PendingRealNameAuth | null {
  const auth = readSession<PendingRealNameAuth>(STORAGE_KEYS.PENDING_AUTH)
  return auth && auth.name && auth.idNo ? auth : null
}
export function clearPendingRealNameAuth() {
  removeSession(STORAGE_KEYS.PENDING_AUTH)
}

/** 演示预填：个人实名快速展示 */
export const DEMO_REAL_NAME = {
  name: '张三',
  idNo: '440300199001011234',
  photos: {
    front: [images.idCardFront],
    back: [images.idCardBack],
  },
}

/** 演示账号 A：个人用户（个人实名已通过，完整样例） */
export const DEMO_INDIVIDUAL_PHONE = '13800138000'

/** 演示账号 B：企业用户（企业认证已通过，完整样例） */
export const DEMO_ENTERPRISE_PHONE = '13900139000'

/** 是否为内置演示账号：登录页禁止用这两个号码，避免覆盖演示样例 */
export function isDemoAccount(phone: string) {
  return phone === DEMO_INDIVIDUAL_PHONE || phone === DEMO_ENTERPRISE_PHONE
}

/** 旧版本企业演示主体（安盛华）的会话数据判定，用于自动迁移到当前样例 */
function isStaleEnterpriseDemo(member: Member) {
  const base = member.enterpriseKyc?.baseInfo
  return (
    member.nickname === '安盛华采购部' ||
    Boolean(base?.companyName?.includes('安盛华')) ||
    base?.creditCode === '91440300MA5D8X9X8X'
  )
}

/** 登录态只保存在当前浏览器会话，刷新保留、关闭标签页后失效 */
export function readMember(): Member | null {
  const member = readSession<Member>(STORAGE_KEYS.MEMBER)
  if (!member || !isPhoneNumber(member.phone)) return null
  // 企业演示账号的样例主体随版本更新：旧会话中的过期主体自动迁移，避免继续展示旧品牌
  if (member.phone === DEMO_ENTERPRISE_PHONE && isStaleEnterpriseDemo(member)) {
    const next = demoEnterpriseMember()
    writeSession(STORAGE_KEYS.MEMBER, next)
    return next
  }
  return member
}
export function saveMember(phone: string) {
  // 企业演示账号 B：企业认证已通过，采购主体信息完整
  if (phone === DEMO_ENTERPRISE_PHONE) {
    writeSession(STORAGE_KEYS.MEMBER, demoEnterpriseMember())
    return
  }
  // 个人演示账号 A：个人实名已通过，完整样例
  if (phone === DEMO_INDIVIDUAL_PHONE) {
    writeSession(STORAGE_KEYS.MEMBER, demoIndividualMember())
    return
  }
  // 登录用户 C：新账号，默认未实名
  writeSession(STORAGE_KEYS.MEMBER, { phone, loginAt: Date.now() })
}
export function clearMember() {
  // 只退出登录态，保留各账号自己的业务数据分区，下次登录同号码可恢复
  removeSession(STORAGE_KEYS.MEMBER)
  removeSession(STORAGE_KEYS.PENDING_AUTH)
}

type EnterpriseAuthStatus = KycStatus | 'unstarted'

type AuthIdentity = 'none' | 'individual' | 'enterprise'

export interface AuthSummary {
  identity: AuthIdentity
  status: EnterpriseAuthStatus | 'in-progress'
  label: string
}

/** 企业认证状态文案：个人/企业互斥，这里只负责企业侧 */
function enterpriseSummary(member: Member): AuthSummary {
  const status = member.kycStatus ?? 'draft'
  const label =
    status === 'passed'
      ? '企业已认证'
      : status === 'rejected'
        ? '企业认证已驳回'
        : '企业认证中'
  return { identity: 'enterprise', status, label }
}

/**
 * 统一认证身份：一个账号只对应个人或企业其中一种。
 * 兼容早期同时存在个人实名与企业草稿的数据：个人已实名时优先按个人处理。
 */
export function getAuthSummary(member: Member | null): AuthSummary {
  if (!member) return { identity: 'none', status: 'unstarted', label: '未认证' }

  if (member.customerType === 'enterprise') return enterpriseSummary(member)

  if (member.customerType === 'individual' || member.realNameAuth?.verifiedAt) {
    return member.realNameAuth?.verifiedAt
      ? { identity: 'individual', status: 'passed', label: '个人已认证' }
      : { identity: 'individual', status: 'in-progress', label: '个人认证中' }
  }

  if (member.enterpriseKyc || member.kycStatus) return enterpriseSummary(member)

  return { identity: 'none', status: 'unstarted', label: '未认证' }
}

/** 认证类型：确认后立即写入 customerType，之后不可变更 */
export type AuthType = 'individual' | 'enterprise'

export function chooseAuthType(type: AuthType): Member {
  const member = readMember()
  if (!member) throw new Error('请先登录')
  const summary = getAuthSummary(member)
  if (summary.identity !== 'none' && summary.identity !== type) {
    throw new Error('认证类型选定后不可变更')
  }
  if (summary.identity === type) {
    return member
  }
  const updated: Member = { ...member, customerType: type }
  writeSession(STORAGE_KEYS.MEMBER, updated)
  return updated
}

/** 已认证个人后，企业认证相关写入一律拒绝 */
function isPersonalLocked(member: Member) {
  return member.customerType === 'individual' && Boolean(member.realNameAuth?.verifiedAt)
}

/** 企业认证状态与个人实名分开判断，兼容早期仅有企业草稿的登录数据。 */
export function getEnterpriseAuthStatus(member: Member | null): EnterpriseAuthStatus {
  if (member?.customerType === 'enterprise') return member.kycStatus ?? 'draft'
  return member?.enterpriseKyc ? 'draft' : 'unstarted'
}

/** 个人实名或企业认证任一通过，即已完成平台客户身份识别。 */
export function isMemberVerified(member: Member | null): boolean {
  return Boolean(
    member?.realNameAuth?.verifiedAt ||
    (member?.customerType === 'enterprise' && member.kycStatus === 'passed'),
  )
}

/** 提交个人实名：账号类型固定为个人，不再允许变更为企业。 */
export function submitRealNameAuth(
  name: string,
  idNo: string,
  permitNo?: string,
  photos?: { idFront?: string[]; idBack?: string[]; permitFront?: string[]; permitBack?: string[] },
  options?: { phone: string; faceVerifiedAt?: number },
): Member {
  if (!name.trim() || name.trim().length < 2) throw new Error('请输入真实姓名')
  if (!isIdCard(idNo)) throw new Error('身份证号格式不正确')
  const member = readMember()
  if (!member) throw new Error('请先登录')
  if (member.customerType === 'enterprise') {
    throw new Error('当前账号已选择企业认证，不能变更为个人认证')
  }
  // 人脸核验会二次提交；未传该参数时保留表单阶段填写的通行证号码
  const nextPermitNo =
    permitNo === undefined ? member.realNameAuth?.permitNo : permitNo.trim() || undefined
  const realNameAuth: RealNameAuth = {
    name: name.trim(),
    idNo: idNo.trim(),
    verifiedAt: Date.now(),
    faceVerifiedAt: options?.faceVerifiedAt ?? Date.now(),
  }
  if (options) {
    realNameAuth.eSignOpenedAt = Date.now()
    realNameAuth.eSignPhone = options.phone
  }
  if (nextPermitNo) realNameAuth.permitNo = nextPermitNo
  // 人脸核验会二次提交；未传照片时保留表单阶段已上传的证件照
  const prev = member.realNameAuth
  const idFront = photos?.idFront?.length ? photos.idFront : prev?.idFront
  const idBack = photos?.idBack?.length ? photos.idBack : prev?.idBack
  const permitFront = photos?.permitFront?.length ? photos.permitFront : prev?.permitFront
  const permitBack = photos?.permitBack?.length ? photos.permitBack : prev?.permitBack
  if (idFront) realNameAuth.idFront = idFront
  if (idBack) realNameAuth.idBack = idBack
  if (permitFront) realNameAuth.permitFront = permitFront
  if (permitBack) realNameAuth.permitBack = permitBack
  const updated: Member = {
    ...member,
    customerType: 'individual',
    realNameAuth,
  }
  writeSession(STORAGE_KEYS.MEMBER, updated)
  return updated
}

/** 提交企业 KYC 初审：资料、人脸、对公账户与协议齐全即可，不要求先完成打款验证 */
export function submitEnterpriseKyc(kyc: EnterpriseKyc): Member {
  // 基础校验
  if (!kyc.baseInfo.companyName?.trim()) throw new Error('请输入企业名称')
  if (!/^[0-9A-HJ-NPQRTUWXY]{18}$/i.test(kyc.baseInfo.creditCode))
    throw new Error('统一社会信用代码格式不正确')
  if (!kyc.legal.faceVerified) throw new Error('请完成法人人脸核验')
  if (kyc.license.front.length === 0) throw new Error('请上传营业执照正面')
  if (!kyc.bank.bankName?.trim()) throw new Error('请填写对公开户行')
  if (!kyc.bank.accountNo?.trim()) throw new Error('请填写对公银行账号')
  if (!(kyc.agreements.customerId && kyc.agreements.aml && kyc.agreements.privacy)) {
    throw new Error('请勾选全部协议')
  }

  const member = readMember()
  if (!member) throw new Error('请先登录')
  if (isPersonalLocked(member)) {
    throw new Error('当前账号已认证为个人用户，不能变更为企业认证')
  }

  const updated: Member = {
    ...member,
    customerType: 'enterprise',
    enterpriseKyc: kyc,
    kycStatus: 'pending',
    kycSubmitAt: Date.now(),
    kycRemark: '企业认证初审中',
    kycRejectCategories: undefined,
  }
  writeSession(STORAGE_KEYS.MEMBER, updated)
  return updated
}

/** 修改资料后转草稿：原审核与打款作废，已填字段保留 */
export function revertEnterpriseKycToDraft(kyc: EnterpriseKyc): Member {
  const member = readMember()
  if (!member) throw new Error('请先登录')
  const updated: Member = {
    ...member,
    customerType: 'enterprise',
    enterpriseKyc: {
      ...kyc,
      bank: {
        ...kyc.bank,
        verifyStatus: 'pending',
        verifyAmount: undefined,
        userAmount: undefined,
      },
    },
    kycStatus: 'draft',
    kycRemark: undefined,
    kycRejectCategories: undefined,
    kycSubmitAt: undefined,
  }
  writeSession(STORAGE_KEYS.MEMBER, updated)
  return updated
}

/** 对公打款金额验证通过：企业认证自动通过并开通企业钱包，不再终审 */
export function completeEnterpriseKyc(kyc: EnterpriseKyc): Member {
  if (kyc.bank.verifyStatus !== 'verified') throw new Error('请完成对公账户打款验证')

  const member = readMember()
  if (!member) throw new Error('请先登录')

  const updated: Member = {
    ...member,
    customerType: 'enterprise',
    enterpriseKyc: kyc,
    kycStatus: 'passed',
    kycSubmitAt: member.kycSubmitAt ?? Date.now(),
    kycRemark: '企业认证已通过',
    kycRejectCategories: undefined,
  }
  writeSession(STORAGE_KEYS.MEMBER, updated)
  return updated
}

/** 读取当前登录用户的企业 KYC 草稿（含已提交的最终版） */
export function readEnterpriseKyc(): EnterpriseKyc | null {
  return readMember()?.enterpriseKyc ?? null
}

/** 更新企业 KYC 草稿（暂存功能）；已认证个人的账号不写入，避免变更身份 */
export function saveEnterpriseKycDraft(kyc: EnterpriseKyc): Member {
  const member = readMember()
  if (!member) throw new Error('请先登录')
  if (isPersonalLocked(member)) return member
  const updated: Member = {
    ...member,
    customerType: 'enterprise',
    enterpriseKyc: kyc,
    kycStatus: member.customerType === 'enterprise' ? (member.kycStatus ?? 'draft') : 'draft',
  }
  writeSession(STORAGE_KEYS.MEMBER, updated)
  return updated
}

/** 昵称展示：未设置时按手机尾号生成默认昵称 */
export function readNickname(member: Member | null): string {
  if (!member) return ''
  return member.nickname || `黄金用户 ${member.phone.slice(-4)}`
}

/** 修改昵称：1-12 个字符，去掉首尾空格后保存 */
export function saveNickname(nickname: string): Member {
  const name = nickname.trim()
  if (!name) throw new Error('请输入昵称')
  if (name.length > 12) throw new Error('昵称最多 12 个字符')
  const member = readMember()
  if (!member) throw new Error('请先登录')
  const updated: Member = { ...member, nickname: name }
  writeSession(STORAGE_KEYS.MEMBER, updated)
  return updated
}

/* ========== 企业 KYC 默认草稿 ========== */

export function emptyEnterpriseKyc(): EnterpriseKyc {
  return {
    baseInfo: {
      companyName: '',
      creditCode: '',
      companyType: '',
      capital: '',
      legalName: '',
      legalIdNo: '',
      legalPhone: '',
    },
    license: { front: [], back: [] },
    legal: {
      name: '',
      idNo: '',
      phone: '',
      idFront: [],
      idBack: [],
      holdPhoto: [],
      faceVerified: false,
    },
    bank: {
      bankName: '',
      accountNo: '',
      verifyStatus: 'pending',
    },
    agreements: { customerId: false, aml: false, privacy: false },
  }
}

/** 演示预填：直接进入企业认证页面时展示，避免空白表单 */
export const MOCK_ENTERPRISE_KYC: EnterpriseKyc = {
  baseInfo: {
    companyName: '周大福珠宝集团有限公司',
    creditCode: '91440300MA5FQ8XK2P',
    companyType: '有限责任公司',
    capital: '500 万元',
    legalName: '张三',
    legalIdNo: '440300199001011234',
    legalPhone: '13800138000',
  },
  license: {
    front: ['https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600'],
    back: [],
  },
  legal: {
    name: '张三',
    idNo: '440300199001011234',
    phone: '13800138000',
    idFront: [images.idCardFront],
    idBack: [images.idCardBack],
    holdPhoto: ['https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600'],
    faceVerified: false, // 人脸未核验 → 停在 legal 步
  },
  bank: {
    bankName: '中国工商银行深圳福田支行',
    accountNo: '4000023409200078901',
    verifyStatus: 'pending',
  },
  agreements: { customerId: false, aml: false, privacy: false },
}

/**
 * 直接进入企业认证页面时的 mock 兜底：只补齐空白区块，已有数据优先。
 * 用于开发/领导免填表预览页面，不会覆盖流程中已填写的内容。
 */
export function withEnterpriseMock(current: EnterpriseKyc | null): EnterpriseKyc {
  const mock = MOCK_ENTERPRISE_KYC
  if (!current) {
    return {
      baseInfo: { ...mock.baseInfo },
      license: { front: [...mock.license.front], back: [...mock.license.back] },
      legal: {
        ...mock.legal,
        idFront: [...mock.legal.idFront],
        idBack: [...mock.legal.idBack],
        holdPhoto: [...mock.legal.holdPhoto],
      },
      bank: { ...mock.bank },
      agreements: { ...mock.agreements },
    }
  }
  return {
    baseInfo: current.baseInfo?.companyName?.trim() ? current.baseInfo : mock.baseInfo,
    license: current.license?.front.length ? current.license : mock.license,
    legal: current.legal?.idFront.length
      ? current.legal
      : { ...mock.legal, faceVerified: current.legal?.faceVerified ?? false },
    bank: current.bank?.bankName?.trim() ? current.bank : mock.bank,
    agreements: current.agreements ?? mock.agreements,
  }
}

// ============ 演示身份数据 ============

/**
 * 企业用户演示数据：企业认证已通过，法人实名、对公账户、三份协议均已就绪。
 * 企业买金页与企业专属流程都从这里取主体信息，不依赖个人实名状态。
 */
function demoEnterpriseMember(): Member {
  const now = Date.now()
  return {
    phone: DEMO_ENTERPRISE_PHONE,
    loginAt: now,
    nickname: '周大福采购部',
    customerType: 'enterprise',
    enterpriseKyc: {
      ...MOCK_ENTERPRISE_KYC,
      legal: { ...MOCK_ENTERPRISE_KYC.legal, faceVerified: true },
      bank: { ...MOCK_ENTERPRISE_KYC.bank, verifyStatus: 'verified' },
      agreements: { customerId: true, aml: true, privacy: true },
    },
    /** 演示账号 B：企业认证已完成，用于展示企业版成品 */
    kycStatus: 'passed',
    kycSubmitAt: now,
    kycRemark: '企业认证已通过',
  }
}

/** 演示账号 A：个人实名已完成，用于展示个人版成品 */
function demoIndividualMember(): Member {
  const now = Date.now()
  return {
    phone: DEMO_INDIVIDUAL_PHONE,
    loginAt: now,
    nickname: DEMO_REAL_NAME.name,
    customerType: 'individual',
    realNameAuth: {
      name: DEMO_REAL_NAME.name,
      idNo: DEMO_REAL_NAME.idNo,
      idFront: DEMO_REAL_NAME.photos.front,
      idBack: DEMO_REAL_NAME.photos.back,
      verifiedAt: now,
      faceVerifiedAt: now,
      eSignOpenedAt: now,
      eSignPhone: DEMO_INDIVIDUAL_PHONE,
    },
  }
}

// ============ 会员等级 ============

type MemberLevelId = 'L1' | 'L2' | 'L3' | 'L4'

interface MemberLevel {
  id: MemberLevelId
  name: string
  /** 单日累计买入限额（元） */
  dailyLimit: number
  /** 升级条件 */
  condition: string
  /** 升级所需累计买入金额（元） */
  threshold: number
}

export const MEMBER_LEVELS: MemberLevel[] = [
  { id: 'L1', name: '普通会员', dailyLimit: 50000, condition: '注册登录即达成', threshold: 0 },
  {
    id: 'L2',
    name: '白银会员',
    dailyLimit: 200000,
    condition: '累计买入满 10 万',
    threshold: 100000,
  },
  {
    id: 'L3',
    name: '黄金会员',
    dailyLimit: 1000000,
    condition: '累计买入满 50 万',
    threshold: 500000,
  },
  {
    id: 'L4',
    name: '铂金会员',
    dailyLimit: 5000000,
    condition: '累计买入满 200 万',
    threshold: 2000000,
  },
]

/** 注册登录即普通会员；等级由平台按累计买入金额评定，原型固定展示 L1 */
export function readMemberLevel(): MemberLevel {
  return MEMBER_LEVELS[0]
}

/** 下一档等级，用于提示升级门槛 */
export function nextMemberLevel(current: MemberLevel): MemberLevel | null {
  return MEMBER_LEVELS.find((level) => level.threshold > current.threshold) ?? null
}
