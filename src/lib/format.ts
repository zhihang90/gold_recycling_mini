/** 日期时间：详情页只读展示，空值显示「—」 */
export function formatTime(ts?: number) {
  if (!ts) return '—'
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}
