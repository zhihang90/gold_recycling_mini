import { ReceiptText } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Button, Card } from '.'
import {
  INVOICE_STATUS_LABEL,
  INVOICE_TYPE_LABEL,
  latestInvoiceOfOrder,
  type InvoiceOrderType,
} from '@/mocks/invoices'
import { routePath } from '@/routes/paths'

/**
 * 订单详情的发票区块：未开票 → 申请开票；开票中/已开票 → 查看发票；
 * 已红冲 → 重新申请；售后中/已取消 → 说明不展示操作。
 */
export function InvoiceEntryCard({
  orderId,
  orderType,
  orderStatus,
}: {
  orderId: string
  orderType: InvoiceOrderType
  orderStatus: string
}) {
  const navigate = useNavigate()
  const invoice = latestInvoiceOfOrder(orderId)

  if (orderStatus === 'cancelled' || orderStatus === 'pending-payment') return null

  const applyPath = `${routePath('me.invoices.apply')}?orderId=${orderId}&orderType=${orderType}`
  const detailPath = invoice ? `${routePath('me.invoices.detail').replace(':invoiceId', invoice.id)}` : ''

  if (orderStatus === 'after-sale') {
    return (
      <Card padding="md" className="space-y-1.5">
        <div className="flex items-center gap-2">
          <ReceiptText size={18} className="text-gold-600" />
          <span className="font-semibold">发票</span>
        </div>
        <p className="text-caption text-muted-foreground">售后处理完成后可申请开票</p>
      </Card>
    )
  }

  return (
    <Card padding="md" className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ReceiptText size={18} className="text-gold-600" />
          <span className="font-semibold">发票</span>
        </div>
        {invoice ? (
          <span className="text-caption text-muted-foreground">
            {INVOICE_STATUS_LABEL[invoice.status]}
          </span>
        ) : (
          <span className="text-caption text-muted-foreground">未开票</span>
        )}
      </div>

      {invoice ? (
        <>
          <p className="text-caption text-muted-foreground">
            {INVOICE_TYPE_LABEL[invoice.type]} · 价税合计 ¥{invoice.amount.toLocaleString()}
          </p>
          {invoice.status === 'red-flushed' ? (
            <Button block variant="secondary" onClick={() => navigate(applyPath)}>
              重新申请开票
            </Button>
          ) : (
            <Button block variant="secondary" onClick={() => navigate(detailPath)}>
              查看发票
            </Button>
          )}
        </>
      ) : (
        <>
          <p className="text-caption text-muted-foreground">
            可开具电子发票，开票金额以订单实付为准
          </p>
          <Button block variant="secondary" onClick={() => navigate(applyPath)}>
            申请开票
          </Button>
        </>
      )}
    </Card>
  )
}
