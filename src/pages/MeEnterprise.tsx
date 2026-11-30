import { MeScreen } from './Me'

/** 企业「我的」：独立路由承载企业专属内容，与个人我的分开维护 */
export function MeEnterprisePage() {
  return <MeScreen stateId="me.enterpriseHome" enterprise />
}
