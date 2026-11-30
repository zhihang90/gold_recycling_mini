import { round2 } from '@/lib/money'
import { currentAccountScope } from './accountScope'

/** 本地演示态存储键：与需求文档 6.4 保持一致 */
const MARKET_STORAGE = {
  watchlist: 'gold_market_watchlist',
  alerts: 'gold_market_alerts',
  riskAck: 'gold_market_risk_ack',
  alertSettings: 'gold_market_alert_settings',
  subscription: 'gold_price_subscription',
} as const

// ============ 行情标的 ============

export interface Quote {
  code: string
  name: string
  unit: string
  precision: number
  /** 初始价：页面上的实时价在运行时围绕它小幅波动 */
  basePrice: number
  open: number
  prevClose: number
}

/** 首版标的清单：默认展示平台金条买入价 */
const MARKET_QUOTES: Quote[] = [
  {
    code: 'platform-buy',
    name: '平台金条买入价',
    unit: '元/克',
    precision: 2,
    basePrice: 668.2,
    open: 665.1,
    prevClose: 664.4,
  },
  {
    code: 'platform-recycle',
    name: '平台金条回购价',
    unit: '元/克',
    precision: 2,
    basePrice: 655.8,
    open: 652.6,
    prevClose: 652.1,
  },
  {
    code: 'silver',
    name: '白银',
    unit: '元/克',
    precision: 3,
    basePrice: 9.524,
    open: 9.451,
    prevClose: 9.451,
  },
  {
    code: 'platinum',
    name: '铂金',
    unit: '元/克',
    precision: 2,
    basePrice: 280.7,
    open: 278.9,
    prevClose: 278.9,
  },
  {
    code: 'kgold',
    name: 'K金',
    unit: '元/克',
    precision: 2,
    basePrice: 512.4,
    open: 508.1,
    prevClose: 508.1,
  },
  {
    code: 'au9999',
    name: 'Au99.99',
    unit: '元/克',
    precision: 2,
    basePrice: 667.9,
    open: 664.9,
    prevClose: 664.1,
  },
  {
    code: 'au100g',
    name: 'Au100g',
    unit: '元/克',
    precision: 2,
    basePrice: 668.3,
    open: 665.4,
    prevClose: 664.7,
  },
  {
    code: 'xau',
    name: '伦敦金 XAU/USD',
    unit: '美元/盎司',
    precision: 2,
    basePrice: 4035.2,
    open: 4012.6,
    prevClose: 4010.5,
  },
  {
    code: 'dxy',
    name: '美元指数',
    unit: '点',
    precision: 2,
    basePrice: 99.42,
    open: 99.65,
    prevClose: 99.63,
  },
]

/** 投资金条报价：黄金实物 = 国内实时金价 + 加价，按克重档位收不同工费 */
export const RETAIL_GOLD = {
  brand: '安盛华',
  /** 实物金价在国内实时金价基础上的加价（元/克） */
  premium: 41,
}

/** 投资金条克重档位与对应工费（元/克），销售价 =（实物金价 + 工费）× 克重 */
export const BAR_PRICE_TIERS = [
  { grams: 1, fee: 41 },
  { grams: 2, fee: 25 },
  { grams: 5, fee: 19 },
  { grams: 10, fee: 13 },
  { grams: 20, fee: 12 },
  { grams: 30, fee: 12 },
  { grams: 50, fee: 11 },
  { grams: 100, fee: 11 },
  { grams: 200, fee: 11 },
  { grams: 500, fee: 10.5 },
  { grams: 1000, fee: 8 },
] as const

/** 企业投资金条：100 克起售，按大额档位收更低工费（元/克） */
export const ENTERPRISE_BAR_PRICE_TIERS = [
  { grams: 100, fee: 4 },
  { grams: 200, fee: 3 },
  { grams: 500, fee: 3 },
  { grams: 1000, fee: 2 },
] as const

/** 金价走势卡展开面板的时间档位 */
export const TREND_RANGES = ['分时', '近1月', '近3月', '近6月', '近1年'] as const
export type TrendRange = (typeof TREND_RANGES)[number]

const TREND_SPAN_DAYS: Record<TrendRange, number> = {
  分时: 0,
  近1月: 30,
  近3月: 90,
  近6月: 180,
  近1年: 365,
}

function trendLabel(index: number, count: number, range: TrendRange) {
  const days = TREND_SPAN_DAYS[range]
  if (days === 0) {
    const total = 9 * 60 + 30 + Math.round((index / Math.max(1, count - 1)) * 390)
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
  }
  const base = new Date(2026, 10, 25)
  const date = new Date(
    base.getTime() - ((count - 1 - index) / Math.max(1, count - 1)) * days * 864e5,
  )
  return `${date.getMonth() + 1}-${String(date.getDate()).padStart(2, '0')}`
}

/** 走势面板折线：末点对齐当前价，周期越长波动越大 */
export function buildTrendSeries(
  code: string,
  range: TrendRange,
  price: number,
  count = 40,
): ChartPoint[] {
  const rng = makeRng(seedOf(`${code}:${range}:trend`))
  const volatility =
    range === '分时'
      ? 0.0026
      : range === '近1月'
        ? 0.009
        : range === '近3月'
          ? 0.016
          : range === '近6月'
            ? 0.022
            : 0.03
  const values: number[] = []
  let value = price * (1 - volatility * 0.8 - rng() * volatility)
  for (let index = 0; index < count; index += 1) {
    value += (rng() - 0.47) * price * volatility
    values.push(value)
  }
  const delta = price - values[count - 1]
  return values.map((item, index) => ({
    label: trendLabel(index, count, range),
    price: round2(item + delta * (index / (count - 1))),
  }))
}

/** 金价走势面板的词条解释 */
export const QUOTE_GLOSSARY: Record<string, string> = {
  au9999: 'Au9999又名万足金，是含金量为99.99%的黄金，国内最主要的金价参考值。',
  xau: '伦敦金（XAU/USD）是以美元/盎司计价的国际现货黄金，反映全球黄金市场的即时价格。',
}

export function quoteByCode(code: string): Quote | undefined {
  return MARKET_QUOTES.find((quote) => quote.code === code)
}

// ============ 运行时价格（3 秒模拟刷新） ============

interface MarketRuntime {
  prices: Record<string, number>
  lastUpdatedAt: number
}

let runtime: MarketRuntime | null = null

function ensureRuntime(): MarketRuntime {
  if (!runtime) {
    runtime = {
      prices: Object.fromEntries(MARKET_QUOTES.map((quote) => [quote.code, quote.basePrice])),
      lastUpdatedAt: Date.now(),
    }
  }
  return runtime
}

export function getLivePrice(code: string): number {
  return ensureRuntime().prices[code] ?? 0
}

export function getMarketLastUpdatedAt(): number {
  return ensureRuntime().lastUpdatedAt
}

/** 行情变化：现价 − 昨收，涨跌幅按昨收计算并保留 2 位 */
export function quoteChange(quote: Quote) {
  const price = getLivePrice(quote.code)
  const change = round2(price - quote.prevClose)
  const changePct = quote.prevClose ? round2((change / quote.prevClose) * 100) : 0
  return { price, change, changePct }
}

/** 模拟一次报价刷新：小幅随机波动，并检查到价提醒是否命中 */
export function simulateMarketTick() {
  const state = ensureRuntime()
  for (const quote of MARKET_QUOTES) {
    const current = state.prices[quote.code] ?? quote.basePrice
    const drift = (Math.random() - 0.47) * quote.basePrice * 0.0016
    const min = quote.basePrice * 0.96
    const max = quote.basePrice * 1.04
    state.prices[quote.code] = round2(Math.min(max, Math.max(min, current + drift)))
  }
  state.lastUpdatedAt = Date.now()
  evaluateAlerts(state.prices)
}

// ============ 本地存储 ============

/** 行情偏好按账号隔离：同一浏览器下 A/B/C 各自独立 */
function marketKey(key: string): string {
  return `${key}::${currentAccountScope()}`
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(marketKey(key))
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(marketKey(key), JSON.stringify(value))
  } catch {
    // 隐私模式下本地存储不可用时降级为内存态
  }
}

// ---- 自选 ----

export const WATCH_LIMIT = 8

export function readWatchlist(): string[] {
  const list = readJson<string[]>(MARKET_STORAGE.watchlist, [])
  if (!Array.isArray(list)) return []
  return list.filter((code) => quoteByCode(code) !== undefined).slice(0, WATCH_LIMIT)
}

export function removeWatch(code: string) {
  writeJson(
    MARKET_STORAGE.watchlist,
    readWatchlist().filter((item) => item !== code),
  )
}

export function clearWatchlist() {
  writeJson(MARKET_STORAGE.watchlist, [])
}

// ---- 金价订阅提醒 ----

interface PriceSubscription {
  enabled: boolean
  /** 目标金价（元/克） */
  targetPrice: number
  /** 订阅标的，固定 Au99.99 */
  productCode: string
  updatedAt: number
}

export const SUBSCRIBE_FLUCTUATION_HELP =
  '金价在短时间内出现明显涨跌时提醒你，每个交易日最多 3 次。'
export const SUBSCRIBE_NOTE = '开启提醒后，将通过服务通知发送消息'

/** 目标价快捷档：当前价向下取整到 50，给出偏低 / 接近 / 偏高 三档 */
export function targetPricePresets(price: number): number[] {
  const base = Math.max(50, Math.floor(price / 50) * 50)
  return [base - 50, base, base + 50]
}

export function defaultTargetPrice(price: number) {
  return targetPricePresets(price)[1]
}

export function readPriceSubscription(): PriceSubscription | null {
  const data = readJson<Partial<PriceSubscription> | null>(MARKET_STORAGE.subscription, null)
  if (!data || data.enabled !== true || typeof data.targetPrice !== 'number') return null
  return {
    enabled: true,
    targetPrice: data.targetPrice,
    productCode: data.productCode ?? 'au9999',
    updatedAt: data.updatedAt ?? Date.now(),
  }
}

export function writePriceSubscription(input: {
  targetPrice: number
  productCode: string
}): PriceSubscription {
  const record: PriceSubscription = {
    enabled: true,
    targetPrice: input.targetPrice,
    productCode: input.productCode,
    updatedAt: Date.now(),
  }
  writeJson(MARKET_STORAGE.subscription, record)
  return record
}

export function clearPriceSubscription() {
  try {
    window.localStorage.removeItem(marketKey(MARKET_STORAGE.subscription))
  } catch {
    // 同存储降级
  }
}

// ---- 到价提醒 ----

type AlertDirection = 'above' | 'below'
type AlertStatus = 'pending' | 'triggered'

interface PriceAlert {
  id: string
  code: string
  direction: AlertDirection
  target: number
  createdAt: number
  status: AlertStatus
  triggeredAt?: number
}

/** 已触发提醒保留 7 天展示 */
const ALERT_TTL = 7 * 24 * 60 * 60 * 1000

function readAlerts(): PriceAlert[] {
  const list = readJson<PriceAlert[]>(MARKET_STORAGE.alerts, [])
  if (!Array.isArray(list)) return []
  const now = Date.now()
  return list.filter((alert) => {
    if (!alert || typeof alert.code !== 'string') return false
    if (alert.status === 'pending') return true
    return Boolean(alert.triggeredAt && now - alert.triggeredAt < ALERT_TTL)
  })
}

function writeAlerts(list: PriceAlert[]) {
  writeJson(MARKET_STORAGE.alerts, list)
}

/** 命中目标价后把提醒置为已触发；只在本地记录，不调用系统推送 */
function evaluateAlerts(prices: Record<string, number>) {
  const list = readAlerts()
  const now = Date.now()
  let changed = false
  const next = list.map((alert) => {
    if (alert.status !== 'pending') return alert
    const price = prices[alert.code]
    if (price == null) return alert
    const hit = alert.direction === 'above' ? price >= alert.target : price <= alert.target
    if (!hit) return alert
    changed = true
    return { ...alert, status: 'triggered' as const, triggeredAt: now }
  })
  if (changed) writeAlerts(next)
}

// ---- 风险提示已读 ----

export function readRiskAck(): boolean {
  try {
    return window.localStorage.getItem(marketKey(MARKET_STORAGE.riskAck)) === '1'
  } catch {
    return false
  }
}

export function writeRiskAck() {
  try {
    window.localStorage.setItem(marketKey(MARKET_STORAGE.riskAck), '1')
  } catch {
    // 同存储降级
  }
}

// ============ 图表数据 ============

export interface ChartPoint {
  label: string
  price: number
}

function seedOf(text: string) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function makeRng(seed: number) {
  let state = seed || 1
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

// ============ 快捷交易 ============

export const DEFAULT_TRADE_GRAMS = 10

// ============ 资讯 ============

interface NewsArticle {
  id: string
  title: string
  publishedAt: string
  source: string
  paragraphs: string[]
}

const MARKET_NEWS: NewsArticle[] = [
  {
    id: 'n-20261122183451130800',
    title: '深交所组合式推出新一批降费措施 助力激发市场主体活力',
    publishedAt: '2026-11-22 18:34',
    source: '金十数据',
    paragraphs: [
      '金十数据11月22日讯，11月22日，深交所发布《关于进一步减免相关费用的通知》，推出新一批降费措施，包括免收交易单元使用费、网络投票服务费、减免交易通信服务费、下调数据中心收费标准等，并将今年初已发布的免收上市费、债券经手费等措施有效期再延长两年。',
      '本次新推出的降费措施预计向市场让利13.9亿元，预计本年度深市整体降费金额超过22亿元。',
    ],
  },
  {
    id: 'n-20261122184042992800',
    title: '上交所组合式推出新一批降费措施 助力激发市场主体活力',
    publishedAt: '2026-11-22 18:40',
    source: '金十数据',
    paragraphs: [
      '金十数据11月22日讯，11月22日，上交所发布《关于进一步减免相关费用的通知》，推出新一批降费措施，包括免收交易单元使用费，减免数据中心相关服务费用等，并将今年初已发布的免收上市费、债券经手费等措施有效期再延长两年。',
      '本次新推出的降费措施预计向市场让利13.68亿元，预计本年度沪市整体降费金额超过24亿元。',
    ],
  },
  {
    id: 'n-20261123015954763800',
    title: '特朗普：如果无法达成协议，倾向于新年后打击伊朗',
    publishedAt: '2026-11-23 01:59',
    source: '金十数据',
    paragraphs: [
      '金十数据11月23日讯，据福克斯新闻，美国总统特朗普称，如果无法达成协议，他倾向于在新年之后恢复对伊朗的战争。他说：“美国与伊朗仍在进行间接谈判，但尚未取得实质性成果。”',
      '特朗普形容伊朗人是“专业的踢踏舞者”，并补充道：“他们一直在说个不停。他们除了空谈什么也没做，说的全都是废话。”他还表示，任何试图突破封锁的伊朗船只，都将落得与伊朗其他海军力量一样的下场——沉入海底。',
    ],
  },
]

/** 资讯流按发布时间倒序 */
export function sortedNews(): NewsArticle[] {
  return [...MARKET_NEWS].sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
}

export function getNewsById(id: string): NewsArticle | undefined {
  return MARKET_NEWS.find((news) => news.id === id)
}

// ============ 合规文案 ============

export const RISK_TEXT =
  '黄金价格受国际形势影响波动较大，投资有风险，盈亏由用户自行承担。行情与资讯数据仅供信息参考，不构成投资建议。'
export const NEWS_DISCLAIMER = '资讯仅作信息参考，不构成投资建议，不承诺收益'
