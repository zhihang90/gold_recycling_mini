import { Card, DetailPage, PlatformQualificationsCard } from '@/components'

export function AboutUsPage() {
  return (
    <DetailPage title="关于我们">
      <Card padding="md">
        <p className="text-body text-muted-foreground">
          安盛华集团深耕黄金珠宝与贵金属贸易，经营黄金、白银、铂金及珠宝首饰的购销与进出口，是上海黄金交易所综合会员单位。平台从投资金条、黄金回购，珠宝首饰，以一站式黄金服务，满足多元需求。
        </p>
      </Card>

      <PlatformQualificationsCard />

      <Card padding="md" className="space-y-2">
        <h2 className="text-body-strong text-foreground">联系我们</h2>
        <dl className="space-y-2 text-caption text-muted-foreground">
          <div className="flex justify-between gap-3">
            <dt className="shrink-0 text-subtle-foreground">客服热线</dt>
            <dd className="tabular text-foreground">400-888-8888</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="shrink-0 text-subtle-foreground">服务时间</dt>
            <dd className="text-foreground">周一至周日 9:00 - 21:00</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="shrink-0 text-subtle-foreground">公司地址</dt>
            <dd className="text-right text-foreground">上海市黄浦区外滩金融中心</dd>
          </div>
        </dl>
      </Card>
    </DetailPage>
  )
}
