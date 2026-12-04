import { useEffect, useState } from 'react'
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, Coins, RotateCcw } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ConfirmDialog } from './ConfirmDialog'
import { PROTOTYPE_MENU } from '@/routes/prototypeMenu'
import { ROUTE_AUDIENCE_LABEL } from '@/routes/manifest'
import { useIdentity, type DemoIdentity } from '@/lib/features'
import { seedAccountIfEmpty } from '@/mocks/accountSeed'
import {
  clearMember,
  DEMO_ENTERPRISE_PHONE,
  DEMO_INDIVIDUAL_PHONE,
  isDemoAccount,
  readMember,
  saveMember,
} from '@/mocks/member'
import { readSession } from '@/mocks/storage'
import { STORAGE_KEYS } from '@/mocks/keys'
import { paths, routePath } from '@/routes/paths'
import { cn } from '@/lib/utils'

/** 当前路径所属的一级分组：切账号或直达页面后自动展开，避免落在收起的分组里 */
function groupOfPath(path: string) {
  return (
    PROTOTYPE_MENU.find((group) =>
      group.sections.some((section) => section.items.some((item) => item.path === path)),
    )?.title ?? null
  )
}

/** 原型自身写入 localStorage 的键前缀：功能开关/账号/种子，以及支付密码与行情偏好 */
const RESET_STORAGE_PREFIXES = ['gold-recycling.', 'gold_recycling.', 'gold_market_', 'gold_price_']

/**
 * 桌面演示左栏（D26）：仅 PC 演示可见，不进入正式页面内容。
 * ≥ 900px 才出现，窄窗口自动隐藏，避免和内容抢空间。
 *
 * 双层收起：group（一级卡片）默认只展开当前页所在分组，手风琴式切换；
 * 切换账号或跳转页面后自动展开目标页所在分组。
 * 底部「全部展开 / 全部收起」可临时放开所有分组。
 * section（二级分组）可单独收起，默认展开。collapsed key 用 `${group}::${section}`，
 * 用 :: 分隔防止不同 group 下同名 section 互相影响。
 */
export function PrototypeNav() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const identity = useIdentity()
  /** 当前登录账号：A/B 为内置演示账号，其余为「当前账号」C */
  const member = readMember()
  const role: DemoIdentity | 'current' =
    member && isDemoAccount(member.phone)
      ? member.phone === DEMO_ENTERPRISE_PHONE
        ? 'enterprise'
        : 'individual'
      : 'current'
  const maskedPhone = member ? `${member.phone.slice(0, 3)}****${member.phone.slice(7)}` : '未登录'
  /** 弹层状态条目靠查询串区分，这里按「路径 + 查询串」精确匹配当前项 */
  const current = `${pathname}${search}`
  /** 手风琴：默认展开当前页所在分组；expandedAll 用于「全部展开」临时放开 */
  const [openGroup, setOpenGroup] = useState<string | null>(() => groupOfPath(current))
  const [expandedAll, setExpandedAll] = useState(false)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({})
  const [resetOpen, setResetOpen] = useState(false)

  // 路由变化（含切换账号后落地默认页）时，同步展开当前页所在分组
  useEffect(() => {
    const group = groupOfPath(current)
    if (group) setOpenGroup(group)
  }, [current])
  const menu = PROTOTYPE_MENU
  /** 业务页面数：排除「公共组件库」组，其余 section.items 累加 */
  const pageCount = menu
    .filter((g) => g.title !== '公共组件库')
    .reduce((sum, g) => sum + g.sections.reduce((s, sec) => s + sec.items.length, 0), 0)

  /**
   * 切到具体演示角色时，隐藏另一角色的菜单以减少空间占用与干扰；
   * 「当前账号」不过滤，保留置灰（locked）的全量预览方式。
   */
  const hideAudience: DemoIdentity | null =
    role === 'individual' ? 'enterprise' : role === 'enterprise' ? 'individual' : null
  /** 过滤掉另一角色的条目，并连带隐藏被掏空的 section 与 group */
  const visibleMenu = menu
    .map((group) => ({
      ...group,
      sections: group.sections
        .map((section) => ({
          ...section,
          items: hideAudience
            ? section.items.filter((item) => item.audience !== hideAudience)
            : section.items,
        }))
        .filter((section) => section.items.length > 0),
    }))
    .filter((group) => group.sections.length > 0)

  /**
   * 切换演示账号：个人 = A，企业 = B。身份就是账号类型，切换即换账号并加载该账号的数据分区。
   * 首次切到某账号时播种该账号样例数据；已存在的账号保留各自改动。
   */
  const switchIdentity = (next: DemoIdentity) => {
    if (readMember()?.customerType === next) return
    saveMember(next === 'enterprise' ? DEMO_ENTERPRISE_PHONE : DEMO_INDIVIDUAL_PHONE)
    seedAccountIfEmpty(next)
    const homePath = next === 'enterprise' ? routePath('market.enterprise') : paths.home
    window.location.hash = `#${homePath}`
    window.location.reload()
  }

  /** 三个角色：个人张三 / 企业周大福 / 当前账号（恢复上次登录的普通账号；无账号则去登录） */
  const switchRole = (next: DemoIdentity | 'current') => {
    if (next !== 'current') {
      if (role !== next) switchIdentity(next)
      return
    }
    // 已是普通账号，无需切换
    if (member && !isDemoAccount(member.phone)) return
    const lastPhone = readSession<string>(STORAGE_KEYS.LAST_USER_PHONE)
    if (lastPhone && !isDemoAccount(lastPhone)) {
      saveMember(lastPhone)
      seedAccountIfEmpty('new')
      window.location.hash = `#${paths.home}`
      window.location.reload()
      return
    }
    // 没有个人普通账号：退出演示登录态，切到「当前账号」并进入登录页
    clearMember()
    navigate(paths.login)
  }

  /** 还原为首次打开网站的数据模型：清空登录态、支付密码与全部演示数据，评审开关恢复默认 */
  const resetPrototype = () => {
    try {
      sessionStorage.clear()
      const keys = Array.from({ length: window.localStorage.length }, (_, i) =>
        window.localStorage.key(i),
      )
      keys.forEach((key) => {
        if (key && RESET_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
          window.localStorage.removeItem(key)
        }
      })
    } catch {
      // 隐私模式下忽略
    }
    window.location.hash = '#/'
    window.location.reload()
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[340px] flex-col border-r border-border bg-card/95 px-4 py-4 backdrop-blur min-[900px]:flex">
      <div className="mb-4 flex items-start gap-3 px-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary-active">
          <Coins size={16} />
        </div>
        <div className="min-w-0">
          <div className="font-serif text-body-strong text-foreground">
            金亥 · 投资金
          </div>
          <div className="mt-1 text-caption text-subtle-foreground">
            H5 原型 · 页面导航 · 共 {pageCount} 个页面
          </div>
        </div>
      </div>

      {/* 用户身份：三份数据一一对应，未注册用户可恢复上次登录的普通账号 */}
      <div className="mb-2 rounded-lg bg-surface/70 px-3 py-2 ring-1 ring-border-subtle">
        <div className="mb-1.5 flex items-center justify-between text-caption text-subtle-foreground">
          <span>用户身份</span>
          <span className="tabular">{maskedPhone}</span>
        </div>
        <div className="flex gap-1.5">
          {(
            [
              { key: 'individual' as const, label: '个人张三' },
              { key: 'enterprise' as const, label: '企业周大福' },
              { key: 'current' as const, label: '未注册用户' },
            ]
          ).map((item) => {
            const active = role === item.key
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => switchRole(item.key)}
                className={cn(
                  'flex-1 rounded-md px-2 py-1 text-caption transition',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground ring-1 ring-border hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="hide-scrollbar min-h-0 flex-1 overflow-y-auto pr-1">
        {visibleMenu.map((group) => {
          const groupKey = group.title
          const groupClosed = !expandedAll && openGroup !== groupKey
          const groupActive = group.sections.some((section) =>
            section.items.some((item) => item.path === current),
          )

          return (
            <div
              key={group.title}
              className="mb-3 rounded-lg bg-surface/70 ring-1 ring-border-subtle"
            >
              <button
                type="button"
                aria-expanded={!groupClosed}
                onClick={() => {
                  if (expandedAll) {
                    setExpandedAll(false)
                    setOpenGroup(groupKey)
                    return
                  }
                  setOpenGroup((prev) => (prev === groupKey ? null : groupKey))
                }}
                className="flex w-full items-center justify-between px-3 py-2"
              >
                <span className="flex items-center gap-2 text-caption-strong text-foreground">
                  {group.title}
                  {groupActive ? <span className="h-1.5 w-1.5 rounded-full bg-primary" /> : null}
                </span>
                <ChevronDown
                  size={16}
                  className={cn(
                    'text-subtle-foreground transition-transform',
                    groupClosed && '-rotate-90',
                  )}
                />
              </button>

              {!groupClosed ? (
                <div className="pb-1">
                  {group.sections.map((section) => {
                    const secKey = `${group.title}::${section.title ?? '__default'}`
                    const secClosed = collapsedSections[secKey] ?? false
                    const secActive = section.items.some((item) => item.path === current)

                    return (
                      <div key={section.title ?? 'default'} className="mt-1 first:mt-0">
                        {section.title ? (
                          <button
                            type="button"
                            aria-expanded={!secClosed}
                            onClick={() =>
                              setCollapsedSections((prev) => ({ ...prev, [secKey]: !secClosed }))
                            }
                            className="flex w-full items-center justify-between px-3 pb-1.5 pt-1 text-left text-caption text-subtle-foreground hover:text-foreground"
                          >
                            <span className="flex items-center gap-1.5">
                              {section.title}
                              {secActive ? (
                                <span className="h-1 w-1 rounded-full bg-primary" />
                              ) : null}
                            </span>
                            <ChevronDown
                              size={12}
                              className={cn(
                                'transition-transform',
                                secClosed && '-rotate-90',
                              )}
                            />
                          </button>
                        ) : null}
                        {!secClosed ? (
                          <div className="grid grid-cols-4 gap-1.5 px-2 pb-2">
                            {section.items.map((item) => {
                              const active = item.path === current
                              /** 当前身份为个人时锁定企业菜单，反之亦然；公共菜单始终可用 */
                              const audienceLocked =
                                item.audience !== 'common' && item.audience !== identity
                              /** 未注册用户身份下锁定流程步骤页，避免从菜单跳过前置流程 */
                              const flowLocked = role === 'current' && item.flowStep === true
                              const locked = audienceLocked || flowLocked
                              const lockTitle = flowLocked
                                ? `${item.label}（流程页，请切换个人张三 / 企业周大福后体验）`
                                : `${item.label}（仅${ROUTE_AUDIENCE_LABEL[item.audience]}用户可用）`
                              return (
                                <button
                                  key={item.path}
                                  type="button"
                                  disabled={locked}
                                  title={
                                    locked
                                      ? lockTitle
                                      : item.audience === 'common'
                                        ? item.label
                                        : `${item.label}（${ROUTE_AUDIENCE_LABEL[item.audience]}）`
                                  }
                                  aria-disabled={locked}
                                  aria-current={active ? 'page' : undefined}
                                  onClick={() => navigate(item.path)}
                                  className={cn(
                                    'flex min-h-10 w-full items-center justify-center rounded-md px-1 py-1.5 text-center text-caption leading-tight transition',
                                    locked
                                      ? 'cursor-not-allowed bg-surface-2 text-subtle-foreground opacity-50 ring-1 ring-border-subtle'
                                      : active
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-card text-muted-foreground ring-1 ring-border hover:text-foreground',
                                  )}
                                >
                                  <span className="flex flex-col items-center gap-0.5">
                                    <span>{item.label}</span>
                                    {item.audience !== 'common' ? (
                                      <span
                                        className={cn(
                                          'rounded-sm px-1 text-micro leading-4',
                                          locked
                                            ? 'bg-surface-2 text-subtle-foreground'
                                            : active
                                              ? 'bg-primary-foreground/20 text-primary-foreground'
                                              : item.audience === 'enterprise'
                                                ? 'bg-primary-soft text-primary'
                                                : 'bg-surface-2 text-subtle-foreground',
                                        )}
                                      >
                                        {ROUTE_AUDIENCE_LABEL[item.audience]}
                                      </span>
                                    ) : null}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      <div className="mt-3 space-y-2 border-t border-border-subtle px-1 pt-3">
        <button
          type="button"
          onClick={() => {
            if (expandedAll) {
              setExpandedAll(false)
              setOpenGroup(null)
            } else {
              setExpandedAll(true)
              setCollapsedSections({})
            }
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-md bg-card px-3 py-2 text-caption text-muted-foreground ring-1 ring-border transition hover:text-foreground"
        >
          {expandedAll ? (
            <ChevronsDownUp size={13} aria-hidden="true" />
          ) : (
            <ChevronsUpDown size={13} aria-hidden="true" />
          )}
          {expandedAll ? '全部收起' : '全部展开'}
        </button>
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-md bg-card px-3 py-2 text-caption text-muted-foreground ring-1 ring-border transition hover:text-foreground"
        >
          <RotateCcw size={13} aria-hidden="true" />
          重新初始化
        </button>
        <p className="text-caption text-subtle-foreground">
          点击分组展开，条目直达对应页面
          <br />
          窗口宽度 ≥ 900px 时显示此栏
        </p>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="重新初始化原型？"
        description="将清空登录状态、认证进度、订单与核销记录，并恢复默认评审开关。"
        confirmText="重新初始化"
        tone="danger"
        onConfirm={resetPrototype}
        onClose={() => setResetOpen(false)}
      />
    </aside>
  )
}
