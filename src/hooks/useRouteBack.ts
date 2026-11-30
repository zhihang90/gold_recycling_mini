import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { matchManifestRoute, routeBackTarget } from '@/routes/manifest'
import { routePath } from '@/routes/paths'

/**
 * 路由级返回：优先使用 manifest 中登记的默认返回目标，绝不使用 navigate(-1)。
 * 这样直接打开详情页、从桌面菜单进入、或企业 / 个人角色混用时，
 * 都能回到确定的业务父页面，而不是退出站点或跳到另一个角色的页面。
 */
export function useRouteBack() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return useCallback(() => {
    const route = matchManifestRoute(pathname)
    navigate(routePath(route ? routeBackTarget(route) : 'home'))
  }, [navigate, pathname])
}
