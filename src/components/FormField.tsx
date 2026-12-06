import { useId, useRef } from 'react'
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FieldFrame } from './FieldFrame'
import { fieldDescribedBy } from './fieldIds'

/**
 * 输入框清除：浅灰实心圆 + 白色叉，视觉沿用系统输入框的惯用样式。
 * 命中区 44×44，圆本身 20；聚焦时圆环描边，避免整行出现矩形焦点框。
 */
function ClearButton({
  label,
  onClick,
  className,
}: {
  label: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`清空${label}`}
      className={cn(
        'group flex h-11 w-10 shrink-0 items-center justify-center rounded-full',
        className,
      )}
    >
      <span
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded-full bg-icon-muted/50 transition-colors',
          'group-active:bg-icon-muted group-focus-visible:ring-2 group-focus-visible:ring-primary',
        )}
      >
        <X size={12} strokeWidth={3} className="text-paper" aria-hidden="true" />
      </span>
    </button>
  )
}

type FieldProps = {
  label: string
  value: string
  onChange?: (value: string) => void
  hint?: string
  error?: string
  required?: boolean
  unit?: string
  multiline?: boolean
  rows?: number
  /** 输入框右侧的附加操作，如「获取验证码」 */
  trailing?: ReactNode
  /** 隐藏字段上方的可见标签，占位符已说明字段内容（aria-label 仍保留） */
  hideLabel?: boolean
  className?: string
}

/**
 * 表单字段：字段名常显 + 输入 + 单位 + 提示 / 错误。
 * 单行字段默认行内排列（字段名在左、输入右对齐、底部分隔线），多行与隐藏标签沿用上下排列。
 * label 与输入用 useId 关联，错误与提示走 aria-describedby。
 */
export function FormField({
  label,
  value,
  onChange,
  hint,
  error,
  required = false,
  unit,
  multiline = false,
  rows = 3,
  trailing,
  hideLabel = false,
  className,
  type = 'text',
  inputMode,
  placeholder,
  maxLength,
  disabled = false,
  readOnly = false,
  name,
  autoComplete,
}: FieldProps &
  Pick<
    InputHTMLAttributes<HTMLInputElement>,
    | 'type'
    | 'inputMode'
    | 'placeholder'
    | 'maxLength'
    | 'disabled'
    | 'readOnly'
    | 'name'
    | 'autoComplete'
  >) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const describedBy = fieldDescribedBy(id, error, hint)
  const clearable = !disabled && !readOnly && Boolean(value) && Boolean(onChange)
  const handleClear = () => {
    onChange?.('')
    inputRef.current?.focus()
    textareaRef.current?.focus()
  }
  const shared = {
    id,
    value,
    name,
    disabled,
    readOnly,
    'aria-label': hideLabel ? label : undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    onChange: (event: { target: { value: string } }) => onChange?.(event.target.value),
    className: cn(
      'w-full text-body text-foreground outline-none placeholder:text-subtle-foreground',
      disabled && 'cursor-not-allowed text-ink-400',
      readOnly && 'cursor-not-allowed text-muted-foreground',
    ),
  } satisfies TextareaHTMLAttributes<HTMLTextAreaElement>

  /** 单位、清除与附加操作：行内与上下排列共用，保证右侧顺序一致 */
  const affixes = (
    <>
      {unit ? <span className="shrink-0 text-body text-subtle-foreground">{unit}</span> : null}
      {clearable ? <ClearButton label={label} onClick={handleClear} /> : null}
      {trailing ? <span className="shrink-0">{trailing}</span> : null}
    </>
  )

  const input = (
    <input
      {...shared}
      ref={inputRef}
      type={type}
      inputMode={inputMode}
      maxLength={maxLength}
      placeholder={placeholder ?? label}
      autoComplete={autoComplete}
      aria-label={label}
      aria-required={required || undefined}
      className={cn(shared.className, 'min-w-0 flex-1 bg-transparent')}
    />
  )

  const stacked = multiline || hideLabel

  return (
    <FieldFrame
      id={id}
      htmlFor={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      layout={stacked ? 'stacked' : 'row'}
      className={className}
    >
      {multiline ? (
        <div className="relative">
          <textarea
            {...shared}
            ref={textareaRef}
            rows={rows}
            maxLength={maxLength}
            placeholder={placeholder}
            className={cn(
              'min-h-24 w-full resize-none rounded-sm bg-card p-3 pr-12 text-body text-foreground ring-1 ring-border',
              'outline-none transition placeholder:text-subtle-foreground focus:ring-primary',
              error && 'ring-destructive',
              readOnly && 'text-muted-foreground',
              disabled && 'bg-muted',
            )}
          />
          {clearable ? (
            <ClearButton label={label} onClick={handleClear} className="absolute right-1 top-1" />
          ) : null}
        </div>
      ) : hideLabel ? (
        <div
          className={cn(
            'flex h-11 items-center gap-2 rounded-sm bg-card px-3 ring-1 ring-border transition',
            readOnly ? 'focus-within:ring-border' : 'focus-within:ring-primary',
            error && 'ring-destructive',
            disabled && 'bg-muted',
            readOnly && 'bg-muted',
          )}
        >
          {input}
          {affixes}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <input
            {...shared}
            ref={inputRef}
            type={type}
            inputMode={inputMode}
            maxLength={maxLength}
            placeholder={placeholder}
            autoComplete={autoComplete}
            className={cn(shared.className, 'min-w-0 flex-1 bg-transparent text-right')}
          />
          {affixes}
        </div>
      )}
    </FieldFrame>
  )
}
