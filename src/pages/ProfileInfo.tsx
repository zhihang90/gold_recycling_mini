import {
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  DetailPage,
  FormField,
  ListItem,
  Toast,
} from '@/components'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, ShieldCheck, ShieldX } from 'lucide-react'
import { maskPhone } from '@/mocks/addressBook'
import {
  clearMember,
  getAuthSummary,
  readMember,
  readMemberLevel,
  readNickname,
  saveNickname,
  type AuthSummary,
} from '@/mocks/member'
import { paths } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/** 个人信息页：头像昵称、账号安全（手机/实名/注销）、退出登录。 */
export function ProfileInfoPage() {
  const navigate = useNavigate()
  const [member, setMember] = useState(() => readMember())
  const [toast, setToast] = useState<string | null>(null)
  const [nicknameOpen, setNicknameOpen] = useState(false)
  const [nicknameInput, setNicknameInput] = useState('')
  const [nicknameError, setNicknameError] = useState<string | undefined>()
  const [logoutOpen, setLogoutOpen] = useState(false)

  const review = useReviewState('me.profile')
  const reviewAuth = review.values.auth ?? 'auto'
  /** 评审可覆盖五种认证分支，不写回真实账号数据 */
  const auth: AuthSummary =
    reviewAuth === 'none'
      ? { identity: 'none', status: 'unstarted', label: '未认证' }
      : reviewAuth === 'individual-draft'
        ? { identity: 'individual', status: 'draft', label: '个人认证未提交' }
        : reviewAuth === 'individual-rejected'
          ? { identity: 'individual', status: 'rejected', label: '个人认证已驳回' }
          : reviewAuth === 'individual-passed'
            ? { identity: 'individual', status: 'passed', label: '个人已认证' }
            : reviewAuth === 'enterprise-draft'
              ? { identity: 'enterprise', status: 'draft', label: '企业认证未提交' }
              : reviewAuth === 'enterprise-rejected'
                ? { identity: 'enterprise', status: 'rejected', label: '企业认证已驳回' }
                : reviewAuth === 'enterprise-passed'
                  ? { identity: 'enterprise', status: 'passed', label: '企业已认证' }
                  : getAuthSummary(member)
  const authTone =
    auth.status === 'passed'
      ? 'text-success'
      : auth.identity === 'none' || auth.status === 'rejected'
        ? 'text-destructive'
        : 'text-primary'
  const AuthIcon =
    auth.identity === 'enterprise' ? Building2 : auth.identity === 'individual' ? ShieldCheck : ShieldX
  /** 未提交任何资料（仅选过认证类型）时统一展示「未实名」 */
  const authLabel = auth.status === 'draft' || auth.status === 'in-progress' ? '未实名' : auth.label

  const openAuth = () => {
    if (auth.identity === 'none') {
      navigate(paths.meAuthType)
      return
    }
    if (auth.identity === 'individual') {
      navigate(auth.status === 'passed' ? paths.meAuthDetail : paths.meAuth)
      return
    }
    navigate(auth.status === 'passed' ? paths.meEnterpriseAuthDetail : paths.meEnterpriseAuth)
  }

  const handleLogout = () => {
    clearMember()
    setMember(null)
    setLogoutOpen(false)
    navigate(paths.login, { replace: true })
  }

  const openNicknameSheet = () => {
    setNicknameInput(member?.nickname ?? '')
    setNicknameError(undefined)
    setNicknameOpen(true)
  }

  const handleSaveNickname = () => {
    const name = nicknameInput.trim()
    if (!name) {
      setNicknameError('请输入昵称')
      return
    }
    saveNickname(name)
    setMember(readMember())
    setNicknameOpen(false)
    setToast('昵称已修改')
  }

  return (
    <DetailPage title="个人中心" contentClassName="space-y-3" onBack={() => navigate(paths.me)}>
      <Card className="overflow-hidden">
        <ListItem
          title="头像"
          right={
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-50 text-caption font-medium text-gold-800">
              G
            </span>
          }
        />
        <ListItem
          title="昵称"
          right={readNickname(member)}
          showArrow
          divider
          onClick={openNicknameSheet}
        />
        <ListItem
          title="会员等级"
          right={readMemberLevel().name}
          showArrow
          onClick={() => navigate(paths.meMemberLevel)}
        />
      </Card>

      <section>
        <p className="mb-1 px-1 text-caption text-subtle-foreground">账号安全</p>
        <Card className="overflow-hidden">
          <ListItem title="手机号" right={member ? maskPhone(member.phone) : ''} divider />
          <ListItem
            title="实名认证"
            icon={AuthIcon}
            right={<span className={authTone}>{authLabel}</span>}
            showArrow
            onClick={openAuth}
          />
        </Card>
      </section>

      <Button variant="secondary" block onClick={() => setLogoutOpen(true)} disabled={!member}>
        退出登录
      </Button>

      <ConfirmDialog
        open={logoutOpen}
        title="退出登录"
        description="退出后需重新登录，才能查看订单、资产等个人信息。确认要退出当前账号吗？"
        cancelText="取消"
        confirmText="退出登录"
        tone="danger"
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />

      <Toast open={toast !== null} message={toast ?? ''} onClose={() => setToast(null)} />

      <BottomSheet
        open={nicknameOpen}
        onClose={() => setNicknameOpen(false)}
        title="修改昵称"
        subtitle="1-12 个字符，修改后立即生效"
        footer={
          <Button block onClick={handleSaveNickname}>
            保存
          </Button>
        }
      >
        <FormField
          label="昵称"
          required
          placeholder="请输入昵称"
          maxLength={12}
          value={nicknameInput}
          error={nicknameError}
          onChange={(value) => {
            setNicknameInput(value)
            if (nicknameError) setNicknameError(undefined)
          }}
        />
      </BottomSheet>
    </DetailPage>
  )
}
