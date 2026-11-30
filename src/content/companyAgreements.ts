import amlCommitmentRaw from './company-aml-commitment.md?raw'
import tradingContractRaw from './company-trading-contract.md?raw'
import useCommitmentRaw from './company-use-commitment.md?raw'

interface CompanyAgreementDocument {
  key: string
  content: string
}

/**
 * 企业购金签署协议：正文由 docs/company_contract 下的 docx 原文转成 Markdown。
 * 三份协议在阅读页依次拼接，滚动到底视为阅读完成。
 */
export const COMPANY_AGREEMENT_DOCUMENTS: CompanyAgreementDocument[] = [
  { key: 'trading-contract', content: tradingContractRaw.trim() },
  { key: 'aml-commitment', content: amlCommitmentRaw.trim() },
  { key: 'use-commitment', content: useCommitmentRaw.trim() },
]
