import { Check } from 'lucide-react'

interface StepItem {
  key: string
  title: string
  /** hover 气泡提示（可选，不传则使用 title） */
  hint?: string
}

interface StepProgressProps {
  steps: StepItem[]
  /** 当前步骤 index（0-based） */
  currentIndex: number
  /** 已完成步骤 index 集合（0-based） */
  completedIndices: number[]
  /** 进度条整体可点击切换（演示用） */
  onStepClick?: (index: number, key: string) => void
}

/**
 * 横向步骤进度条：金融/银行风格 + 交互增强。
 *
 * 节点状态：
 *   - ✓ 已完成：金底白勾 + 金色连线
 *   - ● 进行中：浅金实心 + 金色描边 + 金色序号
 *   - ○ 未到达：白底灰描边 + 灰色序号
 *
 * 连线只表达「已走到」：当前步骤及其之前为金色，其后保持灰色，不提前显示进度。
 *
 * 交互：
 *   - 鼠标悬停：节点轻微上浮 + 阴影加深 + 浏览器 title tooltip
 *   - 节点可传 onStepClick 使其可点（演示环境下跳转）
 */
export function StepProgress({ steps, currentIndex, completedIndices, onStepClick }: StepProgressProps) {
  const isCompleted = (i: number) => completedIndices.includes(i)
  const isCurrent = (i: number) => i === currentIndex

  return (
    <div className="bg-card border-b border-border-subtle">
      <div className="flex items-start px-3 pt-4 pb-3">
        {steps.map((step, i) => {
          const completed = isCompleted(i)
          const current = isCurrent(i)

          // hover 时显示的气泡文案
          const tooltip =
            step.hint ??
            (completed
              ? `第 ${i + 1} 步已完成：${step.title}`
              : current
                ? `当前第 ${i + 1} 步：${step.title}`
                : `第 ${i + 1} 步：${step.title}（待完成）`)

          // 左半段（连向前一个节点）与右半段（连向后一个节点）：只标记已经走到的区间
          const leftHalfColor =
            i === 0 ? 'bg-transparent' : i <= currentIndex ? 'bg-gold-500' : 'bg-icon-muted/30'
          const rightHalfColor =
            i === steps.length - 1
              ? 'bg-transparent'
              : i + 1 <= currentIndex
                ? 'bg-gold-500'
                : 'bg-icon-muted/30'

          const clickable = !!onStepClick

          return (
            <div
              key={step.key}
              className={[
                'group relative flex flex-1 flex-col items-center',
                clickable ? 'cursor-pointer' : '',
              ].join(' ')}
              onClick={clickable ? () => onStepClick!(i, step.key) : undefined}
              title={tooltip}
            >
              {/* 左半段连线（除了第一个节点） */}
              {i > 0 && (
                <div
                  className={[
                    'absolute top-[14px] right-1/2 h-[2px] w-1/2 transition-colors',
                    leftHalfColor,
                  ].join(' ')}
                />
              )}
              {/* 右半段连线（除了最后一个节点） */}
              {i < steps.length - 1 && (
                <div
                  className={[
                    'absolute top-[14px] left-1/2 h-[2px] w-1/2 transition-colors',
                    rightHalfColor,
                  ].join(' ')}
                />
              )}

              {/* 状态圆点：三种状态用“描边 → 浅金实心 → 金色勾”递进 */}
              <div
                aria-current={current ? 'step' : undefined}
                className={[
                  'relative z-10 flex h-7 w-7 items-center justify-center rounded-full transition-all duration-200',
                  clickable ? 'group-hover:-translate-y-0.5' : '',
                  completed
                    ? 'bg-gold-500 text-white group-hover:ring-4 group-hover:ring-gold-500/20'
                    : current
                      ? 'bg-accent text-gold-700 ring-2 ring-gold-500 ring-offset-2 ring-offset-card group-hover:ring-4'
                      : 'bg-card text-subtle-foreground ring-1 ring-border group-hover:text-foreground group-hover:ring-gold-400',
                ].join(' ')}
              >
                {completed ? (
                  <Check size={14} strokeWidth={3} />
                ) : (
                  <span className="text-caption font-semibold">{i + 1}</span>
                )}
              </div>

              {/* 步骤标题：当前步骤加粗，已完成/未完成用不同灰度区分 */}
              <p
                className={[
                  'mt-2 w-full truncate px-0.5 text-center text-caption leading-tight transition-all',
                  current
                    ? 'text-foreground font-semibold'
                    : completed
                      ? 'text-foreground'
                      : 'text-subtle-foreground',
                ].join(' ')}
              >
                {step.title}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
