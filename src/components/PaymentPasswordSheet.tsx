import { Button } from './Button'
import { PayPasswordKeypad } from './PayPasswordKeypad'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { Delete, Loader2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { useDialogGuard } from '@/lib/useDialogGuard'
import { cn } from '@/lib/utils'
import {
  DEMO_WRONG_PAY_PASSWORD,
  clearPayPasswordFailures,
  hasPayPassword,
  payPasswordLockRemainMs,
  recordPayPasswordFailure,
  savePayPassword,
  verifyPayPassword,
} from '@/mocks/payPassword'
import { routePath } from '@/routes/paths'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const

/**
 * 支付密码弹层：模拟微信支付密码面板（仅本地原型，不发真实支付请求）。
 * - 6 位密码输入完成 → 短暂「支付中」→ onPaid
 * - 关闭（遮罩 / Esc / 返回）与滚动锁、焦点归还全部走 useDialogGuard
 * - 支付中禁止关闭，避免中途打断
 */
export function PaymentPasswordSheet({
  open,
  onClose,
  onPaid,
  skipVerify = false,
  deadline,
  onExpired,
}: {
  open: boolean
  onClose: () => void
  onPaid: () => void
  /** 桌面评审态：跳过真实密码比对，任意 6 位即可通过 */
  skipVerify?: boolean
  /** 支付截止时间（毫秒）：展示剩余时间，到点回调 */
  deadline?: number
  onExpired?: () => void
}) {
  const [digits, setDigits] = useState('')
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)
  /** 是否已设置支付密码：未设置时在弹层内先设置，避免打断支付 */
  const [configured, setConfigured] = useState(hasPayPassword() || skipVerify)
  const [setupStage, setSetupStage] = useState<'enter' | 'confirm' | null>(null)
  const [setupFirst, setSetupFirst] = useState('')
  const [setupConfirm, setSetupConfirm] = useState('')
  const [setupError, setSetupError] = useState('')
  const [notice, setNotice] = useState('')
  /** 密码锁定剩余秒数：>0 时禁用输入，仅可通过人脸重置解锁 */
  const [lockedRemain, setLockedRemain] = useState(0)
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)
  const paidRef = useRef(false)
  const onPaidRef = useRef(onPaid)
  onPaidRef.current = onPaid
  /** 支付剩余秒数；无 deadline 时不展示 */
  const [remaining, setRemaining] = useState<number | null>(null)
  const expiredRef = useRef(false)
  const onExpiredRef = useRef(onExpired)
  onExpiredRef.current = onExpired

  // 锁价倒计时：到点只回调一次，由页面负责关单与关闭弹层
  useEffect(() => {
    if (!open || !deadline) {
      setRemaining(null)
      expiredRef.current = false
      return
    }
    expiredRef.current = false
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemaining(left)
      if (left <= 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpiredRef.current?.()
      }
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [deadline, open])

  const handleClose = () => {
    if (!paying) onClose()
  }

  /** 锁定后通过人脸重置：关闭弹层并携带当前路径，设置完成可回到本页 */
  const goFaceReset = () => {
    const current = window.location.hash.replace(/^#/, '') || '/'
    onClose()
    navigate(
      `${routePath('me.payPasswordFace')}?mode=change&redirect=${encodeURIComponent(current)}`,
    )
  }

  // 滚动锁 + Esc + popstate + focus 归还
  useDialogGuard({ open, onClose: handleClose, panelRef, historyKey: '__pay' })

  // 每次打开重置输入；关闭后延迟卸载以播完退场动效
  useEffect(() => {
    if (open) {
      setDigits('')
      setPaying(false)
      setError('')
      setConfigured(hasPayPassword() || skipVerify)
      setSetupStage(null)
      setSetupFirst('')
      setSetupConfirm('')
      setSetupError('')
      setNotice('')
      setLockedRemain(Math.ceil(payPasswordLockRemainMs() / 1000))
      paidRef.current = false
      setMounted(true)
      const frame = window.requestAnimationFrame(() => setShown(true))
      return () => window.cancelAnimationFrame(frame)
    }
    setShown(false)
    const timer = window.setTimeout(() => setMounted(false), 240)
    return () => window.clearTimeout(timer)
  }, [open, skipVerify])

  // 锁定倒计时：到 0 自动恢复输入
  useEffect(() => {
    if (!open || lockedRemain <= 0) return
    const timer = window.setInterval(() => {
      setLockedRemain((current) => {
        if (current <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return current - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [lockedRemain, open])

  // 物理键盘输入（桌面浏览器调试用）
  useEffect(() => {
    if (!open || paying || !configured || lockedRemain > 0) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) {
        setDigits((prev) => (prev.length >= 6 ? prev : prev + event.key))
      } else if (event.key === 'Backspace') {
        setDigits((prev) => prev.slice(0, -1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [configured, lockedRemain, open, paying])

  // 输入满 6 位：校验支付密码，正确后进入支付中；错误清空重输，连续 3 次锁定 10 分钟
  useEffect(() => {
    if (!open || !configured || lockedRemain > 0 || digits.length !== 6 || paidRef.current) return
    // 评审态默认放行任意 6 位，但保留固定错误密码用于演示输错与锁定
    const demoWrong = skipVerify && digits === DEMO_WRONG_PAY_PASSWORD
    if (demoWrong || (!skipVerify && !verifyPayPassword(digits))) {
      const result = recordPayPasswordFailure()
      setDigits('')
      if (result.locked) {
        setLockedRemain(Math.ceil(payPasswordLockRemainMs() / 1000))
        setError('支付密码连续输错 3 次，已锁定 10 分钟')
      } else {
        setError(`支付密码错误，还可尝试 ${result.remainingAttempts} 次`)
      }
      return
    }
    // 评审放行成功时同步清零连续错误计数，便于反复演示 3 次输错
    if (skipVerify) clearPayPasswordFailures()
    paidRef.current = true
    setPaying(true)
    const timer = window.setTimeout(() => onPaidRef.current(), 700)
    return () => window.clearTimeout(timer)
  }, [configured, digits, lockedRemain, open, skipVerify])

  /** 首次支付时在弹层内设置支付密码，设置完直接继续支付 */
  const handleSetupEnter = (value: string) => {
    setSetupFirst(value)
    setSetupError('')
    if (value.length === 6) {
      window.setTimeout(() => {
        setSetupStage('confirm')
        setSetupConfirm('')
      }, 160)
    }
  }

  const handleSetupConfirm = (value: string) => {
    setSetupConfirm(value)
    setSetupError('')
    if (value.length !== 6) return
    if (value !== setupFirst) {
      setSetupError('两次输入的密码不一致，请重新设置')
      setSetupFirst('')
      setSetupConfirm('')
      setSetupStage('enter')
      return
    }
    savePayPassword(value)
    setConfigured(true)
    setSetupStage(null)
    setNotice('支付密码已设置，请输入密码完成支付')
  }

  if (!mounted) return null

  const content = (
    <div className="absolute inset-0 z-50">
      <div
        onClick={handleClose}
        className={cn(
          'absolute inset-0 bg-overlay transition-opacity duration-[var(--motion-base)] ease-[var(--ease-standard)]',
          shown ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="请输入支付密码"
        tabIndex={-1}
        className={cn(
          'absolute inset-x-0 bottom-0 overflow-hidden rounded-t-lg bg-card shadow-lg outline-none',
          'transition-transform duration-[var(--motion-base)]',
          shown ? 'translate-y-0 ease-[var(--ease-enter)]' : 'translate-y-full ease-[var(--ease-exit)]',
        )}
      >
        <div className="flex h-12 items-center justify-between border-b border-border-subtle px-4">
          <span className="text-body-strong text-foreground">请输入支付密码</span>
          <button
            type="button"
            onClick={handleClose}
            disabled={paying}
            aria-label="关闭"
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition active:bg-surface-2 disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>

        {remaining !== null ? (
          <div className="border-b border-border-subtle bg-surface-2 px-4 py-2 text-center text-caption text-muted-foreground">
            {remaining > 0 ? (
              <>
                支付剩余 <span className="tabular text-destructive">{remaining}</span> 秒，超时订单将自动取消
              </>
            ) : (
              '支付已超时，订单已取消'
            )}
          </div>
        ) : null}

        <div className="px-6 pt-5 pb-4">
          {configured ? null : (
            <p className="text-body text-muted-foreground">
              {setupStage === 'enter'
                ? '设置支付密码'
                : setupStage === 'confirm'
                  ? '请再次输入支付密码'
                  : '尚未设置支付密码'}
            </p>
          )}

          {configured ? (
            lockedRemain > 0 ? (
              <div className="rounded-md bg-surface-2 px-3 py-4 text-center">
                <p className="text-body-strong text-foreground">支付密码已锁定</p>
                <p className="mt-1 text-caption text-muted-foreground">
                  剩余{' '}
                  <span className="tabular text-destructive">
                    {String(Math.floor(lockedRemain / 60)).padStart(2, '0')}:
                    {String(lockedRemain % 60).padStart(2, '0')}
                  </span>
                  ，可通过人脸识别重置密码并立即解锁
                </p>
              </div>
            ) : (
              <>
                <div className="flex h-11 overflow-hidden rounded-md ring-1 ring-border">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div
                      key={i}
                      className={cn(
                        'flex flex-1 items-center justify-center border-border-subtle',
                        i < 5 && 'border-r',
                        i === digits.length && !paying && 'bg-surface-2',
                      )}
                    >
                      {i < digits.length ? (
                        <span className="h-2 w-2 rounded-full bg-foreground" />
                      ) : null}
                    </div>
                  ))}
                </div>
                {error ? <p className="mt-2 text-caption text-destructive">{error}</p> : null}
                {notice ? <p className="mt-2 text-caption text-success">{notice}</p> : null}
              </>
            )
          ) : setupStage ? (
            <div className="mt-4">
              <PayPasswordKeypad
                {...(setupStage === 'enter'
                  ? { value: setupFirst, onChange: handleSetupEnter }
                  : { value: setupConfirm, onChange: handleSetupConfirm })}
                error={setupError}
              />
            </div>
          ) : (
            <div className="mt-4 rounded-md bg-surface-2 px-3 py-3 text-caption text-muted-foreground">
              设置支付密码后，可使用余额支付、提现等功能。
            </div>
          )}
        </div>

        {!configured && !setupStage ? (
          <div className="px-6 pb-6">
            <Button block onClick={() => setSetupStage('enter')}>
              设置支付密码
            </Button>
          </div>
        ) : !configured ? null : paying ? (
          <div className="flex h-48 items-center justify-center gap-2 border-t border-border-subtle text-body text-muted-foreground">
            <Loader2 size={18} className="animate-spin" />
            支付中…
          </div>
        ) : lockedRemain > 0 ? (
          <div className="px-6 pb-6 pt-1">
            <Button block variant="secondary" onClick={goFaceReset}>
              通过人脸重置密码
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-3 pb-[env(safe-area-inset-bottom)]">
            {KEYS.map((key, i) => {
              const isLastCol = i % 3 === 2
              const isLastRow = i >= 9
              if (!key) {
                return (
                  <div
                    key={i}
                    className={cn(
                      'h-12',
                      !isLastCol && 'border-r border-border-subtle',
                      !isLastRow && 'border-b border-border-subtle',
                    )}
                  />
                )
              }
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={key === 'del' ? '删除' : key}
                  onClick={() => {
                    if (key === 'del') setDigits((prev) => prev.slice(0, -1))
                    else setDigits((prev) => (prev.length >= 6 ? prev : prev + key))
                  }}
                  className={cn(
                    'flex h-12 items-center justify-center text-section text-foreground transition active:bg-surface-2',
                    !isLastCol && 'border-r border-border-subtle',
                    !isLastRow && 'border-b border-border-subtle',
                  )}
                >
                  {key === 'del' ? <Delete size={22} /> : key}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )

  const host = document.querySelector('[data-phone-frame]')
  return host ? createPortal(content, host) : content
}
