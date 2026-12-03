import { AddressBookCard, Button, ConfirmDialog, EmptyState, ListPage, Toast } from '@/components'
import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useReviewState } from '@/lib/useReviewState'
import {
  readAddresses,
  readSelectedAddressId,
  setDefaultAddress,
  writeAddresses,
  type ShippingAddress,
} from '@/mocks/addressBook'
import { paths } from '@/routes/paths'

/** 评审面板用的演示数据：3 条不同地址 */
const REVIEW_MULTI_ADDRESSES: ShippingAddress[] = [
  {
    id: 'addr-default',
    name: '张三',
    phone: '13800138000',
    region: '广东省 深圳市 盐田区',
    place: '深盐路2088号太平洋工业区3栋',
    doorNo: '702',
    tag: '默认',
  },
  {
    id: 'addr-company',
    name: '张三',
    phone: '13800138000',
    region: '广东省 深圳市 南山区',
    place: '科技园南区科苑路8号讯美科技广场',
    doorNo: 'A座1501',
    tag: '公司',
  },
  {
    id: 'addr-home',
    name: '张三',
    phone: '13800138000',
    region: '广东省 深圳市 福田区',
    place: '福华三路购物公园星河国际',
    doorNo: 'C栋2503',
  },
]

/**
 * 地址簿：勾选默认寄件地址，卡片内编辑 / 删除，底部固定添加入口。
 */
export function AddressBookPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const incomingToast = (location.state as { toast?: string } | null)?.toast ?? null
  const { values } = useReviewState('ship.addresses')
  const realAddresses = readAddresses()
  const initialAddresses = (() => {
    switch (values.list) {
      case 'empty':
        return []
      case 'one':
        return realAddresses.slice(0, 1)
      case 'multi':
        return REVIEW_MULTI_ADDRESSES
      default:
        return realAddresses
    }
  })()
  const [addresses, setAddresses] = useState<ShippingAddress[]>(initialAddresses)
  const [selectedId, setSelectedId] = useState(readSelectedAddressId)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(incomingToast)

  /** 评审面板切换时同步 addresses */
  useEffect(() => {
    switch (values.list) {
      case 'empty':
        setAddresses([])
        break
      case 'one':
        setAddresses(realAddresses.slice(0, 1))
        break
      case 'multi':
        setAddresses(REVIEW_MULTI_ADDRESSES)
        break
      default:
        setAddresses(realAddresses)
    }
    setDeleteTarget(null)
  }, [values.list])

  const handleDefault = (id: string) => {
    setDefaultAddress(id)
    setSelectedId(id)
    setAddresses(readAddresses())
    setToast('操作成功')
  }

  const handleDelete = () => {
    if (!deleteTarget) return

    const next = addresses.filter((address) => address.id !== deleteTarget)
    writeAddresses(next)

    if (selectedId === deleteTarget && next.length > 0) {
      setDefaultAddress(next[0].id)
      setSelectedId(next[0].id)
    }

    setAddresses(readAddresses())
    setDeleteTarget(null)
    setToast('已删除')
  }

  return (
    <ListPage
      title="我的地址"
      showBack
      isEmpty={addresses.length === 0}
      empty={
        <EmptyState
          icon={MapPin}
          title="您尚未添加寄件地址"
          description="添加地址后，下单时可快速选择寄件人信息。"
        />
      }
      footer={
        <Button size="lg" block onClick={() => navigate(paths.ship.addressForm)}>
          添加新地址
        </Button>
      }
    >
      {addresses.map((address) => (
        <AddressBookCard
          key={address.id}
          address={address}
          isDefault={address.id === selectedId}
          onToggleDefault={() => handleDefault(address.id)}
          onEdit={() => navigate(`${paths.ship.addressForm}?id=${address.id}`)}
          onDelete={() => setDeleteTarget(address.id)}
        />
      ))}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除该地址？"
        description="删除后无法恢复，下单时将无法再选择该地址。"
        confirmText="删除"
        tone="danger"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
      <Toast open={!!toast} message={toast ?? ''} onClose={() => setToast(null)} />
    </ListPage>
  )
}
