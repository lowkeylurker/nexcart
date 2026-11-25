'use client'

import { Check, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  useAddressesQuery,
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
  useUpdateAddressMutation
} from '@/features/address/queries'
import { useAuth } from '@/providers/AuthProvider'
import { Address } from '@/types/entities/address'

const CITY_PRESETS = [
  {
    label: 'TP. Hồ Chí Minh',
    provinceId: 202,
    districtId: 1442,
    wardCode: '20101'
  },
  { label: 'Hà Nội', provinceId: 201, districtId: 1482, wardCode: '1A0101' },
  { label: 'Đà Nẵng', provinceId: 203, districtId: 1526, wardCode: '40101' },
  {
    label: 'Tỉnh / Thành phố khác',
    provinceId: 205,
    districtId: 1550,
    wardCode: '30101'
  }
] as const

export default function AddressBookPage() {
  const { isSignedIn } = useAuth()
  const { data: addresses = [], isLoading } = useAddressesQuery(!!isSignedIn)
  const createMutation = useCreateAddressMutation()
  const updateMutation = useUpdateAddressMutation()
  const setDefaultMutation = useSetDefaultAddressMutation()
  const deleteMutation = useDeleteAddressMutation()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const [streetInput, setStreetInput] = useState('')
  const [presetIndex, setPresetIndex] = useState(0)
  const [isDefault, setIsDefault] = useState(false)

  const openCreateModal = () => {
    setEditingAddress(null)
    setStreetInput('')
    setPresetIndex(0)
    setIsDefault(addresses.length === 0)
    setIsModalOpen(true)
  }

  const openEditModal = (addr: Address) => {
    setEditingAddress(addr)
    setStreetInput(addr.address)
    const matchedIdx = CITY_PRESETS.findIndex(
      (p) => p.provinceId === (addr.provinceId ?? addr.province_id)
    )
    setPresetIndex(matchedIdx >= 0 ? matchedIdx : 0)
    setIsDefault(Boolean(addr.isDefault || addr.is_default))
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!streetInput.trim()) {
      toast.error('Vui lòng nhập địa chỉ chi tiết')
      return
    }
    const preset = CITY_PRESETS[presetIndex] ?? CITY_PRESETS[0]
    const formattedAddress = streetInput.includes(preset.label)
      ? streetInput.trim()
      : `${streetInput.trim()}, ${preset.label}`

    try {
      if (editingAddress?.id) {
        await updateMutation.mutateAsync({
          id: editingAddress.id,
          data: {
            address: formattedAddress,
            provinceId: preset.provinceId,
            districtId: preset.districtId,
            wardCode: preset.wardCode,
            isDefault
          }
        })
        toast.success('Đã cập nhật địa chỉ!')
      } else {
        await createMutation.mutateAsync({
          address: formattedAddress,
          provinceId: preset.provinceId,
          districtId: preset.districtId,
          wardCode: preset.wardCode,
          isDefault
        })
        toast.success('Đã thêm địa chỉ mới!')
      }
      setIsModalOpen(false)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Không thể lưu địa chỉ'
      )
    }
  }

  const handleSetDefault = async (id?: number) => {
    if (!id) return
    try {
      await setDefaultMutation.mutateAsync(id)
      toast.success('Đã đặt làm địa chỉ mặc định!')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Không thể cập nhật mặc định'
      )
    }
  }

  const handleDelete = async (id?: number) => {
    if (!id) return
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Đã xóa địa chỉ!')
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Không thể xóa địa chỉ (có thể đang gắn với đơn hàng)'
      )
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <div className='space-y-6 p-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='font-display-sport text-2xl tracking-tight'>
            Sổ địa chỉ
          </h1>
          <p className='text-muted-foreground text-sm'>
            Quản lý địa chỉ nhận hàng cho các đơn đặt vợt và phụ kiện COD
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className='mr-2 h-4 w-4' />
          Thêm địa chỉ
        </Button>
      </div>

      {isLoading && (
        <div className='space-y-4'>
          {[1, 2].map((i) => (
            <Card key={i}>
              <CardContent className='p-6'>
                <Skeleton className='h-20 w-full' />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && addresses.length === 0 && (
        <Card className='border-rule bg-paper-2 rounded-[4px] border'>
          <CardContent className='flex flex-col items-center justify-center py-16'>
            <div className='bg-paper mb-4 rounded-full p-5'>
              <MapPin className='text-muted-ink h-10 w-10' />
            </div>
            <h2 className='mb-1 text-lg font-semibold'>Chưa có địa chỉ nào</h2>
            <p className='text-muted-foreground mb-5 text-center text-sm'>
              Thêm địa chỉ giao hàng để thanh toán đơn COD nhanh hơn
            </p>
            <Button onClick={openCreateModal}>
              <Plus className='mr-2 h-4 w-4' />
              Thêm địa chỉ đầu tiên
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && addresses.length > 0 && (
        <div className='space-y-3'>
          {addresses.map((addr) => {
            const def = Boolean(addr.isDefault || addr.is_default)
            return (
              <Card
                key={addr.id}
                className={`rounded-[4px] border ${
                  def ? 'border-ink bg-paper-2 border-2' : 'border-rule bg-paper'
                }`}
              >
                <CardContent className='flex flex-wrap items-center justify-between gap-4 p-5'>
                  <div className='space-y-1'>
                    <div className='flex items-center gap-2'>
                      <MapPin className='text-ink h-4 w-4 shrink-0' />
                      <span className='font-medium'>{addr.address}</span>
                      {def && (
                        <Badge className='bg-signal text-ink font-mono-spec text-xs'>
                          Mặc định
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className='flex items-center gap-2'>
                    {!def && (
                      <Button
                        variant='outline'
                        size='sm'
                        disabled={setDefaultMutation.isPending}
                        onClick={() => handleSetDefault(addr.id)}
                      >
                        <Check className='mr-1 h-3.5 w-3.5' />
                        Đặt mặc định
                      </Button>
                    )}
                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={() => openEditModal(addr)}
                      aria-label='Chỉnh sửa địa chỉ'
                    >
                      <Pencil className='h-4 w-4' />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant='ghost'
                          size='icon'
                          className='text-destructive hover:text-destructive'
                          aria-label='Xóa địa chỉ'
                        >
                          <Trash2 className='h-4 w-4' />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Xóa địa chỉ này?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Địa chỉ sẽ bị xóa khỏi sổ địa chỉ của bạn (các địa
                            chỉ đã gắn với đơn hàng cũ sẽ được giữ lại).
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Hủy</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(addr.id)}
                          >
                            Xóa
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingAddress ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ mới'}
            </DialogTitle>
            <DialogDescription>
              Nhập địa chỉ nhận hàng chính xác để GHN / GHTK giao tận nơi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className='space-y-4'>
            <div className='space-y-1.5'>
              <Label>Khu vực / Tỉnh thành</Label>
              <select
                value={presetIndex}
                onChange={(e) => setPresetIndex(Number(e.target.value))}
                className='border-rule bg-paper text-ink h-10 w-full rounded-[4px] border px-3 text-sm'
              >
                {CITY_PRESETS.map((preset, idx) => (
                  <option key={preset.label} value={idx}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className='space-y-1.5'>
              <Label>Số nhà, tên đường, phường/xã, quận/huyện</Label>
              <Input
                value={streetInput}
                onChange={(e) => setStreetInput(e.target.value)}
                placeholder='VD: 123 Nguyễn Trãi, P. Bến Thành, Q.1'
              />
            </div>

            <div className='flex items-center justify-between pt-1'>
              <Label htmlFor='default-switch' className='cursor-pointer text-sm'>
                Đặt làm địa chỉ mặc định
              </Label>
              <Switch
                id='default-switch'
                checked={isDefault}
                onCheckedChange={setIsDefault}
              />
            </div>

            <div className='flex justify-end gap-2 pt-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setIsModalOpen(false)}
              >
                Hủy
              </Button>
              <Button type='submit' disabled={isSaving}>
                {isSaving ? 'Đang lưu...' : 'Lưu địa chỉ'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
