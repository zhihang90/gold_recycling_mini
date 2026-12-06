import { useSyncExternalStore } from 'react'

export type PrototypeMode = 'review' | 'experience'

const DESKTOP_QUERY = '(min-width: 900px)'
const MODE_PARAM = 'mode'
const MODE_STORAGE_KEY = 'gold-recycling.prototype-mode'
const MODE_CHANGE_EVENT = 'gold-recycling:prototype-mode-change'

function parseMode(value: unknown): PrototypeMode | null {
  return value === 'review' || value === 'experience' ? value : null
}

function readUrlMode(): PrototypeMode | null {
  return parseMode(new URL(window.location.href).searchParams.get(MODE_PARAM))
}

function readStoredMode(): PrototypeMode | null {
  try {
    return parseMode(window.localStorage.getItem(MODE_STORAGE_KEY))
  } catch {
    return null
  }
}

/** URL 用于刷新/分享，localStorage 用于 PC 下次打开；两者都没有时默认评审。 */
export function getPrototypeModePreference(): PrototypeMode {
  return readUrlMode() ?? readStoredMode() ?? 'review'
}

function subscribePrototypeMode(callback: () => void) {
  window.addEventListener(MODE_CHANGE_EVENT, callback)
  window.addEventListener('popstate', callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(MODE_CHANGE_EVENT, callback)
    window.removeEventListener('popstate', callback)
    window.removeEventListener('storage', callback)
  }
}

export function syncPrototypeModeUrl(mode: PrototypeMode) {
  const url = new URL(window.location.href)
  url.searchParams.set(MODE_PARAM, mode)
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
}

export function setPrototypeModePreference(mode: PrototypeMode) {
  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode)
  } catch {
    // 隐私模式下仍可通过 URL 保持本次选择
  }
  syncPrototypeModeUrl(mode)
  window.dispatchEvent(new Event(MODE_CHANGE_EVENT))
}

export function usePrototypeModePreference() {
  return useSyncExternalStore<PrototypeMode>(
    subscribePrototypeMode,
    getPrototypeModePreference,
    () => 'review',
  )
}

function subscribeDesktop(callback: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches
}

export function useIsDesktop() {
  return useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => false)
}

/** 手机与窄屏始终体验；PC 使用 URL/本地保存的选择，窄屏不会覆盖该选择。 */
export function usePrototypeMode() {
  const isDesktop = useIsDesktop()
  const preferredMode = usePrototypeModePreference()
  const mode: PrototypeMode = isDesktop ? preferredMode : 'experience'
  return {
    mode,
    preferredMode,
    isDesktop,
    isReview: mode === 'review',
    isExperience: mode === 'experience',
  }
}

/** 只清理原型展示参数，保留 grams、redirect、orderId 等真实业务参数。 */
export function clearPrototypeReviewSearch(search: string) {
  const params = new URLSearchParams(search)
  let changed = false
  Array.from(params.keys()).forEach((key) => {
    if (key.startsWith('rv_') || key === 'demo' || key === 'sheet' || key === 'state') {
      params.delete(key)
      changed = true
    }
  })
  return changed ? params.toString() : search.replace(/^\?/, '')
}
