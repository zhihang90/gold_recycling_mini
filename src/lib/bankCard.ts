import { isPhoneNumber } from './validation'

/** 银行卡表单字段：开通钱包与收款账户共用同一套字段、文案与校验 */
export interface BankCardValue {
  holder: string
  cardNo: string
  bank: string
  city: string
  reservedPhone: string
  code: string
}

export type BankCardField = Exclude<keyof BankCardValue, 'holder'>

export const EMPTY_BANK_CARD: BankCardValue = {
  holder: '',
  cardNo: '',
  bank: '',
  city: '',
  reservedPhone: '',
  code: '',
}

/** 两页共用的校验，保证必填与报错文案一致 */
export function validateBankCard(
  value: BankCardValue,
): Partial<Record<BankCardField, string>> {
  const errors: Partial<Record<BankCardField, string>> = {}
  if (value.cardNo.length < 16 || value.cardNo.length > 19) {
    errors.cardNo = '请输入正确的银行卡号'
  }
  if (!value.bank.trim()) errors.bank = '请输入银行名称或识别卡号'
  if (!value.city) errors.city = '请选择开户城市'
  if (!isPhoneNumber(value.reservedPhone)) errors.reservedPhone = '请输入正确的银行预留手机号'
  if (value.code.length !== 6) errors.code = '请输入 6 位验证码'
  return errors
}
