import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Check, UserRound } from 'lucide-react'

import {
  Badge,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  DetailPage,
  Toast,
} from '@/components'
import { cn } from '@/lib/utils'
import { chooseAuthType, type AuthType } from '@/mocks/member'
import { paths } from '@/routes/paths'

interface AuthOption {
  id: AuthType
  title: string
  badge: string
  description: string
  points: string[]
  steps: string[]
  materials: string[]
}

const AUTH_OPTIONS: AuthOption[] = [
  {
    id: 'individual',
    title: '个人认证',
    badge: '即时开通',
    description: '适用于个人用户，账号归属个人',
    points: ['可购买投资金、预约回收等个人业务', '需上传身份证、完成人脸识别并开通电子签', '不可开具增值税专用发票'],
    steps: ['上传身份证正反面', '填写姓名与身份证号', '完成人脸识别活体核验', '开通电子签服务', '认证通过后即时开通'],
    materials: ['本人身份证原件', '本人实名手机号'],
  },
  {
    id: 'enterprise',
    title: '企业认证',
    badge: '0-3 个工作日',
    description: '适用于企业、机关事业单位、社会团体等，账号归属企业',
    points: ['需营业执照、法人身份证与对公账户', '需法人人脸识别并完成对公打款验证', '可开具增值税专用发票'],
    steps: ['填写企业基本信息并上传证照', '法人人脸识别', '填写企业对公账户', '完成对公打款验证', '认证通过'],
    materials: ['营业执照', '法人身份证件', '企业对公账户信息'],
  },
]

/**
 * 实名认证类型选择：一个账号只能在个人与企业之间二选一，
 * 确认后立即锁定，后续认证页不再提供切换入口。
 */
export function AuthTypeSelectPage() {
  const navigate = useNavigate()
  const [selected, setSelected] = useState<AuthType | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sheet, setSheet] = useState<AuthType | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  /** 评审直出：该页正常流程不可达，PC 原型始终展示选择内容，不做登录/已认证拦截 */
  const sheetOption = AUTH_OPTIONS.find((option) => option.id === sheet)

  const confirm = () => {
    if (!selected) return
    try {
      chooseAuthType(selected)
      setConfirmOpen(false)
      navigate(selected === 'individual' ? paths.meAuth : paths.meEnterpriseAuth, { replace: true })
    } catch (error) {
      setConfirmOpen(false)
      setToast(error instanceof Error ? error.message : '选择失败，请重试')
    }
  }

  return (
    <DetailPage
      title="实名认证"
      footer={
        <Button
          block
          onClick={() => {
            if (!selected) {
              setToast('请先选择认证类型')
              return
            }
            setConfirmOpen(true)
          }}
        >
          下一步
        </Button>
      }
    >
      <div role="radiogroup" aria-label="认证类型" className="space-y-3">
        {AUTH_OPTIONS.map((option) => {
          const active = selected === option.id
          const Icon = option.id === 'individual' ? UserRound : Building2
          return (
            <Card
              key={option.id}
              padding="md"
              role="radio"
              aria-checked={active}
              tabIndex={0}
              onClick={() => setSelected(option.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setSelected(option.id)
                }
              }}
              className={cn(
                'relative cursor-pointer space-y-2.5 transition',
                active ? 'ring-2 ring-primary' : 'ring-1 ring-border-subtle',
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                    active ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted-foreground',
                  )}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-body-strong text-foreground">{option.title}</p>
                    <Badge tone={option.id === 'individual' ? 'info' : 'primary'}>
                      {option.badge}
                    </Badge>
                  </div>
                  <p className="mt-1 text-caption text-subtle-foreground">{option.description}</p>
                </div>
                {active ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check size={14} aria-hidden="true" />
                  </span>
                ) : null}
              </div>

              <ul className="space-y-1 text-caption leading-relaxed text-muted-foreground">
                {option.points.map((point) => (
                  <li key={point} className="flex gap-1.5">
                    <span aria-hidden="true" className="text-primary">
                      ·
                    </span>
                    {point}
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  setSheet(option.id)
                }}
                className="text-caption text-link transition active:opacity-60"
              >
                查看认证流程与所需材料
              </button>
            </Card>
          )
        })}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={`确认选择${selected === 'enterprise' ? '企业' : '个人'}认证`}
        description="认证类型确认后立即锁定，一个账号只能认证一种身份，之后不可变更为另一类型。"
        cancelText="再想想"
        confirmText="确认并继续"
        onConfirm={confirm}
        onClose={() => setConfirmOpen(false)}
      />

      <BottomSheet
        open={sheet !== null}
        onClose={() => setSheet(null)}
        title={sheetOption ? `${sheetOption.title}流程` : '认证流程'}
        subtitle="以下材料请在认证前准备好"
      >
        <div className="space-y-4 pb-6">
          <div>
            <p className="text-body-strong text-foreground">所需材料</p>
            <ul className="mt-1.5 space-y-1 text-caption leading-relaxed text-muted-foreground">
              {sheetOption?.materials.map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-body-strong text-foreground">认证步骤</p>
            <ol className="mt-1.5 space-y-1 text-caption leading-relaxed text-muted-foreground">
              {sheetOption?.steps.map((item, index) => (
                <li key={item}>
                  {index + 1}. {item}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </BottomSheet>

      <Toast open={toast !== null} message={toast ?? ''} onClose={() => setToast(null)} />
    </DetailPage>
  )
}
