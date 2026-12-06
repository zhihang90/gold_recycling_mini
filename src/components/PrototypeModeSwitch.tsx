import { useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  setPrototypeModePreference,
  syncPrototypeModeUrl,
  usePrototypeMode,
  type PrototypeMode,
} from '@/lib/prototypeMode'

const OPTIONS: { value: PrototypeMode; label: string; tip: string }[] = [
  {
    value: 'review',
    label: '需求评审',
    tip: '显示页面目录、示例角色和当前页的局部状态，用于逐页评审与验收。',
  },
  {
    value: 'experience',
    label: '用户体验',
    tip: '隐藏评审工具，保留当前账号与进度，按照真实用户入口连续操作。',
  },
]

/** PC 全局模式单选；手机不显示任何评审工具或切换入口。 */
export function PrototypeModeSwitch() {
  const { isDesktop, preferredMode } = usePrototypeMode()

  useEffect(() => {
    if (isDesktop) syncPrototypeModeUrl(preferredMode)
  }, [isDesktop, preferredMode])

  if (!isDesktop) return null

  return (
    <div
      role="radiogroup"
      aria-label="原型使用模式"
      className="fixed right-4 top-4 z-[70] flex gap-1 rounded-lg bg-card/95 p-1 shadow-sm ring-1 ring-border backdrop-blur"
    >
      {OPTIONS.map((option) => (
        <label key={option.value} className="group relative cursor-pointer" title={option.tip}>
          <input
            type="radio"
            name="prototype-mode"
            value={option.value}
            checked={preferredMode === option.value}
            aria-describedby={`prototype-mode-${option.value}-tip`}
            onChange={() => setPrototypeModePreference(option.value)}
            className="peer sr-only"
          />
          <span
            className={cn(
              'block rounded-md px-3 py-1.5 text-caption transition peer-focus-visible:ring-2 peer-focus-visible:ring-primary',
              preferredMode === option.value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-surface hover:text-foreground',
            )}
          >
            {option.label}
          </span>
          <span
            id={`prototype-mode-${option.value}-tip`}
            role="tooltip"
            className="pointer-events-none absolute right-0 top-[calc(100%+8px)] hidden w-56 rounded-md bg-gray-900 px-3 py-2 text-left text-caption leading-relaxed text-white shadow-lg group-hover:block group-focus-within:block"
          >
            {option.tip}
          </span>
        </label>
      ))}
    </div>
  )
}
