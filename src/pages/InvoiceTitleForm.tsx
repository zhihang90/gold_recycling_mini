import {
  AgreementCheck,
  BottomSheet,
  Button,
  Card,
  Chip,
  ChipRow,
  ConfirmDialog,
  DetailPage,
  EmptyState,
  FormField,
  SwitchField,
  TextLink,
  Toast,
} from '@/components'
import { ChevronDown, ChevronUp, ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import {
  deleteInvoiceTitle,
  findInvoiceTitle,
  saveInvoiceTitle,
  type InvoiceTitleType,
  type InvoiceType,
} from '@/mocks/invoices'
import { routePath } from '@/routes/paths'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const TYPE_ITEMS: { value: InvoiceTitleType; label: string }[] = [
  { value: 'personal', label: '个人' },
  { value: 'enterprise', label: '单位' },
]

const INVOICE_TYPE_ITEMS: { value: InvoiceType; label: string }[] = [
  { value: 'normal', label: '普通发票' },
  { value: 'special', label: '专用发票' },
]

/**
 * 发票抬头新增 / 编辑：分行式表单，类型、票种与抬头主体在一张卡内完成。
 */
export function InvoiceTitleFormPage() {
  const navigate = useNavigate()
  const { titleId } = useParams<{ titleId: string }>()
  const [searchParams] = useSearchParams()

  const isNew = !titleId || titleId === 'new'
  const existing = isNew ? undefined : findInvoiceTitle(titleId)
  const typeParam = searchParams.get('type')
  const initialType: InvoiceTitleType =
    existing?.type ?? (typeParam === 'enterprise' ? 'enterprise' : 'personal')
  const initialInvoiceType: InvoiceType = existing?.invoiceType ?? 'normal'

  const [type, setType] = useState<InvoiceTitleType>(initialType)
  const [invoiceType, setInvoiceType] = useState<InvoiceType>(initialInvoiceType)
  const [name, setName] = useState(existing?.name ?? '')
  const [email, setEmail] = useState(existing?.email ?? '')
  const [taxNo, setTaxNo] = useState(existing?.taxNo ?? '')
  const [address, setAddress] = useState(existing?.address ?? '')
  const [phone, setPhone] = useState(existing?.phone ?? '')
  const [bankName, setBankName] = useState(existing?.bankName ?? '')
  const [bankAccount, setBankAccount] = useState(existing?.bankAccount ?? '')
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? false)
  const [showMore, setShowMore] = useState(isNew)
  const [agreed, setAgreed] = useState(false)
  const [agreementOpen, setAgreementOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const taxNoValid = /^[0-9A-Z]{18}$/.test(taxNo.trim())

  if (!isNew && !existing) {
    return (
      <DetailPage
        title="发票抬头"
        footer={
          <Button size="lg" block onClick={() => navigate(routePath('me.invoices.titles'))}>
            返回抬头列表
          </Button>
        }
      >
        <EmptyState
          icon={ReceiptText}
          title="抬头不存在"
          description="该抬头可能已被删除，请返回发票抬头列表重新选择。"
        />
      </DetailPage>
    )
  }

  const handleTaxNo = (value: string) => {
    setTaxNo(value.replace(/\s+/g, '').slice(0, 18).toUpperCase())
  }

  const handleTypeChange = (next: InvoiceTitleType) => {
    setType(next)
    if (next === 'personal') {
      setInvoiceType('normal')
      setAgreed(false)
    }
  }

  const handleInvoiceTypeChange = (next: InvoiceType) => {
    if (next === 'special' && type !== 'enterprise') {
      setType('enterprise')
    }
    if (next === 'special') setShowMore(true)
    setInvoiceType(next)
  }

  const handleSave = () => {
    if (!name.trim()) {
      setToast('请输入发票抬头')
      return
    }
    if (type === 'enterprise' && !taxNoValid) {
      setToast('请输入 18 位单位税号')
      return
    }
    if (invoiceType === 'special') {
      if (!address.trim()) {
        setToast('请输入注册地址')
        return
      }
      if (!phone.trim()) {
        setToast('请输入注册电话')
        return
      }
      if (!bankName.trim()) {
        setToast('请输入开户银行')
        return
      }
      if (!bankAccount.trim()) {
        setToast('请输入银行账号')
        return
      }
    }
    if (email.trim() && !EMAIL_RE.test(email.trim())) {
      setToast('请输入正确的收票邮箱')
      return
    }
    if (isNew && invoiceType === 'special' && !agreed) {
      setToast('请先阅读并同意《专用发票抬头确认书》')
      return
    }

    setSaving(true)
    saveInvoiceTitle({
      id: existing?.id,
      type,
      invoiceType,
      name: name.trim(),
      email: email.trim() || undefined,
      isDefault,
      ...(type === 'enterprise'
        ? {
            taxNo: taxNo.trim(),
            address: address.trim() || undefined,
            phone: phone.trim() || undefined,
            bankName: bankName.trim() || undefined,
            bankAccount: bankAccount.trim() || undefined,
          }
        : {}),
    })
    setToast('发票抬头已保存')
    window.setTimeout(() => navigate(routePath('me.invoices.titles'), { replace: true }), 600)
  }

  const handleDeleteClick = () => {
    if (!existing) return
    if (existing.isDefault) {
      setToast('默认抬头不可删除，请先设置其他抬头为默认')
      return
    }
    setDeleteOpen(true)
  }

  const handleDelete = () => {
    if (!existing) return
    try {
      deleteInvoiceTitle(existing.id)
      navigate(routePath('me.invoices.titles'), { replace: true })
    } catch (error) {
      setDeleteOpen(false)
      setToast(error instanceof Error ? error.message : '删除失败，请稍后重试')
    }
  }

  const submitDisabled = saving

  return (
    <>
      <DetailPage
        title={existing ? '编辑发票抬头' : '添加发票抬头'}
        contentClassName="space-y-4"
        footer={
          <div className="space-y-3">
            {isNew && invoiceType === 'special' ? (
              <AgreementCheck
                checked={agreed}
                onChange={setAgreed}
                shape="circle"
                align="center"
                className="rounded-sm bg-card px-3 ring-1 ring-border-subtle"
              >
                我已阅读并同意
                <TextLink inline tone="link" onClick={() => setAgreementOpen(true)}>
                  《专用发票抬头确认书》
                </TextLink>
              </AgreementCheck>
            ) : null}
            {existing ? (
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" size="lg" block onClick={handleDeleteClick}>
                  删除
                </Button>
                <Button
                  size="lg"
                  block
                  loading={saving}
                  disabled={submitDisabled}
                  onClick={handleSave}
                >
                  提交
                </Button>
              </div>
            ) : (
              <Button
                size="lg"
                block
                loading={saving}
                disabled={submitDisabled}
                onClick={handleSave}
              >
                提交
              </Button>
            )}
          </div>
        }
      >
        <Card padding="md">
          <div className="flex min-h-12 items-center gap-3 border-b border-border-subtle py-2">
            <p className="w-20 shrink-0 whitespace-nowrap text-body text-muted-foreground">发票类型</p>
            {isNew ? (
              <ChipRow>
                {INVOICE_TYPE_ITEMS.map((item) => (
                  <Chip
                    key={item.value}
                    active={invoiceType === item.value}
                    onClick={() => handleInvoiceTypeChange(item.value)}
                  >
                    {item.label}
                  </Chip>
                ))}
              </ChipRow>
            ) : (
              <ChipRow>
                <Chip active className="pointer-events-none">
                  {INVOICE_TYPE_ITEMS.find((item) => item.value === invoiceType)?.label}
                </Chip>
              </ChipRow>
            )}
          </div>

          <div className="flex min-h-12 items-center gap-3 border-b border-border-subtle py-2">
            <p className="w-20 shrink-0 whitespace-nowrap text-body text-muted-foreground">抬头类型</p>
            {isNew ? (
              <ChipRow>
                {TYPE_ITEMS.map((item) => (
                  <Chip
                    key={item.value}
                    active={type === item.value}
                    onClick={() => handleTypeChange(item.value)}
                  >
                    {item.label}
                  </Chip>
                ))}
              </ChipRow>
            ) : (
              <ChipRow>
                <Chip active className="pointer-events-none">
                  {TYPE_ITEMS.find((item) => item.value === type)?.label}
                </Chip>
              </ChipRow>
            )}
          </div>

          <FormField
            bare
            inline
            className="py-0.5"
            labelClassName="w-20 text-muted-foreground"
            label="发票抬头"
            required
            placeholder="请输入发票抬头"
            maxLength={60}
            value={name}
            onChange={setName}
          />

          {type === 'enterprise' ? (
            <FormField
              bare
              inline
              className="py-0.5"
              labelClassName="w-20 text-muted-foreground"
              label="单位税号"
              required
              maxLength={18}
              placeholder="请输入单位税号"
              value={taxNo}
              onChange={handleTaxNo}
              error={taxNo.length > 0 && !taxNoValid ? '请输入 18 位单位税号' : undefined}
            />
          ) : null}

          <FormField
            bare
            inline
            className={type === 'personal' ? 'border-b-0 py-0.5' : 'py-0.5'}
            labelClassName="w-20 text-muted-foreground"
            label="收票邮箱"
            type="email"
            inputMode="email"
            placeholder="选填"
            value={email}
            onChange={setEmail}
          />

          {type === 'enterprise' && (showMore || invoiceType === 'special') ? (
            <>
              <FormField
                bare
                inline
                className="py-0.5"
                labelClassName="w-20 text-muted-foreground"
                label="注册地址"
                required={invoiceType === 'special'}
                placeholder={invoiceType === 'special' ? '请输入注册地址' : '选填'}
                value={address}
                onChange={setAddress}
              />
              <FormField
                bare
                inline
                className="py-0.5"
                labelClassName="w-20 text-muted-foreground"
                label="注册电话"
                required={invoiceType === 'special'}
                type="tel"
                inputMode="tel"
                maxLength={20}
                placeholder={invoiceType === 'special' ? '请输入注册电话' : '选填'}
                value={phone}
                onChange={setPhone}
              />
              <FormField
                bare
                inline
                className="py-0.5"
                labelClassName="w-20 text-muted-foreground"
                label="开户银行"
                required={invoiceType === 'special'}
                placeholder={invoiceType === 'special' ? '请输入开户银行' : '选填'}
                value={bankName}
                onChange={setBankName}
              />
              <FormField
                bare
                inline
                className="py-0.5"
                labelClassName="w-20 text-muted-foreground"
                label="银行账号"
                required={invoiceType === 'special'}
                inputMode="numeric"
                placeholder={invoiceType === 'special' ? '请输入银行账号' : '选填'}
                value={bankAccount}
                onChange={(value) => setBankAccount(value.replace(/\D/g, '').slice(0, 30))}
              />
            </>
          ) : null}

          {type === 'enterprise' && invoiceType !== 'special' ? (
            <div className="flex justify-center pt-2">
              <TextLink onClick={() => setShowMore((value) => !value)}>
                {showMore ? '收起' : '更多选填项'}
                {showMore ? (
                  <ChevronUp size={16} className="shrink-0" />
                ) : (
                  <ChevronDown size={16} className="shrink-0" />
                )}
              </TextLink>
            </div>
          ) : null}
        </Card>

        <SwitchField
          label="设为默认发票"
          description="设置为默认，后续下单优先使用以上发票信息"
          checked={isDefault}
          onChange={setIsDefault}
        />
      </DetailPage>

      <BottomSheet
        open={agreementOpen}
        onClose={() => setAgreementOpen(false)}
        title="专用发票抬头确认书"
        footer={
          <Button
            size="lg"
            block
            onClick={() => {
              setAgreed(true)
              setAgreementOpen(false)
            }}
          >
            我已阅读并同意
          </Button>
        }
      >
        <div className="space-y-4 text-body text-muted-foreground">
          <p>
            根据国家税法及发票管理相关规定，任何单位和个人不得要求他人为自己开具与实际经营业务情况不符的专用发票【包括并不限于
            (1) 在没有货物采购或者没有接受应税劳务的情况下要求他人为自己开具专用发票；(2)
            虚有货物采购或者接受应税劳务但要求他人为自己开具数量或金额与实际不符的专用发票】，否则属于“虚开专用发票”。
          </p>
          <p>
            我已充分了解上述各项相关国家税法和发票管理规定，并确认仅就我司实际购买商品或服务索取发票。如我司未按国家相关规定申请开具或使用专用发票，由我司自行承担相应法律后果。
          </p>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={deleteOpen}
        tone="danger"
        title="删除发票抬头"
        description="删除后无法恢复，申请开票时将不能再选择该抬头。"
        confirmText="删除"
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
