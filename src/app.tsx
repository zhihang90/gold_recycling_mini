import { Layout, PrototypeModeSwitch, PrototypeNav, EmptyState, PageHeader, PageShell } from '@/components'
import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'

import { APP_ROUTES, isTabPath, matchRoute } from '@/routes/routes.config'
import { paths, routePath } from '@/routes/paths'
import { clearPrototypeReviewSearch, usePrototypeMode } from '@/lib/prototypeMode'

function NotFoundPage() {
  return (
    <PageShell>
      <PageHeader title="页面不存在" showBack={false} />
      <EmptyState title="页面不存在" description="请检查访问地址是否正确" />
    </PageShell>
  )
}

export default function App() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { isReview, isExperience } = usePrototypeMode()

  useEffect(() => {
    const route = matchRoute(pathname)
    document.title = route ? (route.pageTitle ?? route.label) : '页面不存在'
  }, [pathname])

  useEffect(() => {
    if (!isExperience) return
    const cleaned = clearPrototypeReviewSearch(search)
    if (cleaned === search.replace(/^\?/, '')) return
    navigate({ pathname, search: cleaned ? `?${cleaned}` : '' }, { replace: true })
  }, [isExperience, navigate, pathname, search])

  // 只有一级页（首页 / 买金 / 订单 / 我的）展示底部 Tab；
  // 企业买金、企业我的、企业行情由对应 Tab 分流进入，也要保留底部 Tab 以维持高亮与返回路径
  const showTab =
    isTabPath(pathname) ||
    pathname === routePath('buy.enterprise') ||
    pathname === routePath('me.enterpriseHome') ||
    pathname === routePath('market.enterprise')
  return (
    <>
      {isReview ? <PrototypeNav /> : null}
      <PrototypeModeSwitch />
      <Layout showTab={showTab}>
        <Routes>
          {/* 默认入口进首页，未登录也能浏览行情与买金 */}
          <Route path="/" element={<Navigate to={paths.home} replace />} />
          {APP_ROUTES.map((route) => {
            const Component = route.component
            // 查询串变化（弹层状态 / demo 参数）视为一次新视图，重新挂载页面，
            // 否则同路径下切换 ?sheet=&state= 不会更新页面内部的弹层状态
            return <Route key={route.path} path={route.path} element={<Component key={search} />} />
          })}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </>
  )
}
