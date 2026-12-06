import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ChevronRight, CreditCard } from 'lucide-react'

import {
  Badge,
  BankAccountPickerSheet,
  Button,
  Card,
  ConfirmDialog,
  DetailPage,
  EmptyState,
  KeyValueRow,
  PaymentPasswordSheet,
  TextLink,
  Toast,
  WalletOperationGate,
} from '@/components'
import { useDemoScene } from '@/lib/useDemoScene'
import { useReviewState } from '@/lib/useReviewState'
import { readBankAccounts, tailNo } from '@/mocks/bankAccounts'
import { readMember } from '@/mocks/member'
import { getWalletOperationBlock, getWalletViewState } from '@/mocks/walletOpening'
import { createWithdrawOrder, debitWallet, useWalletBalance } from '@/mocks/wallet'
import { paths } from '@/routes/paths'

/** 提现：可提现余额、金额与到账卡一屏完成，确认后走支付密码 */
export function WithdrawPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const demo = useDemoScene('me.withdraw')
  const member = readMember()
  const isEnterprise = member?.customerType === 'enterprise'
  const walletReview =
    (location.state as { walletReview?: string } | null)?.walletReview ?? 'auto'
  const walletBlock = getWalletOperationBlock(getWalletViewState(member, walletReview))
  const enterpriseBank = member?.enterpriseKyc?.bank
  const review = useReviewState('me.withdraw')
  const [allAccounts] = useState(readBankAccounts)
  const accounts = isEnterprise
    ? enterpriseBank
      ? [
          {
            id: 'enterprise-kyc-account',
            holder: member?.enterpriseKyc?.baseInfo.companyName ?? '',
            cardNo: enterpriseBank.accountNo,
            bank: enterpriseBank.bankName,
            city: '',
            isDefault: true,
          },
        ]
      : []
    : demo === 'empty' || review.values.bank === 'none'
      ? []
      : allAccounts
  const defaultAccount = accounts.find((account) => account.isDefault) ?? accounts[0] ?? null
  const [selectedId, setSelectedId] = useState<string | null>(defaultAccount?.id ?? null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const payTimer = useRef<number | null>(null)
  const payPopListener = useRef<(() => void) | null>(null)

  useEffect(
    () => () => {
      if (payTimer.current) window.clearTimeout(payTimer.current)
      if (payPopListener.current) window.removeEventListener('popstate', payPopListener.current)
    },
    [],
  )

  const selected = accounts.find((account) => account.id === selectedId) ?? null
  const balance = useWalletBalance()
  const available = balance.available
  const numeric = Number(amount)
  const invalidReason = !amount.trim()
    ? '请输入提现金额'
    : !Number.isFinite(numeric) || numeric <= 0
      ? '请输入正确的金额'
      : numeric > available
        ? '超出账户余额'
        : ''
  const canSubmit = !invalidReason && !!selected
  const arrived = canSubmit ? numeric.toFixed(2) : '0.00'
  const cardTail = selected ? tailNo(selected.cardNo) : ''

  // 桌面评审：直接展示空值 / 非法 / 超出余额
  useEffect(() => {
    const value = review.values.amount
    if (value === 'empty') setAmount('')
    else if (value === 'invalid') setAmount('abc')
    else if (value === 'insufficient') setAmount(String(Math.max(available + 1000, 1000)))
  }, [available, review.values.amount])

  if (walletBlock) {
    return (
      <WalletOperationGate
        title="提现"
        block={walletBlock}
        onBack={() => navigate(paths.meWallet, { state: location.state })}
      />
    )
  }

  if (!accounts.length) {
    return (
      <DetailPage title="提现" onBack={() => navigate(paths.meWallet, { state: location.state })}>
        <EmptyState
          icon={CreditCard}
          title={isEnterprise ? '请先绑定对公账户' : '请先绑定银行卡'}
          description={
            isEnterprise
              ? '提现仅支持与企业认证主体一致的对公账户，绑定后可选择到账账户。'
              : '提现仅支持本人同名储蓄卡，绑定后可选择到账卡。'
          }
          action={
            <Button className="mt-4" onClick={() => navigate(paths.meAccountForm)}>
              {isEnterprise ? '添加对公账户' : '添加银行卡'}
            </Button>
          }
        />
      </DetailPage>
    )
  }

  return (
    <DetailPage
      title="提现"
      onBack={() => navigate(paths.meWallet, { state: location.state })}
      footer={
        <Button
          block
          size="lg"
          onClick={() => {
            // 不置灰：未填金额 / 超额时用 toast 提示，而不是禁用按钮
            if (!amount.trim()) {
              setToast('请输入提现金额')
              return
            }
            if (invalidReason) {
              setToast(invalidReason)
              return
            }
            if (!selected) {
              setToast(isEnterprise ? '未获取到企业对公账户' : '请选择到账银行卡')
              return
            }
            setConfirmOpen(true)
          }}
        >
          确认提现
        </Button>
      }
    >
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-subtle-foreground">提现金额（元）</span>
          <TextLink
            tone="primary"
            onClick={() => {
              if (available <= 0) {
                setToast('账户余额不足，无法提现')
                return
              }
              setAmount(available.toFixed(2))
            }}
          >
            全部提现
          </TextLink>
        </div>
        <div className="flex items-end gap-2 border-b border-border-subtle pb-2">
          <span className="text-title text-foreground">¥</span>
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, '').slice(0, 10))}
            inputMode="decimal"
            aria-label="提现金额"
            placeholder="0.00"
            className="min-w-0 flex-1 bg-transparent text-display tabular text-foreground outline-none placeholder:text-subtle-foreground"
          />
        </div>
        {amount && invalidReason ? (
          <p className="text-caption text-destructive">{invalidReason}</p>
        ) : null}
        <p className="text-caption text-subtle-foreground">
          账户余额 {available.toFixed(2)} 元；提现免手续费。
        </p>
      </Card>

      {/* 到账卡与费用信息同卡：先选卡，再看到账明细 */}
      <Card padding="none">
        <button
          type="button"
          onClick={isEnterprise ? undefined : () => setPickerOpen(true)}
          disabled={isEnterprise}
          className="flex w-full items-center gap-3 px-4 py-4 text-left transition active:bg-surface-2"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gold-50 text-gold-700">
            <CreditCard size={18} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-caption text-subtle-foreground">
              {isEnterprise ? '到账账户' : '到账银行卡'}
            </span>
            <span className="mt-0.5 block truncate text-body-strong text-foreground">
              {selected ? `${selected.bank}（${cardTail}）` : '请选择到账账户'}
            </span>
          </span>
          {isEnterprise ? (
            <Badge tone="primary">对公账户</Badge>
          ) : selected?.isDefault ? (
            <Badge tone="primary">默认</Badge>
          ) : null}
          {isEnterprise ? null : (
            <ChevronRight size={16} className="shrink-0 text-icon-muted" aria-hidden="true" />
          )}
        </button>
        {isEnterprise ? (
          <p className="px-4 pb-3 text-caption text-subtle-foreground">
            企业提现固定打入对公账户，不可更换。
          </p>
        ) : null}
        <div className="border-t border-border-subtle px-4 py-1.5">
          <KeyValueRow label="手续费" value="0.00 元" />
          <KeyValueRow
            label="实际到账"
            value={<span className="tabular text-price">{arrived} 元</span>}
            emphasis
          />
          <KeyValueRow label="到账时间" value="实时到账" />
        </div>
      </Card>

      {isEnterprise ? null : (
        <BankAccountPickerSheet
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          accounts={accounts}
          selectedId={selectedId}
          title="选择到账卡"
          emptyHint="还没有绑定银行卡，绑定后可提现至该卡"
          onConfirm={(account) => {
            setSelectedId(account.id)
            setPickerOpen(false)
          }}
          onBind={() => {
            setPickerOpen(false)
            navigate(paths.meAccountForm)
          }}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="确认提现"
        description={
          selected
            ? `提现 ${arrived} 元至${selected.bank}（尾号 ${cardTail}），手续费 0.00 元，实际到账 ${arrived} 元。提交后自动出款，通常实时到账。`
            : ''
        }
        confirmText="确认提现"
        onConfirm={() => {
          setConfirmOpen(false)
          // 确认框关闭时 useDialogGuard 会执行 history.back() 并触发 popstate，
          // 若立即打开密码面板，它会被同一次回退关掉；这里等回退结束再打开。
          let handled = false
          const openPay = () => {
            if (handled) return
            handled = true
            window.removeEventListener('popstate', openPay)
            payPopListener.current = null
            setPayOpen(true)
          }
          payPopListener.current = openPay
          window.addEventListener('popstate', openPay)
          payTimer.current = window.setTimeout(openPay, 800)
        }}
        onClose={() => setConfirmOpen(false)}
      />

      <PaymentPasswordSheet
        open={payOpen}
        onClose={() => setPayOpen(false)}
        onPaid={() => {
          if (!selected) return
          createWithdrawOrder(numeric, selected)
          // 提交即扣减余额，详情页展示处理中并自动更新到账结果
          debitWallet(numeric)
          setPayOpen(false)
          navigate(paths.meWithdrawDetail)
        }}
      />

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </DetailPage>
  )
}
