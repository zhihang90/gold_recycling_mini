import { Card, DetailPage, KeyValueRow } from '@/components'
import { readMember } from '@/mocks/member'

/**
 * 企业收款账户：只读展示企业认证时登记的对公账户，不提供新增、修改与删除。
 * 企业提现固定打入该账户，入口由「我的 → 收款账户」直达详情。
 */
export function EnterpriseReceivingAccountPage() {
  const member = readMember()
  const companyName = member?.enterpriseKyc?.baseInfo.companyName ?? '-'
  const bankName = member?.enterpriseKyc?.bank.bankName ?? '-'
  const accountNo = member?.enterpriseKyc?.bank.accountNo ?? '-'

  return (
    <DetailPage title="收款账户">
      <Card padding="md">
        <p className="text-body-strong text-foreground">对公账户</p>
        <div className="mt-3">
          <KeyValueRow label="公司名称" value={companyName} />
          <KeyValueRow label="开户银行" value={bankName} />
          <KeyValueRow label="对公账号" value={accountNo} />
        </div>
      </Card>

      <p className="px-1 text-caption leading-relaxed text-subtle-foreground">
        企业信息仅用于企业实名核验与交易合规审核，如需变更请联系客户经理。
      </p>
    </DetailPage>
  )
}
