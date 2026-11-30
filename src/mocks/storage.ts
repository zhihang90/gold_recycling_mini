import { STORAGE_KEYS } from './keys'
import { currentAccountScope } from './accountScope'

/**
 * 原型本地会话存储：统一读写与异常兜底，隐私模式下降级为内存态。
 *
 * 业务数据按登录账号分区：同一个 sessionStorage 里，A 演示账号、B 演示账号、
 * 登录用户 C 各有一份互不干扰的数据（钱包、订单、发票、地址等）。
 * 登录态本身（MEMBER）与实名暂存不分区，用于确定当前账号分区。
 */
const UNSCOPED_KEYS = new Set<string>([
  STORAGE_KEYS.MEMBER,
  STORAGE_KEYS.PENDING_AUTH,
  STORAGE_KEYS.LAST_USER_PHONE,
])

function rawRead<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

/** 当前账号作用域：优先取登录手机号，未登录归入 guest */
function resolveKey(key: string): string {
  return UNSCOPED_KEYS.has(key) ? key : `${key}::${currentAccountScope()}`
}

export function readSession<T>(key: string): T | null {
  return rawRead<T>(resolveKey(key))
}

export function writeSession(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(resolveKey(key), JSON.stringify(value))
  } catch {
    // 隐私模式下 storage 可能不可用，原型降级为内存态即可
  }
}

export function removeSession(key: string) {
  try {
    window.sessionStorage.removeItem(resolveKey(key))
  } catch {
    // 同上
  }
}
