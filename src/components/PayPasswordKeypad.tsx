import { useEffect } from 'react'
import { Delete } from 'lucide-react'

import { cn } from '@/lib/utils'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const

/** 6 位支付密码输入：输入框 + 数字键盘，桌面可物理键盘输入 */
export function PayPasswordKeypad({
  value,
  onChange,
  error,
  disabled = false,
  variant = 'inline',
  label,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
  /** inline：输入框与键盘同卡片内联；dock：提示 + 独立方格 + 底部常驻键盘 */
  variant?: 'inline' | 'dock'
  /** dock 变体顶部提示文案 */
  label?: string
}) {
  useEffect(() => {
    if (disabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) {
        onChange(value.length >= 6 ? value : value + event.key)
      } else if (event.key === 'Backspace') {
        onChange(value.slice(0, -1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [disabled, onChange, value])

  if (variant === 'dock') {
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 pt-10">
          {label ? <p className="text-center text-body text-muted-foreground">{label}</p> : null}
          <div className="mt-6 flex gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="flex aspect-square flex-1 items-center justify-center rounded-sm bg-surface-2"
              >
                {i < value.length ? <span className="h-2 w-2 rounded-full bg-foreground" /> : null}
              </div>
            ))}
          </div>
          {error ? (
            <p className="mt-3 text-center text-caption text-destructive">{error}</p>
          ) : null}
        </div>

        <div className="flex-1" />

        <div className="bg-surface-2 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((key, i) => {
              if (!key) return <div key={i} aria-hidden="true" />
              return (
                <button
                  key={i}
                  type="button"
                  disabled={disabled}
                  aria-label={key === 'del' ? '删除' : key}
                  onClick={() => {
                    if (disabled) return
                    if (key === 'del') onChange(value.slice(0, -1))
                    else onChange(value.length >= 6 ? value : value + key)
                  }}
                  className={cn(
                    'flex h-14 items-center justify-center rounded-md bg-card text-section text-foreground transition active:bg-surface disabled:opacity-50',
                    key === 'del' && 'text-muted-foreground',
                  )}
                >
                  {key === 'del' ? <Delete size={22} /> : key}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex h-12 overflow-hidden rounded-md bg-card ring-1 ring-border">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className={cn(
              'flex flex-1 items-center justify-center border-border-subtle',
              i < 5 && 'border-r',
              i === value.length && !disabled && 'bg-surface-2',
            )}
          >
            {i < value.length ? <span className="h-2 w-2 rounded-full bg-foreground" /> : null}
          </div>
        ))}
      </div>
      {error ? <p className="mt-2 text-caption text-destructive">{error}</p> : null}

      <div className="mt-4 grid grid-cols-3 overflow-hidden rounded-md bg-card ring-1 ring-border-subtle">
        {KEYS.map((key, i) => {
          const isLastCol = i % 3 === 2
          const isLastRow = i >= 9
          if (!key) {
            return (
              <div
                key={i}
                className={cn(
                  'h-14',
                  !isLastCol && 'border-r border-border-subtle',
                  !isLastRow && 'border-b border-border-subtle',
                )}
              />
            )
          }
          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              aria-label={key === 'del' ? '删除' : key}
              onClick={() => {
                if (disabled) return
                if (key === 'del') onChange(value.slice(0, -1))
                else onChange(value.length >= 6 ? value : value + key)
              }}
              className={cn(
                'flex h-14 items-center justify-center text-section text-foreground transition active:bg-surface-2 disabled:opacity-50',
                !isLastCol && 'border-r border-border-subtle',
                !isLastRow && 'border-b border-border-subtle',
              )}
            >
              {key === 'del' ? <Delete size={22} /> : key}
            </button>
          )
        })}
      </div>
    </div>
  )
}
