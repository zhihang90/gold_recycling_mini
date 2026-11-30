import { MarketScreen } from './Market'

/** 企业行情：独立路由承载企业专属内容，与个人行情分开维护 */
export function MarketEnterprisePage() {
  return <MarketScreen stateId="market.enterprise" enterprisePage />
}
