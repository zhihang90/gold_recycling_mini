import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleCheck } from 'lucide-react'

import { BankCardFields, Button, ConfirmDialog, DetailPage, Toast } from '@/components'
import { MAX_BANK_ACCOUNTS, addBankAccount, readBankAccounts } from '@/mocks/bankAccounts'
import { readMember } from '@/mocks/member'
import { paths } from '@/routes/paths'
import {
  EMPTY_BANK_CARD,
  validateBankCard,
  type BankCardField,
  type BankCardValue,
} from '@/lib/bankCard'

/**
 * 添加银行卡：字段与校验和开通钱包「绑定银行卡」共用，保证两处文案一致。
 * 提交成功后弹「添加成功」，回列表页由列表负责展示与删除。
 */
export function BankCardFormPage() {
  const navigate = useNavigate()
  const member = readMember()

  const holder = member?.realNameAuth?.name ?? '张三'
  const [draft, setDraft] = useState<BankCardValue>({ ...EMPTY_BANK_CARD, holder })
  const [errors, setErrors] = useState<Partial<Record<BankCardField, string>>>({})
  const [successOpen, setSuccessOpen] = useState(false)
  /** 提交中：按钮转圈并禁用，避免重复添加 */
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const full = readBankAccounts().length >= MAX_BANK_ACCOUNTS

  const update = (field: BankCardField, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const handleSubmit = () => {
    if (full) {
      setToast(`最多可添加 ${MAX_BANK_ACCOUNTS} 张银行卡`)
      return
    }
    const nextErrors = validateBankCard(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSubmitting(true)
    addBankAccount({
      holder,
      cardNo: draft.cardNo,
      bank: draft.bank,
      city: draft.city,
    })
    window.setTimeout(() => {
      setSubmitting(false)
      setSuccessOpen(true)
      setToast('已添加')
    }, 500)
  }

  return (
    <>
      <DetailPage
        title="添加银行卡"
        footer={
          <Button size="lg" block loading={submitting} onClick={handleSubmit}>
            确定
          </Button>
        }
      >
        <BankCardFields value={draft} errors={errors} onChange={update} onToast={setToast} />
      </DetailPage>

      <ConfirmDialog
        open={successOpen}
        icon={
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
            <CircleCheck size={26} aria-hidden="true" />
          </span>
        }
        title="添加成功"
        description="您已成功添加银行卡，提现将默认打入该账户。"
        confirmOnly
        confirmText="我知道了"
        onConfirm={() => navigate(paths.meAccounts, { replace: true })}
        onClose={() => navigate(paths.meAccounts, { replace: true })}
      />

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
