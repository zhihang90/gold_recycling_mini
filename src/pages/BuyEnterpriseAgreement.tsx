import { Button, Card, MarkdownDoc, PageHeader, PageShell, Toast } from '@/components'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { COMPANY_AGREEMENT_DOCUMENTS } from '@/content/companyAgreements'
import { useReviewState } from '@/lib/useReviewState'
import { routePath } from '@/routes/paths'

const MIN_GRAMS = 100
const GRAM_STEP = 100

/**
 * 企业购金协议阅读页（独立全屏路由）：
 * 三份协议拼成一条长文，滚动到底视为阅读完成，进度只增不减；
 * 阅读 100% 后才能确认，确认后回到企业确认订单页并回填勾选态。
 * 交互与回收的 /quote/agreement 一致，但不需要黄金来源这类额外必选项。
 */
export function BuyEnterpriseAgreementPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const scrollRef = useRef<HTMLDivElement>(null)
  const review = useReviewState('buy.enterprise.agreement')
  const [readPercent, setReadPercent] = useState(0)
  const [toast, setToast] = useState<string | null>(null)

  // 桌面评审：直接置为已读完
  useEffect(() => {
    if (review.values.read === 'read') setReadPercent(100)
    else if (review.values.read === 'unread') {
      setReadPercent(0)
      scrollRef.current?.scrollTo({ top: 0 })
    }
  }, [review.values.read])

  // 回到确认订单页时带上克重，避免金额与所选规格丢失
  const gramsParam = Number.parseInt(searchParams.get('grams') ?? '', 10)
  const grams =
    Number.isInteger(gramsParam) && gramsParam >= MIN_GRAMS && gramsParam % GRAM_STEP === 0
      ? gramsParam
      : MIN_GRAMS

  const syncProgress = useCallback(() => {
    const element = scrollRef.current
    if (!element) return
    const max = element.scrollHeight - element.clientHeight
    const percent =
      max <= 4 || element.scrollTop >= max - 2
        ? 100
        : Math.min(99, Math.round((element.scrollTop / max) * 100))
    setReadPercent((prev) => Math.max(prev, percent))
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(syncProgress)
    window.addEventListener('resize', syncProgress)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', syncProgress)
    }
  }, [syncProgress])

  const onConfirm = () => {
    if (readPercent < 100) {
      setToast('请滑动阅读完全部协议后再确认')
      return
    }
    navigate(`${routePath('buy.enterprise.checkout')}?grams=${grams}`, {
      replace: true,
      state: { agreed: true },
    })
  }

  return (
    <PageShell className="h-full" padded={false}>
      <PageHeader title="阅读并同意相关协议" />

      {/* 阅读进度：随滚动实时增长 */}
      <div className="h-0.5 shrink-0 bg-surface-2">
        <div
          className="h-full bg-primary transition-[width] duration-150"
          style={{ width: `${readPercent}%` }}
        />
      </div>

      <div
        ref={scrollRef}
        onScroll={syncProgress}
        className="hide-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3"
      >
        <Card padding="lg">
          <p className="mb-3 text-center text-caption text-subtle-foreground">
            共 {COMPANY_AGREEMENT_DOCUMENTS.length} 份协议，滑动阅读至底部后可确认
          </p>
          {COMPANY_AGREEMENT_DOCUMENTS.map((document, index) => (
            <MarkdownDoc
              key={document.key}
              source={document.content}
              className={
                index > 0
                  ? 'mt-6 border-t border-border-subtle pt-6'
                  : undefined
              }
            />
          ))}
        </Card>
        <p className="py-3 text-center text-caption tabular text-subtle-foreground">
          已阅读 {readPercent}%
        </p>
      </div>

      <div className="shrink-0 border-t border-border-subtle bg-card px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <Button
          size="lg"
          block
          onClick={onConfirm}
          className="h-auto min-h-12 py-2.5 text-caption-strong"
        >
          请阅读全部协议后确认并同意（已阅读 {readPercent}%）
        </Button>
      </div>

      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </PageShell>
  )
}
