import { STORAGE_KEYS } from './keys'

/** 当前登录账号手机号（不分区读取），未登录返回 null */
export function currentAccountPhone(): string | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.MEMBER)
    if (!raw) return null
    const member = JSON.parse(raw) as { phone?: string }
    return member?.phone ?? null
  } catch {
    return null
  }
}

/** 账号作用域：手机号；未登录归入 guest */
export function currentAccountScope(): string {
  return currentAccountPhone() ?? 'guest'
}
