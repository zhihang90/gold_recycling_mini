import type { RouteMeta } from '../manifest'
import type { ReviewStateGroup } from '../reviewStateTypes'

/** auth 模块路由：id / 路径 / 菜单元数据 */

export const routes = [
  {
    id: 'login',
    audience: 'common',
    path: '/login',
    label: '注册 / 登录',
    pageTitle: '用户登录',
    group: '登录与协议',
    section: '注册登录',
    order: 1,
    page: 'Login',
  },

  {
    id: 'login.agreement.service',
    audience: 'common',
    path: '/login/agreement/service',
    label: '用户协议',
    pageTitle: '用户协议',
    group: '登录与协议',
    section: '注册登录',
    order: 1.1,
    page: 'AgreementDoc',
    visual: false,
  },

  {
    id: 'login.agreement.privacy',
    audience: 'common',
    path: '/login/agreement/privacy',
    label: '隐私政策',
    pageTitle: '隐私政策',
    group: '登录与协议',
    section: '注册登录',
    order: 1.2,
    page: 'AgreementDoc',
    visual: false,
  },

  {
    id: 'me.agreement.enterprise.customer',
    audience: 'enterprise',
    path: '/agreement/customer-enterprise',
    label: '企业客户身份识别协议',
    pageTitle: '企业客户身份识别协议',
    group: '我的 Tab',
    section: '企业认证',
    order: 22,
    page: 'AgreementDoc',
    visual: false,
  },

  {
    id: 'me.agreement.enterprise.aml',
    audience: 'enterprise',
    path: '/agreement/aml-enterprise',
    label: '反洗钱告知书（企业）',
    pageTitle: '反洗钱告知书（企业）',
    group: '我的 Tab',
    section: '企业认证',
    order: 22,
    page: 'AgreementDoc',
    visual: false,
  },

  {
    id: 'me.agreement.enterprise.privacy',
    audience: 'enterprise',
    path: '/agreement/privacy-enterprise',
    label: '信息使用授权书（企业）',
    pageTitle: '信息使用授权书（企业）',
    group: '我的 Tab',
    section: '企业认证',
    order: 22,
    page: 'AgreementDoc',
    visual: false,
  },
] as const satisfies readonly RouteMeta[]

/** auth 模块页面内的评审状态 */
export const states: Record<string, ReviewStateGroup[]> = {
  login: [
    {
      id: 'fill',
      label: '表单填写',
      hint: '空表单 / 已填手机号；验证码默认填充 123456',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'empty', label: '空表单' },
        { value: 'filled', label: '已填手机号' },
      ],
    },
    {
      id: 'code',
      label: '验证码状态',
      hint: '已发送时展示 60 秒重新获取倒计时',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unsent', label: '未发送' },
        { value: 'sent', label: '已发送（倒计时）' },
      ],
    },
    {
      id: 'agree',
      label: '协议勾选',
      hint: '未勾选时点击登录会展示协议提示',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '跟随真实' },
        { value: 'unchecked', label: '未勾选' },
        { value: 'checked', label: '已勾选' },
      ],
    },
    {
      id: 'error',
      label: '错误提示',
      hint: '直接展示手机号 / 验证码 / 协议错误文案',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '无错误' },
        { value: 'phone', label: '手机号错误' },
        { value: 'code', label: '验证码错误' },
        { value: 'agreement', label: '未勾选协议' },
      ],
    },
    {
      id: 'submit',
      label: '提交状态',
      hint: '登录中按钮转圈并禁用',
      defaultValue: 'auto',
      options: [
        { value: 'auto', label: '可提交' },
        { value: 'submitting', label: '登录中' },
      ],
    },
  ],
}
