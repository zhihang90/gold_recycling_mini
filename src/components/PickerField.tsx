import { useId } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FieldFrame } from './FieldFrame'
import { fieldDescribedBy } from './fieldIds'

/**
 * 弹层选择字段：外观与 FormField 行式一致，点击后由页面打开 PickerSheet。
 * 与 SelectField 的分工：选项少且适合系统选择器用 SelectField；
 * 需要搜索、分组或带说明的选项用 PickerSheet + 本组件。
 */
export function PickerField({
  label,
  value,
  placeholder = '请选择',
  onClick,
  hint,
  error,
  required = false,
  disabled = false,
  className,
}: {
  label: string
  value: string
  placeholder?: string
  onClick: () => void
  hint?: string
  error?: string
  required?: boolean
  disabled?: boolean
  className?: string
}) {
  const id = useId()

  return (
    <FieldFrame
      id={id}
      htmlFor={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      layout="row"
      className={className}
    >
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, error, hint)}
        onClick={onClick}
        className={cn(
          'flex h-11 w-full items-center justify-end gap-2 bg-transparent text-right outline-none',
          disabled && 'cursor-not-allowed',
        )}
      >
        <span
          className={cn(
            'min-w-0 truncate text-body',
            value ? 'text-foreground' : 'text-subtle-foreground',
            disabled && 'text-ink-400',
          )}
        >
          {value || placeholder}
        </span>
        <ChevronRight size={16} className="shrink-0 text-icon-muted" aria-hidden="true" />
      </button>
    </FieldFrame>
  )
}
