'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { createAddressApi } from '@/apis/address.api'
import {
  getListDistrictsByProvinceIdApi,
  getListProvincesApi,
  getListWardsByDistrictIdApi
} from '@/apis/ghn.api'
import Autocomplete from '@/components/shared/autocomplete'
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Address } from '@/types/entities/address'
import { GhnDistrict, GhnProvince, GhnWard } from '@/types/entities/ghn'
import { FIELD_REQUIRED_MESSAGE } from '@/utils/validators'

// Address form schema
const addressFormSchema = z.object({
  name: z.string().min(1, { message: FIELD_REQUIRED_MESSAGE }),
  phone: z
    .string()
    .min(10, { message: 'Số điện thoại không hợp lệ' })
    .max(11, { message: 'Số điện thoại không hợp lệ' }),
  province_id: z.number({ message: FIELD_REQUIRED_MESSAGE }),
  district_id: z.number({ message: FIELD_REQUIRED_MESSAGE }),
  ward_code: z.string().min(1, { message: FIELD_REQUIRED_MESSAGE }),
  address: z.string().min(1, { message: FIELD_REQUIRED_MESSAGE }),
  is_default: z.boolean()
})

type AddressFormValues = z.infer<typeof addressFormSchema>

// Extended Address type with name and phone for display
interface AddressWithDetails extends Address {
  name?: string
  phone?: string
  provinceName?: string
  districtName?: string
  wardName?: string
}

// Mock data - replace with actual API
const mockAddresses: AddressWithDetails[] = [
  {
    id: 1,
    name: 'Nguyễn Văn A',
    phone: '0901234567',
    provinceId: 201,
    districtId: 1442,
    wardCode: '21012',
    address: '123 Đường ABC, Phường 1',
    isDefault: true,
    provinceName: 'Hồ Chí Minh',
    districtName: 'Quận 1',
    wardName: 'Phường Bến Nghé'
  },
  {
    id: 2,
    name: 'Nguyễn Văn A',
    phone: '0909876543',
    provinceId: 202,
    districtId: 1443,
    wardCode: '21013',
    address: '456 Đường XYZ, Phường 2',
    isDefault: false,
    provinceName: 'Hà Nội',
    districtName: 'Quận Ba Đình',
    wardName: 'Phường Cống Vị'
  }
]

// Address Card Component
function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault
}: {
  address: AddressWithDetails
  onEdit: (address: AddressWithDetails) => void
  onDelete: (id: number) => void
  onSetDefault: (id: number) => void
}) {
  return (
    <Card className='border-border/40 shadow-sm transition-shadow hover:shadow-md'>
      <CardContent className='p-6'>
        <div className='flex items-start justify-between'>
          <div className='flex items-start gap-4'>
            <div className='bg-primary/10 rounded-full p-2'>
              <MapPin className='text-primary h-5 w-5' />
            </div>
            <div className='space-y-1'>
              <div className='flex items-center gap-2'>
                <span className='font-semibold'>{address.name}</span>
                {address.isDefault && (
                  <Badge variant='secondary'>Mặc định</Badge>
                )}
              </div>
              <p className='text-muted-foreground text-sm'>{address.phone}</p>
              <p className='text-sm'>
                {address.address}, {address.wardName}, {address.districtName},{' '}
                {address.provinceName}
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <Button variant='ghost' size='icon' onClick={() => onEdit(address)}>
              <Pencil className='h-4 w-4' />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant='ghost' size='icon'>
                  <Trash2 className='text-destructive h-4 w-4' />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Xóa địa chỉ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Bạn có chắc chắn muốn xóa địa chỉ này không? Hành động này
                    không thể hoàn tác.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction onClick={() => onDelete(address.id!)}>
                    Xóa
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {!address.isDefault && (
          <Button
            variant='outline'
            size='sm'
            className='mt-4'
            onClick={() => onSetDefault(address.id!)}
          >
            <Check className='mr-2 h-4 w-4' />
            Đặt làm mặc định
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// Address Form Modal Component
function AddressFormModal({
  open,
  onOpenChange,
  editAddress,
  onSuccess
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editAddress?: AddressWithDetails | null
  onSuccess: () => void
}) {
  const [listProvinces, setListProvinces] = useState<GhnProvince[]>([])
  const [listDistricts, setListDistricts] = useState<GhnDistrict[]>([])
  const [listWards, setListWards] = useState<GhnWard[]>([])

  const [provinceId, setProvinceId] = useState<number>(0)
  const [districtId, setDistrictId] = useState<number>(0)
  const [wardCode, setWardCode] = useState<string>('')

  const form = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      province_id: 0,
      district_id: 0,
      ward_code: '',
      address: '',
      is_default: false
    }
  })

  // Load provinces on mount
  useEffect(() => {
    getListProvincesApi().then((data) => {
      if (data) setListProvinces(data)
    })
  }, [])

  // Load districts when province changes
  useEffect(() => {
    setListWards([])
    if (provinceId) {
      getListDistrictsByProvinceIdApi(provinceId).then((data) => {
        if (data?.length) setListDistricts(data)
      })
    }
  }, [provinceId])

  // Load wards when district changes
  useEffect(() => {
    if (districtId) {
      getListWardsByDistrictIdApi(districtId).then((data) => {
        if (data?.length) setListWards(data)
      })
    }
  }, [districtId])

  // Sync form values with location states
  useEffect(() => {
    if (provinceId && districtId && wardCode) {
      form.setValue('province_id', provinceId)
      form.setValue('district_id', districtId)
      form.setValue('ward_code', wardCode)
    }
  }, [provinceId, districtId, wardCode, form])

  // Populate form when editing
  useEffect(() => {
    if (editAddress) {
      form.reset({
        name: editAddress.name || '',
        phone: editAddress.phone || '',
        province_id: editAddress.provinceId,
        district_id: editAddress.districtId,
        ward_code: editAddress.wardCode,
        address: editAddress.address,
        is_default: editAddress.isDefault || false
      })
      setProvinceId(editAddress.provinceId)
      setDistrictId(editAddress.districtId)
      setWardCode(editAddress.wardCode)
    } else {
      form.reset({
        name: '',
        phone: '',
        province_id: 0,
        district_id: 0,
        ward_code: '',
        address: '',
        is_default: false
      })
      setProvinceId(0)
      setDistrictId(0)
      setWardCode('')
    }
  }, [editAddress, form])

  const getDetails = (data: { type: string; id: number | string }) => {
    if (data.type === 'province') setProvinceId(data.id as number)
    else if (data.type === 'district') setDistrictId(data.id as number)
    else setWardCode(data.id as string)
  }

  const onSubmit = async (data: AddressFormValues) => {
    try {
      // Call API here
      await createAddressApi({
        province_id: data.province_id,
        district_id: data.district_id,
        ward_code: data.ward_code,
        address: data.address
      })

      toast.success(
        editAddress
          ? 'Cập nhật địa chỉ thành công!'
          : 'Thêm địa chỉ thành công!'
      )
      onSuccess()
      onOpenChange(false)
    } catch {
      toast.error('Đã có lỗi xảy ra!')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            {editAddress ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ mới'}
          </DialogTitle>
          <DialogDescription>
            Điền thông tin địa chỉ giao hàng của bạn
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <div className='grid grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Họ và tên</FormLabel>
                    <FormControl>
                      <Input placeholder='Nguyễn Văn A' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='phone'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Số điện thoại</FormLabel>
                    <FormControl>
                      <Input placeholder='0901234567' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='province_id'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tỉnh/Thành phố</FormLabel>
                  <FormControl>
                    <Autocomplete
                      data={listProvinces.map((p) => ({
                        id: p.ProvinceID,
                        value: p.ProvinceID,
                        label: p.ProvinceName
                      }))}
                      title='Chọn tỉnh/thành phố'
                      getDetails={getDetails}
                      flag='province'
                      error={!!form.formState.errors.province_id}
                      defaultValue={field.value}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='district_id'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quận/Huyện</FormLabel>
                  <FormControl>
                    <Autocomplete
                      data={listDistricts.map((d) => ({
                        id: d.DistrictID,
                        value: d.DistrictID,
                        label: d.DistrictName
                      }))}
                      title='Chọn quận/huyện'
                      getDetails={getDetails}
                      flag='district'
                      error={!!form.formState.errors.district_id}
                      defaultValue={field.value}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='ward_code'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phường/Xã</FormLabel>
                  <FormControl>
                    <Autocomplete
                      data={listWards.map((w) => ({
                        id: w.WardCode,
                        value: w.WardCode,
                        label: w.WardName
                      }))}
                      title='Chọn phường/xã'
                      getDetails={getDetails}
                      flag='ward'
                      error={!!form.formState.errors.ward_code}
                      defaultValue={field.value}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='address'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Địa chỉ chi tiết</FormLabel>
                  <FormControl>
                    <Input placeholder='Số nhà, tên đường...' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='is_default'
              render={({ field }) => (
                <FormItem className='flex items-center justify-between rounded-lg border p-3'>
                  <div className='space-y-0.5'>
                    <FormLabel>Đặt làm địa chỉ mặc định</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className='flex justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
              >
                Hủy
              </Button>
              <Button type='submit'>
                {editAddress ? 'Cập nhật' : 'Thêm địa chỉ'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// Main Page Component
export default function AddressBookPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] =
    useState<AddressWithDetails | null>(null)
  const queryClient = useQueryClient()

  // Use mock data for now - replace with actual API query
  const { data: addresses = mockAddresses, isLoading } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      // Replace with actual API call
      return mockAddresses
    }
  })

  const handleEdit = (address: AddressWithDetails) => {
    setEditingAddress(address)
    setIsModalOpen(true)
  }

  const handleDelete = (id: number) => {
    // Call delete API - id would be used here
    console.log('Deleting address:', id)
    toast.success('Đã xóa địa chỉ!')
    queryClient.invalidateQueries({ queryKey: ['addresses'] })
  }

  const handleSetDefault = (id: number) => {
    // Call set default API - id would be used here
    console.log('Setting default address:', id)
    toast.success('Đã đặt làm địa chỉ mặc định!')
    queryClient.invalidateQueries({ queryKey: ['addresses'] })
  }

  const handleAddNew = () => {
    setEditingAddress(null)
    setIsModalOpen(true)
  }

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['addresses'] })
  }

  return (
    <div className='space-y-6 p-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-semibold tracking-tight'>Sổ địa chỉ</h1>
          <p className='text-muted-foreground'>
            Quản lý địa chỉ giao hàng của bạn
          </p>
        </div>
        <Button onClick={handleAddNew}>
          <Plus className='mr-2 h-4 w-4' />
          Thêm địa chỉ
        </Button>
      </div>

      {/* Loading State */}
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

      {/* Empty State */}
      {!isLoading && addresses.length === 0 && (
        <Card className='border-border/40 shadow-sm'>
          <CardContent className='flex flex-col items-center justify-center py-16'>
            <div className='bg-muted mb-4 rounded-full p-6'>
              <MapPin className='text-muted-foreground h-12 w-12' />
            </div>
            <h2 className='mb-2 text-xl font-semibold'>Chưa có địa chỉ nào</h2>
            <p className='text-muted-foreground mb-6 text-center'>
              Thêm địa chỉ giao hàng để đặt hàng nhanh hơn
            </p>
            <Button onClick={handleAddNew}>
              <Plus className='mr-2 h-4 w-4' />
              Thêm địa chỉ đầu tiên
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Address List */}
      {!isLoading && addresses.length > 0 && (
        <div className='space-y-4'>
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSetDefault={handleSetDefault}
            />
          ))}
        </div>
      )}

      {/* Address Form Modal */}
      <AddressFormModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        editAddress={editingAddress}
        onSuccess={handleSuccess}
      />
    </div>
  )
}
