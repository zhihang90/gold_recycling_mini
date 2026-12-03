import {
  Badge,
  BottomSheet,
  Button,
  Card,
  DetailPage,
  EmptyState,
  FormField,
  KeyValueRow,
  SegmentedTabs,
  Toast,
} from '@/components'
import { ScanLine, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  ENTERPRISE_STATUS_LABEL,
  PICKUP_VERIFIER,
  findEnterpriseOrder,
  readEnterpriseOrders,
  readPickupRecords,
  verifyEnterprisePickup,
  type EnterpriseOrder,
  type EnterprisePickupRecord,
} from '@/mocks/enterpriseOrders'
import { enterpriseOrderDetailPath, routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

type RecordFilter = 'today' | 'yesterday' | 'week' | 'month'

const RECORD_FILTERS: { value: RecordFilter; label: string }[] = [
  { value: 'today', label: '今天' },
  { value: 'yesterday', label: '昨天' },
  { value: 'week', label: '近7天' },
  { value: 'month', label: '近一个月' },
]

function dateKeyDaysAgo(daysAgo: number) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 核销记录时间筛选：今天 / 昨天 / 近7天 / 近一个月 */
function matchRecordFilter(verifiedAt: string, filter: RecordFilter) {
  const key = verifiedAt.slice(0, 10)
  if (filter === 'today') return key === dateKeyDaysAgo(0)
  if (filter === 'yesterday') return key === dateKeyDaysAgo(1)
  if (filter === 'week') return key >= dateKeyDaysAgo(6)
  return key >= dateKeyDaysAgo(29)
}

/**
 * 提货核销工作台：门店人员入口。
 * 核销只能通过扫一扫完成；订单查询只读，核销记录直接展示在本页。
 */
export function PickupVerifyPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.pickupVerify')
  const reviewRecord = (review.values.records ?? 'auto') as RecordFilter | 'auto'
  const reviewQuery = review.values.query ?? 'auto'
  /** 评审查询结果：按状态取一笔演示订单，未查询到则展示空态 */
  const reviewResult: EnterpriseOrder | null | undefined =
    reviewQuery === 'auto'
      ? undefined
      : reviewQuery === 'not-found'
        ? null
        : (readEnterpriseOrders().find((order) =>
            reviewQuery === 'picked' ? order.status === 'picked-up' : order.status !== 'picked-up',
          ) ?? null)
  const [recordFilter, setRecordFilter] = useState<RecordFilter>(
    reviewRecord === 'auto' ? 'today' : reviewRecord,
  )
  const allRecords = [...readPickupRecords()].sort((a, b) =>
    b.verifiedAt.localeCompare(a.verifiedAt),
  )
  const rows = allRecords.filter((record) => matchRecordFilter(record.verifiedAt, recordFilter))
  const [keyword, setKeyword] = useState('')
  /** undefined = 未查询；null = 未找到；EnterpriseOrder = 查询结果 */
  const [result, setResult] = useState<EnterpriseOrder | null | undefined>(reviewResult)
  const [resultOpen, setResultOpen] = useState(reviewQuery !== 'auto')
  const [toast, setToast] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()

  /** 扫码页识别成功后带 ?scan=订单号 返回，本页弹出核销确认 */
  const scanParam = searchParams.get('scan')
  const scanOrder = scanParam && scanParam !== 'none' ? findEnterpriseOrder(scanParam) : undefined

  useEffect(() => {
    if (scanParam !== 'none') return
    setToast('未识别到可核销的提货二维码，请确认客户已打开动态提货码')
    const next = new URLSearchParams(searchParams)
    next.delete('scan')
    setSearchParams(next, { replace: true })
  }, [scanParam, searchParams, setSearchParams])

  const closeScanSheet = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('scan')
    setSearchParams(next, { replace: true })
  }

  const confirmScanVerify = () => {
    if (!scanOrder) return
    const verify = verifyEnterprisePickup(scanOrder.id)
    if (!verify.ok) {
      setToast(
        verify.reason === 'already'
          ? `该订单已于 ${verify.order.pickedUpAt ?? '此前'} 核销`
          : '未查询到该订单',
      )
      closeScanSheet()
      return
    }
    navigate(`${routePath('me.pickupVerify.result')}?orderId=${verify.order.id}`, { replace: true })
  }

  const query = () => {
    const compact = keyword.replace(/\s+/g, '')
    if (!compact) {
      setToast('请输入订单号、提货码或手机号')
      return
    }
    const found = readEnterpriseOrders().find(
      (order) =>
        order.id.toUpperCase() === compact.toUpperCase() ||
        order.pickupCode?.replace(/\s+/g, '') === compact ||
        (/^\d{4,}$/.test(compact) && order.contactPhone.includes(compact)),
    )
    setResult(found ?? null)
    setResultOpen(true)
  }

  return (
    <>
      <DetailPage title="提货核销" contentClassName="space-y-3">
        <Card padding="md" className="space-y-3">
          {/* 扫一扫取景框：浅色底 + 四角描边 + 扫描线，仅作视觉引导 */}
          <div className="relative mx-auto flex h-28 w-full items-center justify-center overflow-hidden rounded-md bg-surface-2">
            <div className="absolute left-3 top-3 h-6 w-6 rounded-tl-sm border-l-2 border-t-2 border-primary" />
            <div className="absolute right-3 top-3 h-6 w-6 rounded-tr-sm border-r-2 border-t-2 border-primary" />
            <div className="absolute bottom-3 left-3 h-6 w-6 rounded-bl-sm border-b-2 border-l-2 border-primary" />
            <div className="absolute bottom-3 right-3 h-6 w-6 rounded-br-sm border-b-2 border-r-2 border-primary" />
            <div className="absolute inset-x-8 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent" />
            <ScanLine
              size={32}
              strokeWidth={1.4}
              className="text-subtle-foreground"
              aria-hidden="true"
            />
          </div>
          <Button block size="lg" onClick={() => navigate(routePath('me.pickupVerify.scan'))}>
            扫码核销
          </Button>
          <p className="text-center text-caption text-muted-foreground">
            扫描客户出示的动态提货二维码
          </p>
        </Card>

        <Card padding="md" className="space-y-3">
          <div className="flex items-center gap-2">
            <FormField
              label="订单信息"
              hideLabel
              className="min-w-0 flex-1"
              placeholder="输入订单号 / 提货码 / 手机号"
              value={keyword}
              onChange={(value) => {
                setKeyword(value)
                setResult(undefined)
                setResultOpen(false)
              }}
            />
            <Button variant="secondary" className="shrink-0" onClick={query}>
              订单查询
            </Button>
          </div>
        </Card>

        <section>
          <div className="mb-1 flex items-center justify-between px-1">
            <p className="text-caption text-subtle-foreground">核销记录</p>
            <span className="text-caption tabular text-subtle-foreground">共 {rows.length} 笔</span>
          </div>
          <SegmentedTabs
            items={RECORD_FILTERS}
            value={recordFilter}
            onChange={(value) => setRecordFilter(value as RecordFilter)}
            size="sm"
            className="mb-2"
          />
          {rows.length === 0 ? (
            <Card padding="md">
              <p className="text-caption text-subtle-foreground">
                该时间段暂无核销记录，扫码核销成功后记录会显示在这里。
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {rows.map((record) => (
                <PickupRecordCard key={record.id} record={record} />
              ))}
            </div>
          )}
        </section>
      </DetailPage>

      <BottomSheet
        open={resultOpen}
        onClose={() => setResultOpen(false)}
        title="查询结果"
        subtitle={result ? '查询结果仅供核对，核销请使用扫一扫' : undefined}
        footer={
          result ? (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setResultOpen(false)}>
                关闭
              </Button>
              <Button onClick={() => navigate(enterpriseOrderDetailPath(result.id))}>
                查看订单详情
              </Button>
            </div>
          ) : (
            <Button block onClick={() => setResultOpen(false)}>
              知道了
            </Button>
          )
        }
      >
        <div className="pb-4">
          {result ? (
            <OrderResultContent order={result} />
          ) : (
            <EmptyState
              icon={SearchX}
              title="未查询到订单"
              description="请确认订单号、提货码或手机号是否输入正确，企业自提订单可联系服务点核实。"
              className="py-4"
            />
          )}
        </div>
      </BottomSheet>

      <BottomSheet
        open={Boolean(scanOrder)}
        onClose={closeScanSheet}
        title="核销确认"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={closeScanSheet}>
              取消
            </Button>
            <Button onClick={confirmScanVerify}>确认核销</Button>
          </div>
        }
      >
        {scanOrder ? (
          <div className="space-y-2 pb-4">
            <div className="rounded-md bg-surface-2 px-3 py-2">
              <p className="text-body-strong text-foreground">待提货</p>
              <p className="mt-0.5 text-caption text-subtle-foreground">
                请核对客户身份证件与金条克重后再确认
              </p>
            </div>
            <KeyValueRow
              label="订单号"
              value={<span className="tabular">{scanOrder.id}</span>}
              emphasis
            />
            <KeyValueRow label="提货单位" value={scanOrder.companyName ?? '—'} />
            <KeyValueRow label="提货人" value={scanOrder.contactName} />
            <KeyValueRow label="商品规格" value={`足金投资金条 ${scanOrder.grams}克 · 共 1 件`} />
            <KeyValueRow label="实付金额" value={`¥${scanOrder.total.toLocaleString()}`} />
            <p className="pt-1 text-micro leading-relaxed text-subtle-foreground">
              确认后订单立即变为已提货，并记录核销人与核销时间，该操作不可撤销。
            </p>
          </div>
        ) : null}
      </BottomSheet>

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}

/** 查询结果内容：只读展示订单状态与核销信息，不提供手动核销 */
function OrderResultContent({ order }: { order: EnterpriseOrder }) {
  const picked = order.status === 'picked-up'

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-3 pb-1">
        <p className="text-body-strong tabular text-foreground">{order.id}</p>
        <Badge tone={picked ? 'muted' : 'success'}>{ENTERPRISE_STATUS_LABEL[order.status]}</Badge>
      </div>

      <KeyValueRow label="提货单位" value={order.companyName ?? '—'} />
      <KeyValueRow label="商品规格" value={`足金投资金条 ${order.grams}克 · 共 1 件`} />
      <KeyValueRow label="实付金额" value={`¥${order.total.toLocaleString()}`} />
      <KeyValueRow label="下单时间" value={order.createdAt} />

      {picked ? (
        <>
          <div className="my-1 h-px bg-border-subtle" />
          <KeyValueRow label="核销人" value={order.pickedUpBy ?? PICKUP_VERIFIER.name} />
          <KeyValueRow label="核销时间" value={order.pickedUpAt ?? '—'} />
          <KeyValueRow label="核销门店" value={PICKUP_VERIFIER.store} />
        </>
      ) : (
        <p className="rounded-md bg-surface-2 px-3 py-2 text-caption leading-relaxed text-muted-foreground">
          该订单尚未核销，请让客户打开订单详情出示动态提货二维码，再使用扫一扫核销。
        </p>
      )}
    </div>
  )
}

/** 核销记录卡片：只读展示，不跳转订单详情 */
function PickupRecordCard({ record }: { record: EnterprisePickupRecord }) {
  return (
    <Card padding="sm" className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-body-strong tabular text-foreground">{record.orderId}</p>
        <span className="shrink-0 text-caption tabular text-subtle-foreground">
          {record.verifiedAt}
        </span>
      </div>
      <p className="text-caption text-muted-foreground">
        {record.companyName || '—'} · {record.grams}克 · 实付 ¥{record.total.toLocaleString()}
      </p>
      <p className="truncate border-t border-border-subtle pt-2 text-caption text-subtle-foreground">
        核销人 {record.verifierName} · {record.verifierStore}
      </p>
    </Card>
  )
}
