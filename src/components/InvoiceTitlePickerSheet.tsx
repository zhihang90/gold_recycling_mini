import { Check, ChevronRight, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'
import type { InvoiceTitle } from '@/mocks/invoices'
import { Badge } from './Badge'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'

function maskTaxNo(taxNo?: string) {
  if (!taxNo) return '—'
  return taxNo.length > 8 ? `${taxNo.slice(0, 4)}****${taxNo.slice(-4)}` : taxNo
}

/**
 * 发票抬头选择抽屉：单选取抬头，点击即回填并关闭。
 * 无抬头或需要新抬头时，通过「添加发票抬头」进入新增页。
 */
export function InvoiceTitlePickerSheet({
  open,
  onClose,
  titles,
  selectedId,
  onSelect,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  titles: InvoiceTitle[]
  selectedId: string | null
  onSelect: (title: InvoiceTitle) => void
  onAdd: () => void
}) {
  const [draftId, setDraftId] = useState<string | null>(selectedId)

  useEffect(() => {
    if (open) setDraftId(selectedId)
  }, [open, selectedId])

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="选择发票抬头"
      footer={
        <Button variant="secondary" size="lg" block onClick={onAdd}>
          添加发票抬头
        </Button>
      }
    >
      <div className="space-y-3 pb-2">
        {titles.map((title) => {
          const active = title.id === draftId
          return (
            <button
              key={title.id}
              type="button"
              onClick={() => {
                setDraftId(title.id)
                onSelect(title)
                onClose()
              }}
              className={cn(
                'flex w-full items-start gap-3 rounded-md bg-card px-4 py-3 text-left ring-1 transition',
                active ? 'bg-primary-soft/50 ring-primary' : 'ring-border-subtle',
              )}
            >
              <span className="min-w-0 flex-1 space-y-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-body-strong text-foreground">{title.name}</span>
                  <Badge tone="outline">{title.type === 'personal' ? '个人' : '企业'}</Badge>
                  {title.isDefault ? <Badge tone="gold">默认</Badge> : null}
                </span>
                <span className="block text-caption tabular text-subtle-foreground">
                  {title.type === 'enterprise'
                    ? `税号 ${maskTaxNo(title.taxNo)}`
                    : '个人抬头无需税号'}
                </span>
                {title.email ? (
                  <span className="block truncate text-caption text-subtle-foreground">
                    邮箱 {title.email}
                  </span>
                ) : null}
              </span>
              {active ? (
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                >
                  <Check size={14} strokeWidth={3} />
                </span>
              ) : (
                <ChevronRight size={16} className="mt-1 shrink-0 text-icon-muted" />
              )}
            </button>
          )
        })}

        {titles.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-1 py-6 text-center">
            <Plus size={20} className="text-icon-muted" />
            <p className="text-caption text-subtle-foreground">
              还没有发票抬头，添加后即可用于申请开票
            </p>
          </div>
        ) : null}
      </div>
    </BottomSheet>
  )
}
