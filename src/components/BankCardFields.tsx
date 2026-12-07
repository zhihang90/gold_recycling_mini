import { useEffect, useState } from 'react'
import { ScanLine } from 'lucide-react'

import { BANK_CITY_OPTIONS, detectBank, formatCardNo } from '@/mocks/bankAccounts'
import { isPhoneNumber } from '@/lib/validation'
import type { BankCardField, BankCardValue } from '@/lib/bankCard'
import { Button } from './Button'
import { Card } from './Card'
import { FormField } from './FormField'
import { IconButton } from './IconButton'
import { PickerField } from './PickerField'
import { PickerSheet } from './PickerSheet'

/** 演示用卡号：6222 02 开头可被识别为工商银行 */
const DEMO_CARD_NO = '6222021234567890'

/**
 * 银行卡字段组：开通钱包「绑定银行卡」与「添加银行卡」共用，
 * 保证字段顺序、标签、占位符与校验文案完全一致。
 */
export function BankCardFields({
  value,
  errors,
  onChange,
  onToast,
}: {
  value: BankCardValue
  errors?: Partial<Record<BankCardField, string>>
  onChange: (field: BankCardField, value: string) => void
  onToast?: (message: string) => void
}) {
  const [cityOpen, setCityOpen] = useState(false)
  const [codeCountdown, setCodeCountdown] = useState(0)

  // 验证码倒计时
  useEffect(() => {
    if (codeCountdown <= 0) return
    const timer = window.setTimeout(() => setCodeCountdown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [codeCountdown])

  const handleCardNo = (next: string) => {
    const digits = next.replace(/\D/g, '').slice(0, 19)
    onChange('cardNo', digits)
    const detected = detectBank(digits)
    if (detected) onChange('bank', detected)
  }

  const handleScan = () => {
    onChange('cardNo', DEMO_CARD_NO)
    const detected = detectBank(DEMO_CARD_NO)
    if (detected) onChange('bank', detected)
    onToast?.('已识别，请核对信息')
  }

  const handleSendCode = () => {
    if (!isPhoneNumber(value.reservedPhone)) {
      onToast?.('请输入正确的手机号')
      return
    }
    setCodeCountdown(60)
    onToast?.(`已发送至 ${value.reservedPhone}`)
  }

  return (
    <>
      <Card padding="lg" className="space-y-3">
        <FormField label="姓名" value={value.holder} readOnly hint="开户人须与实名认证信息一致" />
        <FormField
          label="银行卡号"
          required
          value={formatCardNo(value.cardNo)}
          inputMode="numeric"
          placeholder="请输入本人银行卡号"
          error={errors?.cardNo}
          onChange={handleCardNo}
          trailing={<IconButton icon={ScanLine} label="识别银行卡" onClick={handleScan} />}
        />
        <FormField
          label="银行名称"
          required
          value={value.bank}
          placeholder="输入卡号后自动识别"
          error={errors?.bank}
          onChange={(next) => onChange('bank', next)}
        />
        <PickerField
          label="开户城市"
          required
          value={value.city}
          placeholder="请选择开户城市"
          error={errors?.city}
          onClick={() => setCityOpen(true)}
        />
        <FormField
          label="银行预留手机号"
          required
          value={value.reservedPhone}
          inputMode="numeric"
          maxLength={11}
          placeholder="请输入手机号"
          error={errors?.reservedPhone}
          onChange={(next) => onChange('reservedPhone', next.replace(/\D/g, '').slice(0, 11))}
        />
        <FormField
          label="验证码"
          required
          value={value.code}
          inputMode="numeric"
          maxLength={6}
          placeholder="请输入"
          error={errors?.code}
          onChange={(next) => onChange('code', next.replace(/\D/g, '').slice(0, 6))}
          trailing={
            <Button
              variant="primary"
              size="sm"
              className="shrink-0"
              disabled={codeCountdown > 0}
              onClick={handleSendCode}
            >
              {codeCountdown > 0 ? `${codeCountdown}s 后重发` : '获取验证码'}
            </Button>
          }
        />

        <p className="text-caption text-subtle-foreground">* 建议使用国有六大行或九大商业银行</p>
      </Card>

      <PickerSheet
        open={cityOpen}
        onClose={() => setCityOpen(false)}
        title="选择开户城市"
        options={BANK_CITY_OPTIONS}
        value={value.city}
        onConfirm={(next) => onChange('city', next)}
      />
    </>
  )
}
