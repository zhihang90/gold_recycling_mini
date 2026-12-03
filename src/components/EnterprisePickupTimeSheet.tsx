import { useEffect, useState } from 'react'
import { BottomSheet } from './BottomSheet'
import { cn } from '@/lib/utils'
import {
  PICKUP_APPOINTMENT_DAYS,
  PICKUP_APPOINTMENT_SLOTS,
  buildPickupDays,
  type PickupAppointment,
} from '@/mocks/enterprisePickup'

/**
 * 企业自提预约时间：左侧日期可滚动（今天起 30 天），右侧选时段，点中即回填。
 * 交互与回收预约一致，只是日期范围更长、时段与展厅营业时间一致。
 */
export function EnterprisePickupTimeSheet({
  open,
  onClose,
  value,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  value: PickupAppointment | null
  onSelect: (value: PickupAppointment) => void
}) {
  const days = buildPickupDays()
  const [activeDate, setActiveDate] = useState(value?.date ?? days[0].date)

  // 每次打开回到已选日期，未选时默认今天
  useEffect(() => {
    if (open) setActiveDate(value?.date ?? buildPickupDays()[0].date)
  }, [open, value])

  return (
    <BottomSheet open={open} onClose={onClose} title="请选择自提时间">
      <div className="flex overflow-hidden rounded-md ring-1 ring-border-subtle">
        {/* 左侧：未来 30 天，超出高度可滚动 */}
        <div className="hide-scrollbar max-h-[264px] w-24 shrink-0 overflow-y-auto bg-surface-2 py-2">
          {days.map((day) => {
            const active = day.date === activeDate
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setActiveDate(day.date)}
                className={cn(
                  'flex w-full flex-col items-start gap-0.5 border-l-2 py-2.5 pl-3 pr-2 text-left transition',
                  active
                    ? 'border-primary bg-card text-foreground'
                    : 'border-transparent text-muted-foreground',
                )}
              >
                <span className={cn('text-body', active && 'font-medium')}>{day.label}</span>
                <span className="text-caption text-subtle-foreground">{day.sub}</span>
              </button>
            )
          })}
        </div>

        {/* 右侧：展厅营业时段 */}
        <div className="relative grid min-w-0 flex-1 grid-cols-2 content-start gap-2 bg-card p-3">
          {PICKUP_APPOINTMENT_SLOTS.map((slot) => {
            const active = value?.date === activeDate && value.slot === slot
            return (
              <button
                key={slot}
                type="button"
                onClick={() => onSelect({ date: activeDate, slot })}
                className={cn(
                  'rounded-sm px-2 py-2.5 text-center text-caption tabular transition',
                  active
                    ? 'bg-primary-soft font-medium text-primary ring-1 ring-primary-border'
                    : 'bg-surface-2 text-foreground active:bg-surface-3',
                )}
              >
                {slot.replace('-', ' – ')}
              </button>
            )
          })}
        </div>
      </div>

      <p className="mt-3 text-caption text-subtle-foreground">
        可预约今天起 {PICKUP_APPOINTMENT_DAYS} 天内的时段，展厅营业时间 10:00–18:00。
      </p>
    </BottomSheet>
  )
}
