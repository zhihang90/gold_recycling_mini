import { HomeScreen } from './Home'

/** 企业首页：与个人首页同源，但不展示「我的实物黄金」资产卡 */
export function HomeEnterprisePage() {
  return <HomeScreen variant="enterprise" />
}
