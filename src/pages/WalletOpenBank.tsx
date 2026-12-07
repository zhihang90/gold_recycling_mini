import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  BankCardFields,
  Button,
  Toast,
  WalletOpeningStepPage,
  WalletOperationGate,
} from '@/components'
import { readMember } from '@/mocks/member'
import { useReviewState } from '@/lib/useReviewState'
import {
  EMPTY_BANK_CARD,
  validateBankCard,
  type BankCardField,
  type BankCardValue,
} from '@/lib/bankCard'
import {
  getPersonalWalletOpeningAccessBlock,
  getWalletViewState,
  personalWalletOpeningPath,
  saveWalletBankDraft,
  submitWalletBank,
  usePersonalWalletOpening,
  type WalletBankDraft,
} from '@/mocks/walletOpening'

/** 表单值转为开通申请里保存的银行卡信息，验证码不落库 */
function toWalletBankDraft(value: BankCardValue): WalletBankDraft {
  return {
    city: value.city,
    bank: value.bank,
    cardNo: value.cardNo,
    reservedPhone: value.reservedPhone,
  }
}

export function WalletOpenBankPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.wallet.open.bank')
  const reviewing = review.reviewMode
  const application = usePersonalWalletOpening(reviewing ? 'bank-binding' : 'auto')
  const holder = readMember()?.realNameAuth?.name ?? '张三'
  const [draft, setDraft] = useState<BankCardValue>(() => ({
    ...EMPTY_BANK_CARD,
    holder,
    ...(application.bank ?? {}),
  }))
  const [errors, setErrors] = useState<Partial<Record<BankCardField, string>>>({})
  const [toast, setToast] = useState<string | null>(null)
  const accessBlock = reviewing
    ? null
    : getPersonalWalletOpeningAccessBlock(getWalletViewState(readMember()))

  if (accessBlock) {
    return <WalletOperationGate title="绑定银行卡" block={accessBlock} />
  }
  if (!reviewing && application.status !== 'bank-binding') {
    return <Navigate to={personalWalletOpeningPath(application.status)} replace />
  }

  const update = (field: BankCardField, value: string) => {
    const next = { ...draft, [field]: value }
    setDraft(next)
    if (!reviewing) saveWalletBankDraft(toWalletBankDraft(next))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const submit = () => {
    const nextErrors = validateBankCard(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    if (!reviewing) submitWalletBank(toWalletBankDraft(draft))
    navigate(review.reviewPath(personalWalletOpeningPath('signing')))
  }

  return (
    <>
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
        <BankCardFields
          value={draft}
          errors={errors}
          onChange={update}
          onToast={setToast}
        />
      </WalletOpeningStepPage>

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
