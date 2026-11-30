import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle2, Copy } from 'lucide-react'

import {
  BottomSheet,
  Button,
  Card,
  Chip,
  ChipRow,
  DetailPage,
  InlineNotice,
  KeyValueRow,
  Toast,
} from '@/components'
import { formatDateTime } from '@/lib/money'
import {
  RECHARGE_PAYEE,
  RECHARGE_RULES,
  SAMPLE_RECHARGE_ORDER,
  createRechargeOrder,
  creditWallet,
  formatAccountNo,
  maskAccountNo,
} from '@/mocks/wallet'
import { paths } from '@/routes/paths'

const QUICK_AMOUNTS = [500, 1000, 5000, 10000]

type Stage = 'form' | 'submitted'

/** 充值：金额与专属收款账号同屏，提交后弹"已提交"确认层 */
export function RechargePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [stage, setStage] = useState<Stage>('form')
  const [order, setOrder] = useState(() => ({
    ...SAMPLE_RECHARGE_ORDER,
    createdAt: Date.now(),
  }))

  const [amount, setAmount] = useState('1000')
  const [toast, setToast] = useState<string | null>(null)

  const numeric = Number(amount)
  const invalidReason = !amount.trim()
    ? '请输入充值金额'
    : !Number.isFinite(numeric) || numeric <= 0
      ? '请输入正确的金额'
      : numeric < RECHARGE_RULES.min
        ? `单笔最低 ${RECHARGE_RULES.min} 元`
        : numeric > RECHARGE_RULES.max
          ? `单笔最高 ${RECHARGE_RULES.max.toLocaleString('zh-CN')} 元`
          : ''
  const canSubmit = !invalidReason
  const payAmount = canSubmit ? numeric.toFixed(2) : '0.00'

  const copyPayee = async () => {
    const text = `收款户名：${RECHARGE_PAYEE.holder}\n收款账号：${RECHARGE_PAYEE.accountNo}\n开户行：${RECHARGE_PAYEE.bank}\n开户地：${RECHARGE_PAYEE.city}\n转账金额：${payAmount}`
    try {
      await navigator.clipboard.writeText(text)
      setToast('收款信息已复制')
    } catch {
      setToast('复制失败，请长按账号手动复制')
    }
  }

  const submitRecharge = () => {
    if (!canSubmit) {
      setToast(invalidReason)
      return
    }
    createRechargeOrder(numeric)
    setOrder(createRechargeOrder(numeric))
    setStage('submitted')
  }

  /**
   * 先入账再带着弹层直接跳钱包：不关闭弹层，避免先回表单页再跳转的闪屏；
   * 余额写入 store 后钱包页首帧即为新余额。
   */
  const handleConfirm = () => {
    creditWallet(order.amount)
    navigate(paths.meWallet, { replace: true, state: location.state })
  }

  return (
    <>
      <DetailPage
        title="充值"
        onBack={() => navigate(paths.meWallet, { state: location.state })}
        footer={
          <Button block size="lg" disabled={!canSubmit} onClick={submitRecharge}>
            我已完成转账
          </Button>
        }
      >
        {/* 金额输入卡：金色边框强调这是核心操作区 */}
        <Card
          padding="md"
          className="space-y-3 ring-1 ring-gold-200 bg-gradient-to-br from-gold-50/40 to-card"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-caption text-subtle-foreground">充值金额（元）</span>
            <span className="text-caption text-subtle-foreground">
              单笔 {RECHARGE_RULES.min} ~ {RECHARGE_RULES.max.toLocaleString('zh-CN')}
            </span>
          </div>
          <div className="flex items-end gap-1 border-b border-gold-200 pb-2">
            <span className="text-title text-gold-700">¥</span>
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, '').slice(0, 10))}
              inputMode="decimal"
              aria-label="充值金额"
              placeholder="0.00"
              className="min-w-0 flex-1 bg-transparent text-display tabular text-gold-800 outline-none placeholder:text-subtle-foreground"
            />
          </div>
          <ChipRow>
            {QUICK_AMOUNTS.map((item) => (
              <Chip key={item} active={numeric === item} onClick={() => setAmount(String(item))}>
                {item.toLocaleString('zh-CN')}
              </Chip>
            ))}
          </ChipRow>
          {amount && invalidReason ? (
            <p className="text-caption text-destructive">{invalidReason}</p>
          ) : null}
          <p className="text-caption text-subtle-foreground">
            单日上限 {RECHARGE_RULES.daily.toLocaleString('zh-CN')} 元，单月上限{' '}
            {RECHARGE_RULES.monthly.toLocaleString('zh-CN')} 元；充值免手续费。
          </p>
        </Card>

        {/* 收款信息卡 */}
        <Card padding="md" className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-body-strong text-foreground">收款信息</h2>
            <Button variant="text" size="sm" onClick={copyPayee}>
              <Copy size={14} aria-hidden="true" />
              复制全部
            </Button>
          </div>
          <KeyValueRow label="收款户名" value={RECHARGE_PAYEE.holder} />
          <KeyValueRow
            label="收款账号"
            value={<span className="tabular">{formatAccountNo(RECHARGE_PAYEE.accountNo)}</span>}
            emphasis
          />
          <KeyValueRow label="开户行" value={RECHARGE_PAYEE.bank} />
          <KeyValueRow label="开户地" value={RECHARGE_PAYEE.city} />
          <KeyValueRow
            label="转账金额"
            value={<span className="tabular text-price">{payAmount} 元</span>}
            emphasis
          />
        </Card>

        <InlineNotice tone="info" title="转账须知">
          请使用本人同名银行卡转账，收款账号与金额须与页面一致；7×24 可转账，通常 5 分钟内到账。今日充值的本金，次日 00:00 后可提现。
        </InlineNotice>

        <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
      </DetailPage>

      {/* 提交确认层：简洁告知已提交，点"好的"回钱包 */}
      {stage === 'submitted' ? (
        <BottomSheet
          open
          onClose={handleConfirm}
          onBack={handleConfirm}
          title="充值"
          historyKey="recharge-submitted"
          footer={
            <Button block onClick={handleConfirm}>
              好的
            </Button>
          }
        >
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-50 text-gold-700 ring-4 ring-gold-100">
              <CheckCircle2 size={32} aria-hidden="true" />
            </span>
            <p className="text-body-strong text-foreground">充值请求已提交</p>
            <p className="text-caption text-subtle-foreground">
              后台将自动处理到账，成功后余额自动更新。
            </p>
            <div className="mt-2 grid w-full grid-cols-2 gap-0 rounded-md ring-1 ring-border-subtle">
              <div className="border-r border-border-subtle px-3 py-3">
                <p className="text-caption text-subtle-foreground">充值金额</p>
                <p className="mt-1 text-section tabular text-gold-700">
                  {order.amount.toFixed(2)} 元
                </p>
              </div>
              <div className="px-3 py-3">
                <p className="text-caption text-subtle-foreground">收款账号</p>
                <p className="mt-1 text-body tabular text-foreground">
                  {maskAccountNo(order.accountNo)}
                </p>
              </div>
            </div>
            <p className="text-caption text-subtle-foreground">
              提交时间：{formatDateTime(order.createdAt)}
            </p>
          </div>
        </BottomSheet>
      ) : null}
    </>
  )
}
