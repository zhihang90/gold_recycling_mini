import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Copy } from 'lucide-react'

import { Button, Card, Chip, ChipRow, DetailPage, InlineNotice, KeyValueRow, Toast, WalletOperationGate } from '@/components'
import { readMember } from '@/mocks/member'
import { getWalletOperationBlock, getWalletViewState } from '@/mocks/walletOpening'
import {
  RECHARGE_PAYEE,
  RECHARGE_RULES,
  createRechargeOrder,
  formatAccountNo,
} from '@/mocks/wallet'
import { useReviewState } from '@/lib/useReviewState'
import { paths, routePath } from '@/routes/paths'

const QUICK_AMOUNTS = [500, 1000, 5000, 10000]

/** 充值：金额与专属收款账号同屏，提交转账后进入检测页 */
export function RechargePage() {
  const navigate = useNavigate()
  const location = useLocation()

  const [amount, setAmount] = useState('1000')
  const [toast, setToast] = useState<string | null>(null)
  /** 企业钱包走对公转账，充值到账与提现规则与个人一致 */
  const member = readMember()
  const isEnterprise = member?.customerType === 'enterprise'
  const walletReview =
    (location.state as { walletReview?: string } | null)?.walletReview ?? 'auto'
  const walletBlock = getWalletOperationBlock(getWalletViewState(member, walletReview))
  const review = useReviewState('me.recharge')

  // 桌面评审：直接展示空值 / 非法 / 超限金额
  useEffect(() => {
    const value = review.values.amount
    if (value === 'empty') setAmount('')
    else if (value === 'invalid') setAmount('abc')
    else if (value === 'min') setAmount('0.01')
    else if (value === 'max') setAmount('999999')
  }, [review.values.amount])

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
      setToast('已复制')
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
    // 进入检测页：系统检测到账后自动入账，用户无需确认
    navigate(routePath('me.recharge.detail'), { replace: true })
  }

  if (walletBlock) {
    return (
      <WalletOperationGate
        title="充值"
        block={walletBlock}
        onBack={() => navigate(paths.meWallet, { state: location.state })}
      />
    )
  }

  return (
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
          {isEnterprise
            ? '请使用企业对公账户转账，收款账号与金额须与页面一致；7×24 可转账，通常 5 分钟内到账，到账后可随时提现。'
            : '请使用本人同名银行卡转账，收款账号与金额须与页面一致；7×24 可转账，通常 5 分钟内到账，到账后可随时提现。'}
        </InlineNotice>

        <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
      </DetailPage>
  )
}
