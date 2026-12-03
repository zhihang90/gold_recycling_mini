/**
 * 企业买金自提服务点：企业采购目前固定在水贝展厅自提，不提供多点选择。
 * 确认订单页与支付成功页共用这一份地址，避免两处文案不一致。
 */
export const ENTERPRISE_PICKUP_POINT = {
  name: '金亥 · 水贝展厅',
  address: '深圳市罗湖区贝丽南路 水贝金展珠宝广场 1 层',
  hours: '周一至周日 10:00–18:00（法定节假日除外）',
  phone: '4000-60-60-62',
} as const

/** 企业自提预约：最多可约未来 30 天，时段与展厅营业时间一致 */
export const PICKUP_APPOINTMENT_DAYS = 30

export const PICKUP_APPOINTMENT_SLOTS = [
  '10:00-11:00',
  '11:00-12:00',
  '12:00-13:00',
  '13:00-14:00',
  '14:00-15:00',
  '15:00-16:00',
  '16:00-17:00',
  '17:00-18:00',
]

export interface PickupAppointment {
  /** YYYY-MM-DD */
  date: string
  /** 形如 10:00-11:00 */
  slot: string
}

export interface PickupDay {
  date: string
  label: string
  weekday: string
  sub: string
}

const WEEKDAYS = '日一二三四五六'

function pad2(value: number) {
  return String(value).padStart(2, '0')
}

/** 本地日期，避免 toISOString 因时区偏移成前一天 */
function isoOf(day: Date) {
  return `${day.getFullYear()}-${pad2(day.getMonth() + 1)}-${pad2(day.getDate())}`
}

/** 从今天起共 30 天：今天/明天/后天用相对文案，其余用星期 */
export function buildPickupDays(base = new Date()): PickupDay[] {
  return Array.from({ length: PICKUP_APPOINTMENT_DAYS }, (_, index) => {
    const day = new Date(base)
    day.setDate(day.getDate() + index)
    const weekday = `周${WEEKDAYS[day.getDay()]}`
    return {
      date: isoOf(day),
      label: index === 0 ? '今天' : index === 1 ? '明天' : index === 2 ? '后天' : weekday,
      weekday,
      sub: `${day.getMonth() + 1}月${day.getDate()}日`,
    }
  })
}

/** 订单/确认页展示：12月1日（周一） 10:00 – 11:00 */
export function formatPickupAppointment(appointment: PickupAppointment) {
  const [year, month, day] = appointment.date.split('-').map(Number)
  const weekday = `周${WEEKDAYS[new Date(year, month - 1, day).getDay()]}`
  return `${month}月${day}日（${weekday}） ${appointment.slot.replace('-', ' – ')}`
}

/** 演示数据与直达兜底：从今天起第 days 天的某个时段 */
export function pickupAppointmentInDays(
  days: number,
  slot: string = PICKUP_APPOINTMENT_SLOTS[0],
): PickupAppointment {
  const day = new Date()
  day.setDate(day.getDate() + days)
  return { date: isoOf(day), slot }
}

/** 订单字段形态的预约时间，便于演示数据展开赋值 */
export function pickupAppointmentFields(
  days: number,
  slot: string = PICKUP_APPOINTMENT_SLOTS[0],
): { appointmentDate: string; appointmentSlot: string } {
  const appointment = pickupAppointmentInDays(days, slot)
  return { appointmentDate: appointment.date, appointmentSlot: appointment.slot }
}
