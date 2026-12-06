import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'

/** kyc 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'me.auth.type',
    audience: 'common',
    /** 认证类型选择：个人/企业二选一，确认后不可变更 */
    path: '/me/auth/type',
    label: '认证类型选择',
    pageTitle: '实名认证',
    group: '我的 Tab',
    section: '个人认证',
    order: 19,
    page: 'AuthTypeSelect',
    visual: false,
  },

  {
    id: 'me.auth',
    audience: 'individual',
    path: '/me/auth',
    label: '实名认证',
    group: '我的 Tab',
    section: '个人认证',
    order: 20,
    page: 'RealNameAuth',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.enterprise',
    audience: 'enterprise',
    path: '/me/enterprise',
    label: '企业认证（hub）',
    pageTitle: '企业认证',
    group: '我的 Tab',
    section: '企业认证',
    order: 22,
    page: 'EnterpriseAuth',
    hidden: true,
    visual: false,
  },

  {
    id: 'me.enterprise.base-info',
    audience: 'enterprise',
    path: '/me/enterprise/base-info',
    label: '填写基本信息',
    pageTitle: '企业基本信息',
    group: '我的 Tab',
    section: '企业认证',
    order: 23,
    page: 'EnterpriseStepBaseInfo',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.enterprise.bank',
    audience: 'enterprise',
    path: '/me/enterprise/bank',
    label: '填写对公账户',
    pageTitle: '对公账户',
    group: '我的 Tab',
    section: '企业认证',
    order: 25,
    page: 'EnterpriseStepBank',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.enterprise.bankVerify',
    audience: 'enterprise',
    path: '/me/enterprise/bank-verify',
    label: '打款验证',
    pageTitle: '打款验证',
    group: '我的 Tab',
    section: '企业认证',
    order: 26,
    page: 'EnterpriseStepBankVerify',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.enterprise.status',
    audience: 'enterprise',
    path: '/me/kyc/status',
    label: '认证成功',
    pageTitle: '认证成功',
    group: '我的 Tab',
    section: '企业认证',
    order: 27,
    page: 'EnterpriseKycStatus',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.enterprise.detail',
    audience: 'enterprise',
    path: '/me/kyc/detail',
    label: '企业认证详情',
    pageTitle: '企业认证详情',
    group: '我的 Tab',
    section: '企业认证',
    order: 27.5,
    page: 'EnterpriseAuthDetail',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.authFace',
    audience: 'individual',
    path: '/me/auth/face',
    label: '人脸识别',
    group: '我的 Tab',
    section: '个人认证',
    order: 21,
    page: 'RealNameAuthFace',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.auth.esign',
    audience: 'individual',
    path: '/me/auth/esign',
    label: '开通电子签',
    pageTitle: '开通电子签',
    group: '我的 Tab',
    section: '个人认证',
    order: 21.2,
    menuPath: '/me/auth/esign?demo=ready',
    page: 'RealNameAuthESign',
    visual: false,
    flowStep: true,
  },

  {
    id: 'me.auth.detail',
    audience: 'individual',
    path: '/me/auth/detail',
    label: '实名认证详情',
    pageTitle: '实名认证详情',
    group: '我的 Tab',
    section: '个人认证',
    order: 21.5,
    page: 'RealNameAuthDetail',
    visual: false,
    flowStep: true,
  },
] as const satisfies readonly RouteMeta[]

/** kyc 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  'me.auth': [
    {
      id: 'submit',
      label: '提交结果',
      hint: '正常提交进入人脸识别；提交失败仅轻提示并停留本页',
      defaultValue: 'normal',
      options: [
        { value: 'normal', label: '正常提交' },
        { value: 'fail', label: '提交失败' },
      ],
    },
  ],

  'me.authFace': [
    {
      id: 'result',
      label: '识别结果',
      hint: '正常自动识别通过；失败态展示「再试一次」，点击后回到识别中并自动成功',
      defaultValue: 'normal',
      options: [
        { value: 'normal', label: '正常识别' },
        { value: 'failed', label: '人脸识别失败' },
      ],
    },
  ],

  'me.enterprise.detail': [
    {
      id: 'status',
      label: '认证状态',
      hint: '未提交 / 待初审 / 初审中 / 待打款验证 / 已驳回 / 已认证',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unstarted', label: '未提交' },
        { value: 'pending', label: '待初审' },
        { value: 'reviewing', label: '初审中' },
        { value: 'pending-bank', label: '待打款验证' },
        { value: 'rejected', label: '已驳回' },
        { value: 'passed', label: '已认证' },
      ],
    },
  ],

  'me.enterprise.base-info': [
    {
      id: 'face',
      label: '人脸识别',
      hint: '半屏人脸结果；失败仅轻提示并停留本页可重试',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'passed', label: '识别通过' },
        { value: 'failed', label: '识别失败' },
        { value: 'demo', label: '演示人脸识别' },
      ],
    },
    {
      id: 'reject',
      label: '驳回原因',
      hint: '展示初审驳回原因条，用于评审驳回后回到本页修改',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'none', label: '不展示' },
        { value: 'show', label: '展示驳回原因' },
      ],
    },
  ],

  'me.enterprise.bankVerify': [
    {
      id: 'state',
      label: '打款验证状态',
      hint: '提交后先展示审核中；初审通过并打款后才可回填金额',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'reviewing', label: '审核中' },
        { value: 'pending-pay', label: '待打款' },
        { value: 'waiting', label: '待验证（可回填）' },
        { value: 'failed', label: '验证失败' },
        { value: 'rejected', label: '已驳回' },
      ],
    },
  ],
}
