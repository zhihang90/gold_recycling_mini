import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button, Card, FormField, InlineNotice, SelectField, WalletOpeningStepPage, WalletOperationGate } from '@/components'
import { BANK_CITY_OPTIONS, RECOMMENDED_BANKS } from '@/mocks/bankAccounts'
import { readMember } from '@/mocks/member'
import { useReviewState } from '@/lib/useReviewState'
import { isPhoneNumber } from '@/lib/validation'
import {
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  personalWalletOpeningPath,
  saveWalletBankDraft,
  submitWalletBank,
  usePersonalWalletOpening,
  type WalletBankDraft,
} from '@/mocks/walletOpening'

const EMPTY_BANK: WalletBankDraft = {
  accountType: 'personal',
  city: '',
  bank: '',
  branch: '',
  cardNo: '',
  reservedPhone: '',
}

type BankField = keyof WalletBankDraft

export function WalletOpenBankPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.wallet.open.bank')
  const reviewWallet = review.values.wallet ?? 'auto'
  const reviewing = reviewWallet !== 'auto'
  const application = usePersonalWalletOpening(reviewWallet)
  const [draft, setDraft] = useState<WalletBankDraft>(application.bank ?? EMPTY_BANK)
  const [errors, setErrors] = useState<Partial<Record<BankField, string>>>({})
  const accessBlock = getPersonalWalletOpeningAccessBlock(getWalletViewState(readMember()))

  if (accessBlock) {
    return <WalletOperationGate title="绑定银行卡" block={accessBlock} />
  }
  if (application.status !== 'bank-binding') {
    return <Navigate to={personalWalletOpeningPath(application.status, reviewWallet)} replace />
  }

  const update = (field: BankField, value: string) => {
    const next = { ...draft, [field]: value }
    setDraft(next)
    if (!reviewing) saveWalletBankDraft(next)
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const submit = () => {
    const cardNo = draft.cardNo.replace(/\D/g, '')
    const nextErrors: Partial<Record<BankField, string>> = {}
    if (!draft.city) nextErrors.city = '请选择开户省市'
    if (!draft.bank) nextErrors.bank = '请选择开户银行'
    if (!draft.branch.trim()) nextErrors.branch = '请输入开户支行'
    if (!/^\d{16,19}$/.test(cardNo)) nextErrors.cardNo = '请输入 16~19 位本人储蓄卡卡号'
    if (!isPhoneNumber(draft.reservedPhone)) nextErrors.reservedPhone = '请输入正确的银行预留手机号'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    if (!reviewing) submitWalletBank({ ...draft, cardNo })
    navigate(personalWalletOpeningPath('signing', reviewing ? 'signing' : 'auto'))
  }

  return (
    <WalletOpeningStepPage
      title="绑定银行卡"
      step="bank-binding"
      completedIndices={[0]}
      footer={
        <Button size="lg" block onClick={submit}>
          提交并签约
        </Button>
      }
    >
      <Card padding="md" className="space-y-4">
        <FormField label="账户类型" value="对私账户" readOnly />
        <SelectField
          label="开户省市"
          required
          value={draft.city}
          options={BANK_CITY_OPTIONS}
          error={errors.city}
          onChange={(value) => update('city', value)}
        />
        <SelectField
          label="开户银行"
          required
          value={draft.bank}
          options={RECOMMENDED_BANKS.map((bank) => ({ value: bank, label: bank }))}
          error={errors.bank}
          onChange={(value) => update('bank', value)}
        />
        <FormField
          label="开户支行"
          required
          value={draft.branch}
          placeholder="请输入银行卡开户支行"
          error={errors.branch}
          onChange={(value) => update('branch', value)}
        />
        <FormField
          label="银行卡号"
          required
          value={draft.cardNo}
          inputMode="numeric"
          maxLength={19}
          placeholder="请输入本人同名储蓄卡卡号"
          error={errors.cardNo}
          onChange={(value) => update('cardNo', value.replace(/\D/g, ''))}
        />
        <FormField
          label="银行预留手机号"
          required
          value={draft.reservedPhone}
          inputMode="tel"
          maxLength={11}
          placeholder="请输入办卡时预留的手机号"
          hint="用于接收机构签约短信，不默认使用当前登录手机号"
          error={errors.reservedPhone}
          onChange={(value) => update('reservedPhone', value.replace(/\D/g, ''))}
        />
      </Card>
      <InlineNotice tone="warning" title="请核对银行卡信息">
        仅支持本人同名储蓄卡。提交后将向银行预留手机号发送签约通知，中途退出会保留当前申请与已填内容。
      </InlineNotice>
    </WalletOpeningStepPage>
  )
}
