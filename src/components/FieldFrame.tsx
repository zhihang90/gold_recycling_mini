import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * 表单字段的 label / 提示 / 错误外壳：所有输入类组件共用，避免各写一套反馈样式。
 * row：字段名在左、控件在右，用底部分隔线分组，节省纵向空间；
 * stacked：字段名在上、控件在下，用于多行文本与隐藏标签的紧凑场景。
 */
export function FieldFrame({
  id,
  htmlFor,
  label,
  required = false,
  hint,
  error,
  hideLabel = false,
  layout = 'stacked',
  className,
  children,
}: {
  id: string
  /** 有对应表单控件时传控件 id；单选组等没有单一控件时留空 */
  htmlFor?: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  /** 隐藏可见标签，仅保留控件自身的 aria-label（占位符已说明字段） */
  hideLabel?: boolean
  /** 标签与控件的排列方式，默认上下排列 */
  layout?: 'stacked' | 'row'
  className?: string
  children: ReactNode
}) {
  const labelContent = (
    <>
      {label}
      {required ? <span className="ml-1 text-primary">*</span> : null}
    </>
  )

  if (layout === 'row') {
    return (
      <div className={className}>
        <div
          className={cn(
            'flex min-h-12 items-center gap-3 border-b border-border-subtle transition-colors',
            error ? 'border-destructive' : 'focus-within:border-primary',
          )}
        >
          {hideLabel ? null : htmlFor ? (
            <label
              htmlFor={htmlFor}
              className="shrink-0 whitespace-nowrap text-body text-foreground"
            >
              {labelContent}
            </label>
          ) : (
            <span className="shrink-0 whitespace-nowrap text-body text-foreground">
              {labelContent}
            </span>
          )}
          <div className="min-w-0 flex-1">{children}</div>
        </div>

        {error ? (
          <p id={`${id}-error`} role="alert" className="pt-1 text-caption text-destructive">
            {error}
          </p>
        ) : hint ? (
          <p id={`${id}-hint`} className="pt-1 text-caption text-subtle-foreground">
            {hint}
          </p>
        ) : null}
      </div>
    )
  }

  const labelClass = 'block text-label text-ink-700'

  return (
    <div className={cn('space-y-2', className)}>
      {hideLabel ? null : htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>
          {labelContent}
        </label>
      ) : (
        <span className={labelClass}>{labelContent}</span>
      )}

      {children}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-caption text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-caption text-subtle-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
