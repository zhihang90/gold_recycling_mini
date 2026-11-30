import { useLiveGoldPrice } from '@/hooks/useLiveGoldPrice'
import { quoteByCode, quoteChange } from '@/mocks/market'
import { goldPriceUpdatedAt } from '@/mocks/pricing'

/** 上金所实时金价横幅：标题与涨跌胶囊一行，价格与更新时间一行 */
export function LiveGoldBanner() {
  useLiveGoldPrice()
  const liveAu = quoteChange(quoteByCode('au9999')!)
  const updatedAt = formatClock(new Date(goldPriceUpdatedAt()))

  return (
    <div className="-mx-4 -mt-4 bg-gradient-to-br from-gold-700 via-gold-600 to-gold-800 px-4 py-3.5 text-gold-50">
      <div className="flex items-center justify-between gap-3">
        <p className="text-caption text-gold-50/75">上金所实时金价</p>
        <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-micro tabular text-gold-100">
          {liveAu.change >= 0 ? '+' : '-'}
          {Math.abs(liveAu.change).toFixed(2)}（{liveAu.changePct >= 0 ? '+' : '-'}
          {Math.abs(liveAu.changePct).toFixed(2)}%）
        </span>
      </div>
      <div className="mt-1.5 flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-1">
          <span
            className={
              'text-[34px] leading-none font-semibold tabular tracking-tight' // ui-allow
            }
          >
            {liveAu.price.toFixed(2)}
          </span>
          <span className="text-caption text-gold-50/70">元/克</span>
        </div>
        <p className="shrink-0 whitespace-nowrap text-micro tabular text-gold-50/55">
          更新于 {updatedAt}
        </p>
      </div>
    </div>
  )
}

/** 更新时间：北京时间，精确到秒 */
function formatClock(date: Date) {
  return date.toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false })
}
