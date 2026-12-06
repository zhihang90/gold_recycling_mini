/**
 * 页面场景注册表：集中登记「?demo= 直达样例」的合法取值。
 *
 * 页面通过 `useDemoScene('route.id')` 读取，只有登记过的 key 才会生效，
 * 避免各页散落 `demo === 'xxx'` 字符串、拼错后静默失效。
 * 新增样例状态时只改这里和页面展示分支，不再改 hook。
 */
export interface PageScenario {
  key: string
  label: string
}

export const PAGE_SCENARIOS = {
  cart: [{ key: 'cart', label: '购物车样例' }],
  checkout: [{ key: 'checkout', label: '购物车结算样例' }],
  'checkout.success': [{ key: 'success', label: '支付成功样例' }],
  'buy.enterprise.success': [{ key: 'success', label: '企业支付成功样例' }],
  'me.auth.esign': [{ key: 'ready', label: '电子签待验证样例' }],
  'me.recharge.detail': [
    { key: 'detecting', label: '到账检测中' },
    { key: 'delayed', label: '延迟未到账' },
    { key: 'success', label: '交易成功' },
    { key: 'failed', label: '交易失败' },
  ],
  'me.withdraw.detail': [
    { key: 'processing', label: '银行处理中' },
    { key: 'success', label: '到账成功' },
    { key: 'failed', label: '提现失败' },
  ],
  'me.withdraw': [{ key: 'empty', label: '未绑卡空态' }],
  market: [
    { key: 'offline', label: '行情离线' },
    { key: 'delay', label: '行情延迟' },
    { key: 'closed', label: '休市' },
  ],
  'support.chat': [{ key: 'chat', label: '客服会话样例' }],
} as const satisfies Record<string, readonly PageScenario[]>

export type ScenarioRouteId = keyof typeof PAGE_SCENARIOS

/** 该路由登记过的场景 key，用于页面分支与测试断言 */
export function scenarioKeys(routeId: ScenarioRouteId): readonly string[] {
  return PAGE_SCENARIOS[routeId].map((item) => item.key)
}
