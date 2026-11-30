import { useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { TAB_PATHS, TAB_ROUTES } from '@/routes/routes.config'
import { routePath } from '@/routes/paths'
import { cartCount, subscribeCart } from '@/mocks/cart'
import { useIdentity } from '@/lib/features'
import { cn } from '@/lib/utils'

/**
 * 底部 Tab 栏：首页 / 行情 / 买金 / 购物车 / 我的五个主入口。
 * 标签、图标、顺序全部来自 routes.config 的 tab 元数据，这里不再维护第二份列表。
 * 企业身份下「行情」「买金」「我的」指向独立的企业页，且不展示购物车入口；
 * 个人身份仍进个人首页与个人买金页，购物车用角标提示件数。
 * 高度 52 + 安全区：微信 iOS 有 Home 指示条，用 max() 保证不支持 env() 的内核仍有 6px。
 */
export function BottomTabNav() {
  const { pathname } = useLocation()
  const count = useSyncExternalStore(subscribeCart, cartCount, () => 0)
  const identity = useIdentity()
  const enterpriseBuy = routePath('buy.enterprise')
  const enterpriseMe = routePath('me.enterpriseHome')
  const enterpriseMarket = routePath('market.enterprise')

  // 企业身份按企业买金下单，没有购物车环节；企业账号也没有首页 Tab
  const tabs =
    identity === 'enterprise'
      ? TAB_ROUTES.filter((route) => route.id !== 'cart' && route.id !== 'home')
      : TAB_ROUTES

  // 企业买金 / 企业我的 / 企业行情不是 Tab 路由，但进入后底部栏仍要保留并高亮对应 Tab
  if (
    !TAB_PATHS.includes(pathname) &&
    pathname !== enterpriseBuy &&
    pathname !== enterpriseMe &&
    pathname !== enterpriseMarket
  ) {
    return null
  }

  /** 企业身份下行情、买金与我的 Tab 分流到独立页面 */
  const enterpriseTargets: Record<string, string> =
    identity === 'enterprise'
      ? {
          market: enterpriseMarket,
          buy: enterpriseBuy,
          me: enterpriseMe,
        }
      : {}

  return (
    <nav className="z-30 flex shrink-0 items-stretch border-t border-border-subtle bg-card px-1 pb-[max(6px,env(safe-area-inset-bottom))] backdrop-blur">
      {tabs.map((route) => {
        const target = enterpriseTargets[route.id]
        const to = target ?? route.path
        const active = pathname === route.path || (target !== undefined && pathname === target)
        const Icon = route.tab.icon

        return (
          <Link
            key={route.path}
            to={to}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 text-caption transition',
              active ? 'text-primary' : 'text-subtle-foreground',
            )}
          >
            <span className="relative">
              <Icon
                size={20}
                strokeWidth={active ? 2.4 : 1.9}
                className={cn('transition-transform', active && 'scale-105')}
              />
              {route.id === 'cart' && count > 0 ? (
                <span className="absolute -top-1.5 -right-2 min-w-4 rounded-full bg-primary px-1 text-center text-micro leading-4 text-primary-foreground">
                  {count > 99 ? '99+' : count}
                </span>
              ) : null}
            </span>
            <span className={cn('whitespace-nowrap', active && 'font-medium')}>
              {route.tab.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
