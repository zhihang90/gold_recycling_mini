import { createExternalStore } from '@/stores/createExternalStore'

/**
 * 消息中心：关键交易信息的可追溯收件箱（spec U-23 / A-14~16，信息架构 P-26 / P-27）。
 * - 分类：全部／订单进度／检测直播／终价提醒／资金通知／售后服务／系统通知
 * - 终价待确认 / 终价将超时 / 支付失败 三类未处理关键消息置顶并带操作按钮
 * - 卡片主按钮直达业务页；订单相关消息点卡片直达对应订单详情；系统通知进消息详情
 */

export type MessageCategory = 'order' | 'fund' | 'service' | 'system' | 'alert'

export type MessageFilter = MessageCategory | 'all'

/** 卡片或详情页的主操作按钮：to 有值则跳转，toast 有值则弹提示（如联系客服无独立页） */
export interface MessageAction {
  label: string
  to?: string
  toast?: string
  /** 按钮置灰说明（如终价已超时自动接受、订单已关闭） */
  disabledNote?: string
}

export interface MessageItem {
  id: string
  category: MessageCategory
  title: string
  /** 卡片摘要（一行） */
  summary: string
  /** 详情完整内容（仅系统通知的消息详情页展示） */
  content?: string
  time: string
  /** 关联订单号（详情展示） */
  orderId?: string
  /** 关键消息置顶：终价待确认 / 终价将超时 / 支付失败 未处理 */
  pinned: boolean
  /** 终价类卡片显示剩余确认分钟数 */
  remainMin?: number
  /** 卡片主按钮：有值则卡片带按钮直达业务页，不经过详情 */
  action?: MessageAction
  /** 系统通知详情页主操作按钮（订单相关消息不经详情页） */
  detailAction?: MessageAction
  /** 详情次要入口：查看关联订单的目标路由 */
  orderLink?: string
  /** === 金价提醒专属字段（category === 'alert' 时使用） === */
  /** 商品名称（如「黄金涨价提醒」） */
  alertProductName?: string
  /** 目标金价 */
  alertTargetPrice?: number
  /** 报价时间（精确到分钟的完整时间戳） */
  alertQuoteTime?: string
  /** 温馨提示（如「现价775.10元，已到目标」） */
  alertHint?: string
}

/** 分类配置（侧边栏列表用） */
export const MESSAGE_CATEGORIES: { value: MessageFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'alert', label: '金价提醒' },
  { value: 'order', label: '订单进度' },
  { value: 'fund', label: '资金通知' },
  { value: 'service', label: '售后服务' },
  { value: 'system', label: '系统通知' },
]

/** 演示消息：覆盖 7 个分类 + 3 类置顶关键消息 + 金价提醒 */
export const DEMO_MESSAGES: MessageItem[] = [
  // === 金价提醒（新分类，按时间倒序置顶） ===
  {
    id: 'm-alert-gold-up',
    category: 'alert',
    title: '金价通知',
    summary: '黄金涨价提醒，目标价 775.08 已触发',
    time: '今天 17:03',
    pinned: false,
    alertProductName: '黄金涨价提醒',
    alertTargetPrice: 775.08,
    alertQuoteTime: '2026-11-23 17:03',
    alertHint: '现价 775.10 元/克，已到目标',
    action: { label: '查看金价', to: '/market' },
  },
  {
    id: 'm-alert-gold-down',
    category: 'alert',
    title: '金价通知',
    summary: '黄金跌价提醒，目标价 775.06 已触发',
    time: '今天 16:56',
    pinned: false,
    alertProductName: '黄金跌价提醒',
    alertTargetPrice: 775.06,
    alertQuoteTime: '2026-11-23 16:56',
    alertHint: '现价 774.85 元/克，已到目标',
    action: { label: '查看金价', to: '/market' },
  },
  {
    id: 'm-alert-silver-up',
    category: 'alert',
    title: '金价通知',
    summary: '白银涨价提醒，目标价 9.650 已触发',
    time: '今天 15:20',
    pinned: false,
    alertProductName: '白银涨价提醒',
    alertTargetPrice: 9.65,
    alertQuoteTime: '2026-11-23 15:20',
    alertHint: '现价 9.672 元/克，已到目标',
    action: { label: '查看金价', to: '/market' },
  },
  {
    id: 'm-system-auth',
    category: 'system',
    title: '实名认证已通过',
    summary: '您的实名认证已审核通过，可正常使用买金交易服务',
    content:
      '您提交的实名认证信息已审核通过。认证通过后您可正常使用买金、订单、钱包等全部服务。',
    time: '11-17 10:30',
    pinned: false,
  },
  {
    id: 'm-system-kyc-reject',
    category: 'system',
    title: '企业认证未通过',
    summary: '企业资料未通过初审，请按驳回问题类别修改后重新提交',
    content:
      '您提交的企业认证资料未通过初审。请按驳回问题类别在企业信息或对公账户页面修改后重新提交，已填写的资料会为您保留。',
    time: '今天 10:20',
    pinned: false,
    action: { label: '去修改', to: '/me/enterprise' },
  },
]

/* ---------------- 已读状态 store ---------------- */

interface MessageReadState {
  readMap: Record<string, boolean>
}

/** 初始已读：较早的消息标记已读，其余未读，用于演示角标与已读/未读区分 */
const initialReadMap: Record<string, boolean> = {
  'm-paid': true,
  'm-order-cancelled': true,
  'm-system-auth': true,
  'm-system-quote-valid': true,
  'm-logistics-abnormal': true,
}

const store = createExternalStore<MessageReadState>({ readMap: initialReadMap })

/** 订阅已读状态，用于页面重渲染（角标、已读样式） */
export function useMessageReadState() {
  return store.useStore()
}

export function isMessageRead(id: string, state?: MessageReadState) {
  const s = state ?? store.getState()
  return !!s.readMap[id]
}

/** 进入详情即标记已读（V1.3 P-27 规则） */
export function markMessageRead(id: string) {
  store.update((s) => (s.readMap[id] ? s : { ...s, readMap: { ...s.readMap, [id]: true } }))
}

/** 全部已读：仅对可删除/普通消息生效？spec 说支持「全部已读」，对所有消息标记已读 */
export function markAllMessagesRead() {
  const readMap: Record<string, boolean> = {}
  DEMO_MESSAGES.forEach((m) => {
    readMap[m.id] = true
  })
  store.replace({ readMap })
}

/** 全部未读数（订单列表角标用） */
export function messageUnreadCount(state?: MessageReadState) {
  const s = state ?? store.getState()
  return DEMO_MESSAGES.filter((m) => !s.readMap[m.id]).length
}

/** 某分类下的未读数（分类 Tab 角标用） */
export function unreadCountByCategory(category: MessageFilter, state?: MessageReadState) {
  const s = state ?? store.getState()
  return DEMO_MESSAGES.filter(
    (m) => !s.readMap[m.id] && (category === 'all' || m.category === category),
  ).length
}

export function getMessageById(id: string) {
  return DEMO_MESSAGES.find((m) => m.id === id)
}

/** 按分类过滤，置顶消息始终在前，其次按数组顺序（演示数据已按时间倒序） */
export function filterMessages(category: MessageFilter): MessageItem[] {
  const list = category === 'all' ? DEMO_MESSAGES : DEMO_MESSAGES.filter((m) => m.category === category)
  return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned))
}
