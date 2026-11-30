import { useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { Button, Chip, ChipRow, IconButton, TextLink } from '@/components'
import { useReviewState } from '@/lib/useReviewState'
import { matchRoute, type AppRoute } from '@/routes/routes.config'
import type { ReviewStateOption } from '@/routes/reviewStates'

/**
 * 桌面评审状态面板：只在设备框外的空白区出现，手机端不渲染。
 * 状态优先写 URL，便于分享到具体评审场景；不参与真实业务流程。
 */
export function ReviewStatePanel() {
  const { pathname } = useLocation()
  const route = matchRoute(pathname)
  if (!route) return null
  return <ReviewStatePanelForRoute key={route.id} route={route} />
}

/** 单个状态芯片：普通组与分节组共用 */
function OptionChip({
  option,
  active,
  disabled,
  onClick,
}: {
  option: ReviewStateOption
  active: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <Chip active={active} disabled={disabled} onClick={onClick}>
      {option.label}
    </Chip>
  )
}

function ReviewStatePanelForRoute({ route }: { route: AppRoute }) {
  const { groups, values, setValue, reset, active, isDesktop } = useReviewState(route.id)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  /** 恢复默认：当前页回到默认态，同时清空其他页面残留的评审状态 */
  const resetAll = () => {
    reset()
    try {
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith('review-state:'))
        .forEach((key) => sessionStorage.removeItem(key))
    } catch {
      // 存储不可用时只重置当前页
    }
    const next = new URLSearchParams(searchParams)
    Array.from(next.keys())
      .filter((key) => key.startsWith('rv_') || key === 'sheet' || key === 'state')
      .forEach((key) => next.delete(key))
    setSearchParams(next, { replace: true })
  }
  const [open, setOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 1400px)').matches,
  )

  if (!isDesktop || groups.length === 0) return null

  /** 点击选项：有 path 就导航到弹层状态，否则正常 setValue */
  const handleOptionClick = (groupId: string, option: ReviewStateOption) => {
    if (option.path) {
      navigate(option.path)
      return
    }
    setValue(groupId, option.value)
  }

  const activeGroups = groups.filter((group) => values[group.id] !== group.defaultValue)
  const currentGroup = activeGroups[0]
  const allOptions = currentGroup
    ? [...currentGroup.options, ...(currentGroup.sections?.flatMap((item) => item.options) ?? [])]
    : []
  const currentOption = currentGroup
    ? allOptions.find((option) => option.value === values[currentGroup.id])
    : undefined
  const summary =
    activeGroups.length === 0
      ? '默认状态'
      : activeGroups.length === 1 && currentOption
        ? currentOption.label
        : `已调整 ${activeGroups.length} 项`

  return (
    <div className="fixed left-[356px] top-1/2 z-50 hidden -translate-y-1/2 min-[1250px]:block">
      {open ? (
        <section className="w-60 rounded-lg bg-card p-3 shadow-lg ring-1 ring-border-subtle">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-caption-strong text-foreground">
              <SlidersHorizontal size={14} className="text-primary" aria-hidden="true" />
              页面状态切换
            </span>
            <IconButton
              icon={X}
              label="收起页面状态切换"
              className="h-8 w-8"
              onClick={() => setOpen(false)}
            />
          </div>

          <p className="mt-1 truncate text-caption text-subtle-foreground">
            {route.pageTitle ?? route.label}
          </p>

          <div className="mt-3 space-y-3">
            {groups.map((group) => {
              /** 依赖组命中禁用取值时，整组芯片不可选并展示原因 */
              const groupDisabled = Object.entries(group.disabledWhen ?? {}).some(
                ([id, list]) => list.includes(values[id] ?? ''),
              )
              /** 默认值不渲染成芯片：恢复默认由底部统一处理，减少「跟随真实」这类歧义文案 */
              const options = group.options.filter((option) => option.value !== group.defaultValue)
              const sections = group.sections
                ?.map((section) => ({
                  ...section,
                  options: section.options.filter((option) => option.value !== group.defaultValue),
                }))
                .filter((section) => section.options.length > 0)
              return (
                <div key={group.id}>
                  <p className="text-caption text-muted-foreground">{group.label}</p>
                  {sections ? (
                    <div className="mt-1.5 space-y-2">
                      {options.length > 0 ? (
                        <ChipRow>
                          {options.map((option) => (
                            <OptionChip
                              key={option.value}
                              option={option}
                              active={values[group.id] === option.value}
                              disabled={groupDisabled}
                              onClick={() => handleOptionClick(group.id, option)}
                            />
                          ))}
                        </ChipRow>
                      ) : null}
                      {sections.map((section) => (
                        <div key={section.label}>
                          <p className="text-caption text-subtle-foreground">{section.label}</p>
                          <ChipRow className="mt-1">
                            {section.options.map((option) => (
                              <OptionChip
                                key={option.value}
                                option={option}
                                active={values[group.id] === option.value}
                                disabled={groupDisabled}
                                onClick={() => handleOptionClick(group.id, option)}
                              />
                            ))}
                          </ChipRow>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <ChipRow className="mt-1.5">
                      {options.map((option) => (
                        <OptionChip
                          key={option.value}
                          option={option}
                          active={values[group.id] === option.value}
                          disabled={groupDisabled}
                          onClick={() => handleOptionClick(group.id, option)}
                        />
                      ))}
                    </ChipRow>
                  )}
                  {groupDisabled && group.disabledHint ? (
                    <p className="mt-1.5 text-caption text-subtle-foreground">
                      {group.disabledHint}
                    </p>
                  ) : group.hint ? (
                    <p className="mt-1.5 text-caption text-subtle-foreground">{group.hint}</p>
                  ) : null}
                </div>
              )
            })}
          </div>

          <div className="mt-3 flex justify-end border-t border-border-subtle pt-2">
            <TextLink onClick={resetAll} className="shrink-0">
              重置全部
            </TextLink>
          </div>
        </section>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          className="flex-col gap-1 px-3 py-2"
          aria-label="打开页面状态切换面板"
          onClick={() => setOpen(true)}
        >
          <SlidersHorizontal size={14} className="text-primary" aria-hidden="true" />
          <span className="text-caption-strong">页面状态切换</span>
          <span className="max-w-20 truncate text-caption text-subtle-foreground">{summary}</span>
          {active ? <span className="h-1 w-1 rounded-full bg-primary" aria-hidden="true" /> : null}
        </Button>
      )}
    </div>
  )
}
