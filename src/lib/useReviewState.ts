import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useSearchParams } from 'react-router-dom'
import { REVIEW_STATES, type ReviewStateGroup } from '@/routes/reviewStates'

const DESKTOP_QUERY = '(min-width: 900px)'
const PARAM_PREFIX = 'rv_'
const CHANGE_EVENT = 'review-state:change'
/** 没有登记评审状态的路由复用同一空数组，避免每次渲染产生新引用 */
const EMPTY_GROUPS: ReviewStateGroup[] = []

interface ReviewStateChange {
  routeId: string
  values: Record<string, string>
}

/** 同一路由的页面与评审面板各持有一个 hook 实例，切换后需要广播才能保持一致 */
function emitChange(routeId: string, values: Record<string, string>) {
  window.dispatchEvent(
    new CustomEvent<ReviewStateChange>(CHANGE_EVENT, { detail: { routeId, values } }),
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

/** 与 Layout 的桌面断点保持一致；手机端不启用评审状态 */
export function useIsDesktop() {
  return useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => false)
}

function optionValues(group: ReviewStateGroup) {
  const sectionValues =
    group.sections?.flatMap((section) => section.options.map((option) => option.value)) ?? []
  return [...group.options.map((option) => option.value), ...sectionValues]
}

/** 依赖组命中禁用取值时，本组回落到默认值，避免出现「未登录 + 已实名」这类矛盾组合 */
function normalizeGroups(
  groups: ReviewStateGroup[],
  values: Record<string, string>,
): Record<string, string> {
  const next = { ...values }
  groups.forEach((group) => {
    const disabled = Object.entries(group.disabledWhen ?? {}).some(([id, list]) =>
      list.includes(next[id] ?? ''),
    )
    if (disabled && next[group.id] !== group.defaultValue) {
      next[group.id] = group.defaultValue
    }
  })
  return next
}

function defaultValues(groups: ReviewStateGroup[]): Record<string, string> {
  return groups.reduce<Record<string, string>>((result, group) => {
    result[group.id] = group.defaultValue
    return result
  }, {})
}

/** 从 URL 还原评审选择：页内切换后页面会按查询串重挂载，需要靠参数恢复当前状态 */
function resolveFromParams(
  groups: ReviewStateGroup[],
  searchParams: URLSearchParams,
): Record<string, string> {
  return groups.reduce<Record<string, string>>((result, group) => {
    const fromUrl = searchParams.get(`${PARAM_PREFIX}${group.id}`)
    result[group.id] =
      fromUrl && optionValues(group).includes(fromUrl) ? fromUrl : group.defaultValue
    return result
  }, {})
}

/**
 * 桌面评审状态：只影响展示分支，不写入任何业务数据。
 * 状态只存在于当前 URL，不落存储；离开页面后选择不会带到下一次进入。
 * 页内切换通过 URL 参数与自定义事件同步，页面与面板始终保持一致。
 */
export function useReviewState(routeId: string) {
  const groups = REVIEW_STATES[routeId] ?? EMPTY_GROUPS
  const isDesktop = useIsDesktop()
  const [searchParams, setSearchParams] = useSearchParams()
  const [state, setState] = useState<Record<string, string>>(() =>
    resolveFromParams(groups, searchParams),
  )

  useEffect(() => {
    if (!isDesktop) return
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<ReviewStateChange>).detail
      if (detail?.routeId === routeId) setState(detail.values)
    }
    window.addEventListener(CHANGE_EVENT, handler)
    return () => window.removeEventListener(CHANGE_EVENT, handler)
  }, [isDesktop, routeId])

  /** URL 变化（页内切换、浏览器前进/后退、手动改地址）时重新解析 */
  useEffect(() => {
    if (!isDesktop) return
    setState(resolveFromParams(groups, searchParams))
  }, [groups, isDesktop, searchParams])

  const values = useMemo(() => {
    if (!isDesktop) return defaultValues(groups)
    return groups.reduce<Record<string, string>>((result, group) => {
      result[group.id] = state[group.id] ?? group.defaultValue
      return result
    }, {})
  }, [groups, isDesktop, state])

  const setValue = useCallback(
    (groupId: string, value: string) => {
      if (!isDesktop) return
      const group = groups.find((item) => item.id === groupId)
      if (!group || !optionValues(group).includes(value)) return

      const nextValues = normalizeGroups(groups, { ...state, [groupId]: value })
      setState(nextValues)
      emitChange(routeId, nextValues)

      const nextParams = new URLSearchParams(searchParams)
      /** 同步本次改动与因联动被重置的依赖组，其余组的参数保持不变 */
      groups.forEach((item) => {
        if (item.id !== groupId && nextValues[item.id] === state[item.id]) return
        const key = `${PARAM_PREFIX}${item.id}`
        const nextValue = nextValues[item.id] ?? item.defaultValue
        if (nextValue === item.defaultValue) {
          nextParams.delete(key)
        } else {
          nextParams.set(key, nextValue)
        }
      })
      setSearchParams(nextParams, { replace: true })
    },
    [groups, isDesktop, routeId, searchParams, setSearchParams, state],
  )

  const reset = useCallback(() => {
    if (!isDesktop) return
    const defaults = defaultValues(groups)
    setState(defaults)
    emitChange(routeId, defaults)

    const nextParams = new URLSearchParams(searchParams)
    groups.forEach((group) => nextParams.delete(`${PARAM_PREFIX}${group.id}`))
    setSearchParams(nextParams, { replace: true })
  }, [groups, isDesktop, routeId, searchParams, setSearchParams])

  const active = groups.some((group) => values[group.id] !== group.defaultValue)

  return { groups, values, setValue, reset, active, isDesktop }
}
