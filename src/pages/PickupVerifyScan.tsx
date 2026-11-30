import { DetailPage, IconButton } from '@/components'
import { Image as ImageIcon, X } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { readEnterpriseOrders } from '@/mocks/enterpriseOrders'
import { routePath } from '@/routes/paths'

/** 取景识别延时：原型用短延时模拟摄像头识别动态二维码 */
const DETECT_DELAY_MS = 1800

/** 扫到第一笔待提货订单后带上订单号回工作台；没有可核销订单时回传 none */
function scanTargetPath() {
  const pending = readEnterpriseOrders().find((order) => order.status === 'pending-pickup')
  return `${routePath('me.pickupVerify')}?scan=${pending ? pending.id : 'none'}`
}

/**
 * 全屏扫码取景页：调起摄像头取景框，识别成功后自动返回提货核销工作台，
 * 由工作台弹层展示扫码结果并完成核销。
 */
export function PickupVerifyScanPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      navigate(scanTargetPath(), { replace: true })
    }, DETECT_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [navigate])

  return (
    <DetailPage
      header={false}
      padded={false}
      className="bg-ink-900"
      contentClassName="relative flex min-h-full flex-col overflow-hidden p-0"
    >
      {/* 摄像头取景背景 */}
      <div className="absolute inset-0 bg-gradient-to-b from-ink-700 via-ink-900 to-ink-900" />
      <div className="absolute -left-16 top-1/4 h-56 w-72 rounded-full bg-ink-700/50 blur-3xl" />
      <div className="absolute -right-16 bottom-1/4 h-64 w-64 rounded-full bg-ink-700/60 blur-3xl" />

      <IconButton
        icon={X}
        label="关闭"
        className="absolute left-4 top-4 bg-gold-50/15 text-gold-50"
        onClick={() => navigate(routePath('me.pickupVerify'), { replace: true })}
      />

      {/* 绿色扫描线 */}
      <div className="absolute inset-x-12 top-1/2 -translate-y-1/2">
        <div className="h-0.5 animate-pulse bg-gradient-to-r from-transparent via-success to-transparent" />
        <div className="mt-0.5 h-1 bg-gradient-to-r from-transparent via-success/40 to-transparent blur-sm" />
      </div>

      <div className="absolute inset-x-8 top-[58%] space-y-2 text-center">
        <p className="text-body text-gold-50">将客户订单中的提货二维码放入框内</p>
        <p className="text-caption text-gold-50/60">二维码每 5 秒自动刷新，识别后请核对订单信息</p>
      </div>

      <IconButton
        icon={ImageIcon}
        label="从相册选择二维码"
        className="absolute bottom-10 right-5 bg-gold-50/15 text-gold-50"
        onClick={() => navigate(scanTargetPath(), { replace: true })}
      />
    </DetailPage>
  )
}
