import type { InvoiceTitle } from '@/mocks/invoices'
import { AgreementCheck } from './AgreementCheck'
import { Card } from './Card'
import { TextLink } from './TextLink'

/** 抬头副标题：企业展示完整税号，个人展示接收邮箱 */
function subtitleOf(title: InvoiceTitle) {
  if (title.type === 'enterprise') return title.taxNo ?? '未填写税号'
  return title.email ?? '个人抬头'
}

/** 按开票用途分组：专票抬头、单位普票抬头、个人普票抬头 */
function groupInvoiceTitles(titles: InvoiceTitle[]) {
  const isSpecial = (title: InvoiceTitle) => title.invoiceType === 'special'
  return [
    {
      label: '专用发票抬头',
      items: titles.filter((title) => title.type === 'enterprise' && isSpecial(title)),
    },
    {
      label: '普通发票抬头-单位',
      items: titles.filter((title) => title.type === 'enterprise' && !isSpecial(title)),
    },
    {
      label: '普通发票抬头-个人',
      items: titles.filter((title) => title.type === 'personal'),
    },
  ].filter((group) => group.items.length > 0)
}

/** 发票抬头分组卡片：列表页与发票管理 Tab 共用 */
export function InvoiceTitleGroups({
  titles,
  onSetDefault,
  onEdit,
  onDelete,
}: {
  titles: InvoiceTitle[]
  onSetDefault: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (title: InvoiceTitle) => void
}) {
  return (
    <>
      {groupInvoiceTitles(titles).map((group) => (
        <section key={group.label} className="space-y-2">
          <h2 className="px-1 text-body-strong text-foreground">{group.label}</h2>
          {group.items.map((title) => (
            <Card key={title.id} padding="md" className="space-y-1">
              <p className="text-body-strong text-foreground">{title.name}</p>
              <p className="tabular text-caption text-subtle-foreground">{subtitleOf(title)}</p>

              <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-1">
                <AgreementCheck
                  shape="circle"
                  align="center"
                  checked={title.isDefault}
                  disabled={title.isDefault}
                  onChange={() => onSetDefault(title.id)}
                  className="shrink-0"
                >
                  设为默认
                </AgreementCheck>
                <div className="flex shrink-0 items-center gap-2">
                  <TextLink onClick={() => onDelete(title)}>删除</TextLink>
                  <span aria-hidden="true" className="h-3.5 w-px bg-border-subtle" />
                  <TextLink onClick={() => onEdit(title.id)}>修改</TextLink>
                </div>
              </div>
            </Card>
          ))}
        </section>
      ))}
    </>
  )
}
