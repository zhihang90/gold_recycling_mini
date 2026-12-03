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
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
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
import { hasPayPassword } from '@/mocks/payPassword'
import { paths, routePath } from '@/routes/paths'
import { useReviewState } from '@/lib/useReviewState'

/** 个人信息页：头像昵称、账号安全（手机/实名/注销）、退出登录。 */
export function ProfileInfoPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [member, setMember] = useState(() => readMember())
  const [toast, setToast] = useState<string | null>(null)
  const [nicknameOpen, setNicknameOpen] = useState(false)
  const [nicknameInput, setNicknameInput] = useState('')
  const [nicknameError, setNicknameError] = useState<string | undefined>()
  const [authGateOpen, setAuthGateOpen] = useState(false)
  /** 从设置页返回后重新读取密码状态 */
  const [payPasswordSet, setPayPasswordSet] = useState(hasPayPassword)
  useEffect(() => {
    setPayPasswordSet(hasPayPassword())
  }, [location.key])

  const review = useReviewState('me.profile')
  const reviewAuth = review.values.auth ?? 'auto'
  const reviewPayPassword = review.values.payPassword ?? 'auto'
  /** 评审可覆盖支付密码行：未设置 / 修改密码 */
  const payPasswordReady =
    reviewPayPassword === 'set'
      ? true
      : reviewPayPassword === 'unset'
        ? false
        : payPasswordSet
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
  const authLabel =
    auth.status === 'passed'
      ? auth.label
      : auth.status === 'rejected'
        ? '认证失败'
        : auth.identity === 'individual' && (auth.status === 'draft' || auth.status === 'in-progress')
          ? '认证中'
          : auth.status === 'draft' || auth.status === 'in-progress'
            ? '未实名'
            : auth.label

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

  /** 未实名先引导认证；已设置则人脸识别后修改，未设置直接进入设置 */
  const openPayPassword = () => {
    if (auth.status !== 'passed') {
      setAuthGateOpen(true)
      return
    }
    const redirect = encodeURIComponent(paths.meProfile)
    if (payPasswordReady) {
      const query = new URLSearchParams({ mode: 'change', redirect: paths.meProfile })
      navigate(`${routePath('me.payPasswordFace')}?${query.toString()}`)
      return
    }
    navigate(`${routePath('me.payPassword')}?mode=set&redirect=${redirect}`)
  }

  const handleLogout = () => {
    clearMember()
    setMember(null)
    navigate(paths.login, { replace: true, state: { toast: '已退出' } })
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
    setToast('已修改')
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
            right={<span className={authTone}>{authLabel}</span>}
            showArrow
            divider
            onClick={openAuth}
          />
          <ListItem
            title="支付密码"
            right={
              <span
                className={
                  auth.status !== 'passed'
                    ? 'text-subtle-foreground'
                    : payPasswordReady
                      ? 'text-muted-foreground'
                      : 'text-primary'
                }
              >
                {auth.status !== 'passed' ? '未实名' : payPasswordReady ? '修改密码' : '未设置'}
              </span>
            }
            showArrow
            onClick={openPayPassword}
          />
        </Card>
      </section>

      <Button variant="secondary" block onClick={handleLogout} disabled={!member}>
        退出登录
      </Button>

      <ConfirmDialog
        open={authGateOpen}
        title="需先完成实名认证"
        description="完成实名认证后钱包自动开通，即可设置支付密码。"
        cancelText="取消"
        confirmText="去实名认证"
        onConfirm={() => {
          setAuthGateOpen(false)
          navigate(paths.meAuthType)
        }}
        onClose={() => setAuthGateOpen(false)}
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
