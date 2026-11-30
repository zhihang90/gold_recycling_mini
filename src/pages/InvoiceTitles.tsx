import { Button, ConfirmDialog, DetailPage, EmptyState, InvoiceTitleGroups, Toast } from '@/components'
import { ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useReviewState } from '@/lib/useReviewState'
import { readMember } from '@/mocks/member'
import {
  deleteInvoiceTitle,
  readInvoiceTitles,
  setDefaultInvoiceTitle,
  type InvoiceTitle,
} from '@/mocks/invoices'
import { loginRedirectState, paths, routePath } from '@/routes/paths'

function titleFormPath(titleId: string, type?: string) {
  const base = routePath('me.invoices.titleEdit').replace(':titleId', titleId)
  return type ? `${base}?type=${type}` : base
}

/** 发票抬头管理：分组卡片列表，支持设为默认、修改与删除。 */
export function InvoiceTitlesPage() {
  const navigate = useNavigate()
  const review = useReviewState('me.invoices.titles')
  const member = readMember()
  const [titles, setTitles] = useState<InvoiceTitle[]>(() =>
    review.values.data === 'empty' ? [] : readInvoiceTitles(),
  )
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const handleDefault = (id: string) => {
    setDefaultInvoiceTitle(id)
    setTitles(readInvoiceTitles())
    setToast('已设为默认抬头')
  }

  const requestDelete = (title: InvoiceTitle) => {
    if (title.isDefault) {
      setToast('默认抬头不可删除，请先设置其他抬头为默认')
      return
    }
    setDeleteTarget(title.id)
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    try {
      deleteInvoiceTitle(deleteTarget)
      setTitles(readInvoiceTitles())
      setToast('已删除该抬头')
    } catch (error) {
      setToast(error instanceof Error ? error.message : '删除失败，请稍后重试')
    }
    setDeleteTarget(null)
  }

  return (
    <>
      <DetailPage
        title="发票抬头"
        contentClassName="space-y-3"
        footer={
          <Button size="lg" block onClick={() => navigate(titleFormPath('new'))}>
            添加发票抬头
          </Button>
        }
      >
        {titles.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={member ? '还没有发票抬头' : '登录后管理发票抬头'}
            description={
              member
                ? '添加个人或企业抬头后，申请开票时可直接选择。'
                : '登录后可新增、修改发票抬头并设为默认。'
            }
            action={
              member ? undefined : (
                <Button
                  variant="secondary"
                  onClick={() => navigate(paths.login, { state: loginRedirectState() })}
                >
                  去登录
                </Button>
              )
            }
          />
        ) : (
          <InvoiceTitleGroups
            titles={titles}
            onSetDefault={handleDefault}
            onEdit={(id) => navigate(titleFormPath(id))}
            onDelete={requestDelete}
          />
        )}
      </DetailPage>

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="删除发票抬头"
        description="删除后无法恢复，申请开票时将不能再选择该抬头。"
        confirmText="删除"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <Toast open={Boolean(toast)} message={toast ?? ''} onClose={() => setToast(null)} />
    </>
  )
}
