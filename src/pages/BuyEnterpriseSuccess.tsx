import { Button, Card, DetailPage, EmptyState, KeyValueRow, PriceText, ResultStatus } from '@/components'
import { ReceiptText } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { useDemoScene } from '@/lib/useDemoScene'
import { readCheckoutResult, type CheckoutResult } from '@/mocks/checkout'
import { ENTERPRISE_PICKUP_POINT } from '@/mocks/enterprisePickup'
import { enterpriseSalePriceOf } from '@/mocks/pricing'
import { enterpriseOrderDetailPath, routePath } from '@/routes/paths'

/**
 * 企业买金支付成功：独立全屏结果页。
 * 文案只讲服务点自提与钱包扣款，不复用个人支付成功页的「尽快安排发货」。
 */
export function BuyEnterpriseSuccessPage() {
  const navigate = useNavigate()
  /** 演示直达：?demo=success 直接渲染成功态，不写存储 */
  const demo = useDemoScene('buy.enterprise.success') === 'success'
  const stored = readCheckoutResult()
  const demoResult: CheckoutResult = {
    amount: enterpriseSalePriceOf(100),
    count: 100,
    createdAt: Date.now(),
    enterprisePickup: { grams: 100, point: ENTERPRISE_PICKUP_POINT.name },
  }
  const result = demo ? demoResult : stored?.enterprisePickup ? stored : null
  /** 真实流程取刚生成的订单号；demo 直达没有真实订单，兜底到一笔待提货演示订单 */
  const orderDetailId = result?.orderId ?? 'EO20261127001'

  /** 结果页返回固定回企业订单列表，不再回到支付 / 确认订单流程 */
  const backToOrders = () => navigate(routePath('orders.enterprise'), { replace: true })
  const goBuyEnterprise = () => navigate(routePath('buy.enterprise'))

  if (!result) {
    return (
      <DetailPage title="支付成功" onBack={backToOrders}>
        <EmptyState
          icon={ReceiptText}
          title="没有可展示的支付结果"
          description="完成企业购金支付后，可在这里查看自提信息。"
          action={<Button onClick={goBuyEnterprise}>返回企业买金</Button>}
        />
      </DetailPage>
    )
  }

  const grams = result.enterprisePickup?.grams ?? result.count

  return (
    <DetailPage title="支付成功" onBack={backToOrders}>
      <div className="pt-6">
        <ResultStatus
          status="success"
          title="支付成功"
          description="我们已收到您的付款，请携带本人身份证件前往水贝展厅自提"
          primaryAction={
            <div className="grid w-full grid-cols-2 gap-3">
              <Button
                variant="secondary"
                block
                onClick={() => navigate(enterpriseOrderDetailPath(orderDetailId))}
              >
                查看订单
              </Button>
              <Button block onClick={goBuyEnterprise}>
                继续买金
              </Button>
            </div>
          }
        />
      </div>

      <Card padding="md">
        <p className="pb-1 text-body-strong text-foreground">自提信息</p>
        <KeyValueRow label="自提服务点" value={ENTERPRISE_PICKUP_POINT.name} />
        <KeyValueRow label="服务点地址" value={ENTERPRISE_PICKUP_POINT.address} />
        <KeyValueRow label="营业时间" value={ENTERPRISE_PICKUP_POINT.hours} />
        <KeyValueRow label="提货克重" value={`${grams} 克`} />
        <KeyValueRow label="支付方式" value="钱包支付" />
        <div className="mt-1 flex items-center justify-between border-t border-border-subtle pt-3">
          <span className="text-body text-foreground">实付金额</span>
          <PriceText value={result.amount} size="section" tone="price" />
        </div>
      </Card>

      <p className="px-1 text-micro leading-relaxed text-subtle-foreground">
        提货时请出示提货人本人身份证件，并当面核对金条克重、钢印与质检证书。
      </p>
    </DetailPage>
  )
}
