export interface ReviewStateOption {
  value: string
  label: string
  /** 点击后跳转到此路径（用于弹层状态直达，覆盖 setValue 默认行为） */
  path?: string
}

interface ReviewStateSection {
  label: string
  options: ReviewStateOption[]
}

export interface ReviewStateGroup {
  /** 同一页面内唯一，也作为 URL 查询参数后缀 */
  id: string
  label: string
  /** 补充说明，解释该状态影响哪些区域 */
  hint?: string
  options: ReviewStateOption[]
  /** 互斥分组展示：用于「类型 + 状态」这类一处选择决定两个维度的开关 */
  sections?: ReviewStateSection[]
  /**
   * 与其他组的联动：键为依赖组 id，值为触发禁用的取值。
   * 命中时本组不可选，并自动回落到默认值，避免出现矛盾组合。
   */
  disabledWhen?: Record<string, string[]>
  /** 本组被联动禁用时的说明 */
  disabledHint?: string
  defaultValue: string
}

export function walletReviewGroup(hint: string): ReviewStateGroup {
  return {
    id: 'wallet',
    label: '钱包状态',
    hint,
    defaultValue: 'auto',
    options: [
      { value: 'auto', label: '跟随真实' },
      { value: 'unopened', label: '未开通' },
      { value: 'identity', label: '开通中' },
      { value: 'failed', label: '开通失败' },
      { value: 'opened', label: '已开通' },
      { value: 'frozen', label: '已开通 + 冻结' },
    ],
    disabledWhen: { account: ['guest'] },
    disabledHint: '未登录时没有钱包账户，请先切换为已登录',
  }
}
