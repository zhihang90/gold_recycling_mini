import { createExternalStore } from '@/stores/createExternalStore'
import { readMember } from '@/mocks/member'

/**
 * 首期上线范围开关（原型评审用，不对外暴露为产品功能）。
 * 首期只上线投资金销售，黄金回收相关入口默认关闭；
 * 状态写 localStorage，评审时一开一关即可对比「首期形态」与「全量形态」。
 */
type FeatureKey = 'recycle'

const STORAGE_KEY = 'gold-recycling.features'

/** 首期不上线回收，默认关闭 */
const DEFAULTS: Record<FeatureKey, boolean> = { recycle: false }

function readStored(): Record<FeatureKey, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULTS }
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Record<FeatureKey, boolean>>) }
  } catch {
    return { ...DEFAULTS }
  }
}

const store = createExternalStore<Record<FeatureKey, boolean>>(readStored())

/** 页面订阅：开关变化时立即重渲染 */
export const useFeatures = store.useStore

export function setFeature(key: FeatureKey, on: boolean) {
  store.update((prev) => ({ ...prev, [key]: on }))
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store.getState()))
  } catch {
    // 隐私模式下降级为内存态
  }
}

/**
 * 演示身份：个人用户进个人买金，企业用户进企业买金。
 * 身份不再有独立开关，直接由当前登录账号的客户类型决定：
 * 左栏「个人用户 / 企业用户」本质是切换演示账号 A / B。
 */
export type DemoIdentity = 'individual' | 'enterprise'

/** 页面订阅最终身份：跟随当前登录账号的客户类型（未登录默认个人） */
export function useIdentity(): DemoIdentity {
  return readMember()?.customerType === 'enterprise' ? 'enterprise' : 'individual'
}
