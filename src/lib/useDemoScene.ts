import { useSearchParams } from 'react-router-dom'
import { usePrototypeMode } from '@/lib/prototypeMode'
import { PAGE_SCENARIOS, type ScenarioRouteId } from '@/routes/scenarios'

/**
 * 演示直达参数：?demo=<scene> 时页面用固定样例渲染，不写入本地存储。
 * 只接受 `src/routes/scenarios.ts` 中为该路由登记过的 key，避免拼写错误静默失效。
 */
export function useDemoScene(routeId: ScenarioRouteId) {
  const [searchParams] = useSearchParams()
  const { isReview } = usePrototypeMode()
  const scene = isReview ? searchParams.get('demo') : null
  if (!scene) return null
  return PAGE_SCENARIOS[routeId].some((item) => item.key === scene) ? scene : null
}
