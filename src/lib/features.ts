import { readMember } from '@/mocks/member'

/**
 * 演示身份：个人用户进个人买金，企业用户进企业买金。
 * 身份由当前登录账号的客户类型决定：
 * 左栏「个人用户 / 企业用户」本质是切换演示账号 A / B。
 */
export type DemoIdentity = 'individual' | 'enterprise'

/** 页面订阅最终身份：跟随当前登录账号的客户类型（未登录默认个人） */
export function useIdentity(): DemoIdentity {
  return readMember()?.customerType === 'enterprise' ? 'enterprise' : 'individual'
}
