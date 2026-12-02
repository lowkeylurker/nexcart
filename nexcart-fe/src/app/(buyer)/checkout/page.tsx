'use client'

import {
  CheckCircle2,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Truck
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Container } from '@/components/ui/container'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { useOrder } from '@/contexts/order-context'
import {
  useAddressesQuery,
  useCreateAddressMutation
} from '@/features/address/queries'
import { cartKeys } from '@/features/cart/queries'
import { orderKeys } from '@/features/order/queries'
import { placeOrderApi } from '@/features/order/order.service'
import { initializePaymentApi } from '@/features/payment/payment.service'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { HttpError } from '@/lib/http'
import { useAuth } from '@/providers/AuthProvider'
import { ShippingMethod } from '@/types/enums/checkout'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'
import { useQueryClient } from '@tanstack/react-query'

const FREE_SHIPPING_THRESHOLD = 1_000_000

const SHIPPING_OPTIONS = [
  {
    value: ShippingMethod.GHN,
    label: 'Giao Hàng Nhanh (GHN)',
    eta: 'Dự kiến 2–3 ngày',
    baseFee: 30_000
  },
  {
    value: ShippingMethod.GHTK,
    label: 'Giao Hàng Tiết Kiệm (GHTK)',
    eta: 'Dự kiến 2–4 ngày',
    baseFee: 25_000
  }
] as const

const CITY_PRESETS = [
  { label: 'TP. Hồ Chí Minh', provinceId: 202, districtId: 1442, wardCode: '20101' },
  { label: 'Hà Nội', provinceId: 201, districtId: 1482, wardCode: '1A0101' },
  { label: 'Đà Nẵng', provinceId: 203, districtId: 1526, wardCode: '40101' },
  { label: 'Tỉnh / Thành phố khác', provinceId: 205, districtId: 1550, wardCode: '30101' }
] as const

export default function SinglePageCheckout() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { isSignedIn, isLoaded, getToken, user } = useAuth()
  const { currentUser } = useCurrentUser()
  const {
    checkoutReady,
    checkoutDraft,
    checkoutAttempt,
    setCheckoutAttempt,
    clearCheckout
  } = useOrder()

  const { data: addresses = [], isLoading: addressesLoading } =
    useAddressesQuery(!!isSignedIn)
  const createAddressMutation = useCreateAddressMutation()

  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null
  )
  const [showNewAddressForm, setShowNewAddressForm] = useState(false)
  const [newStreetAddress, setNewStreetAddress] = useState('')
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0)

  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>(
    ShippingMethod.GHN
  )
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submitting = useRef(false)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault || a.is_default)
      setSelectedAddressId(def?.id ?? addresses[0]?.id ?? null)
      setShowNewAddressForm(false)
    } else if (!addressesLoading && addresses.length === 0) {
      setShowNewAddressForm(true)
    }
  }, [addresses, addressesLoading, selectedAddressId])

  const draftItems = useMemo(
    () => checkoutDraft?.items ?? [],
    [checkoutDraft]
  )

  const itemsSubtotal = useMemo(
    () =>
      draftItems.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      ),
    [draftItems]
  )

  const shippingFee = useMemo(() => {
    if (itemsSubtotal >= FREE_SHIPPING_THRESHOLD) return 0
    return shippingMethod === ShippingMethod.GHTK ? 25_000 : 30_000
  }, [itemsSubtotal, shippingMethod])

  const finalTotal = itemsSubtotal + shippingFee

  const handleCreateInlineAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newStreetAddress.trim()) {
      toast.error('Vui lòng nhập địa chỉ giao hàng chi tiết')
      return
    }
    const preset = CITY_PRESETS[selectedPresetIdx] ?? CITY_PRESETS[0]
    try {
      const created = await createAddressMutation.mutateAsync({
        address: `${newStreetAddress.trim()}, ${preset.label}`,
        provinceId: preset.provinceId,
        districtId: preset.districtId,
        wardCode: preset.wardCode,
        isDefault: true
      })
      const newest = created?.[0]
      if (newest?.id) {
        setSelectedAddressId(newest.id)
      }
      setNewStreetAddress('')
      setShowNewAddressForm(false)
      toast.success('Đã lưu địa chỉ giao hàng')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Không thể lưu địa chỉ'
      )
    }
  }

  const handlePlaceCodOrder = async () => {
    if (!isSignedIn) {
      toast.error('Vui lòng đăng nhập để đặt hàng')
      router.push('/sign-in?redirect_url=/checkout')
      return
    }

    if (submitting.current || !checkoutReady) return

    let attempt = checkoutAttempt
    if (!attempt && (!draftItems.length || !selectedAddressId)) {
      toast.error(
        'Vui lòng chọn sản phẩm và địa chỉ nhận hàng trước khi đặt đơn'
      )
      return
    }

    submitting.current = true
    setIsSubmitting(true)
    try {
      const token = await getToken()
      if (!mounted.current) return
      if (!token) throw new Error('Phiên đăng nhập đã hết hạn')

      if (!attempt) {
        attempt = {
          payload: {
            ...(checkoutDraft?.mode === 'direct'
              ? {
                  directItems: draftItems.map(({ sku, quantity }) => ({
                    sku,
                    quantity
                  }))
                }
              : {
                  cartId: checkoutDraft?.cartId,
                  selectedSkus:
                    checkoutDraft?.selectedSkus ??
                    draftItems.map(({ sku }) => sku)
                }),
            buyerAddressId: selectedAddressId!,
            shippingMethod,
            note: note.trim() || undefined,
            idempotencyKey: crypto.randomUUID()
          }
        }
        setCheckoutAttempt(attempt)
      }

      let placedOrder = attempt.placedOrder
      if (!placedOrder) {
        const order = await placeOrderApi(attempt.payload, token)
        void queryClient.invalidateQueries({ queryKey: cartKeys.detail(user?.id) })
        void queryClient.invalidateQueries({ queryKey: orderKeys.list(user?.id) })
        if (!mounted.current) return
        placedOrder = {
          id: String(order.id),
          orderCode: order.orderCode || order.orderNumber || '',
          finalPrice: order.finalPrice
        }
        attempt = { ...attempt, placedOrder }
        setCheckoutAttempt(attempt)
      }
      void queryClient.invalidateQueries({
        queryKey: cartKeys.detail(user?.id)
      })
      void queryClient.invalidateQueries({ queryKey: orderKeys.list(user?.id) })
      if (!mounted.current) return

      await initializePaymentApi(
        {
          orderId: placedOrder.id,
          amount: placedOrder.finalPrice,
          method: 'COD',
          currency: 'VND'
        },
        `pay-${attempt.payload.idempotencyKey}`,
        token
      )

      if (!mounted.current) return
      clearCheckout()
      void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      void queryClient.invalidateQueries({ queryKey: orderKeys.all })
      router.push(
        `/checkout/complete?order=${encodeURIComponent(placedOrder.orderCode)}`
      )
    } catch (error) {
      if (!mounted.current) return
      if (
        error instanceof HttpError &&
        error.status === 409 &&
        (error.message === 'COD_INIT_EXPIRED' ||
          (attempt?.placedOrder &&
            error.message === 'Order is no longer awaiting COD'))
      ) {
        clearCheckout()
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
        toast.error(
          error.message === 'COD_INIT_EXPIRED'
            ? 'Đơn COD đã hết hạn giữ hàng. Vui lòng chọn lại sản phẩm.'
            : 'Đơn COD đã được hủy.'
        )
        router.replace('/cart')
        return
      }
      if (
        !attempt?.placedOrder &&
        error instanceof HttpError &&
        ([400, 404].includes(error.status) ||
          (error.status === 401 &&
            error.message === 'You do not own this cart'))
      ) {
        setCheckoutAttempt(null)
      }
      toast.error(
        error instanceof Error
          ? error.message
          : 'Không thể hoàn tất đặt hàng, vui lòng thử lại'
      )
    } finally {
      submitting.current = false
      if (mounted.current) setIsSubmitting(false)
    }
  }

  if (isLoaded && !isSignedIn) {
    return (
      <div className='bg-paper text-ink'>
        <Container className='py-14'>
          <Card className='border-ink bg-paper-2 mx-auto max-w-lg rounded-[4px] border'>
            <CardContent className='space-y-4 p-8 text-center'>
              <h1 className='font-display-sport text-2xl'>
                Đăng nhập để thanh toán
              </h1>
              <p className='text-muted-ink text-sm'>
                Vui lòng đăng nhập bằng tài khoản của bạn để chọn địa chỉ giao
                hàng và hoàn tất đơn COD.
              </p>
              <Link href='/sign-in?redirect_url=/checkout'>
                <Button className='font-display-sport'>Đăng nhập ngay</Button>
              </Link>
            </CardContent>
          </Card>
        </Container>
      </div>
    )
  }

  if (!isLoaded || !checkoutReady) {
    return (
      <Container className='py-12 text-center'>Đang tải thanh toán…</Container>
    )
  }

  if (checkoutAttempt) {
    return (
      <Container className='py-14'>
        <Card className='border-rule bg-paper-2 mx-auto max-w-lg rounded-[4px] border'>
          <CardContent className='space-y-4 p-8 text-center'>
            <h1 className='font-display-sport text-2xl'>
              Đơn đang chờ xác nhận COD
            </h1>
            {checkoutAttempt.placedOrder && (
              <p className='font-mono-spec text-sm'>
                {checkoutAttempt.placedOrder.orderCode} ·{' '}
                {checkoutAttempt.placedOrder.finalPrice.toLocaleString('vi-VN')}
                đ
              </p>
            )}
            <Button disabled={isSubmitting} onClick={handlePlaceCodOrder}>
              {isSubmitting ? 'Đang xử lý…' : 'Tiếp tục xác nhận'}
            </Button>
          </CardContent>
        </Card>
      </Container>
    )
  }

  if (!draftItems.length) {
    return (
      <div className='bg-paper text-ink'>
        <Container className='py-14'>
          <Card className='border-rule bg-paper-2 mx-auto max-w-lg rounded-[4px] border'>
            <CardContent className='space-y-4 p-8 text-center'>
              <Package className='text-muted-ink mx-auto h-10 w-10' />
              <h1 className='font-display-sport text-2xl'>
                Chưa có sản phẩm nào trong đơn
              </h1>
              <p className='text-muted-ink text-sm'>
                Hãy chọn sản phẩm từ giỏ hàng hoặc nhấn Mua ngay tại trang sản
                phẩm.
              </p>
              <div className='flex justify-center gap-3'>
                <Link href='/cart'>
                  <Button variant='outline'>Về giỏ hàng</Button>
                </Link>
                <Link href='/product'>
                  <Button>Xem sản phẩm</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </Container>
      </div>
    )
  }

  return (
    <div className='bg-paper text-ink'>
      <Container className='py-10'>
        <div className='border-ink mb-8 flex flex-wrap items-baseline justify-between gap-2 border-b-2 pb-3'>
          <div>
            <span className='bg-signal text-ink font-mono-spec mb-2 inline-block rounded-[4px] px-2 py-0.5 text-xs font-semibold'>
              COD CHECKOUT
            </span>
            <h1 className='font-display-sport text-ink text-3xl'>
              Thanh toán đơn hàng
            </h1>
          </div>
          <span className='font-mono-spec text-muted-ink text-xs'>
            Miễn phí vận chuyển cho đơn từ{' '}
            {FREE_SHIPPING_THRESHOLD.toLocaleString('vi-VN')}đ
          </span>
        </div>

        <div className='grid grid-cols-1 gap-8 lg:grid-cols-3'>
          <div className='space-y-6 lg:col-span-2'>
            {/* Buyer & Address */}
            <Card className='border-rule bg-paper rounded-[4px] border'>
              <CardContent className='space-y-4 p-6'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    <MapPin className='text-ink h-5 w-5' />
                    <h2 className='font-display-sport text-xl'>
                      1. Thông tin nhận hàng
                    </h2>
                  </div>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    onClick={() => setShowNewAddressForm((v) => !v)}
                  >
                    <Plus className='mr-1 h-4 w-4' />
                    {showNewAddressForm ? 'Đóng form' : 'Thêm địa chỉ'}
                  </Button>
                </div>

                {currentUser && (
                  <div className='bg-paper-2 border-rule flex flex-wrap gap-x-6 gap-y-1 rounded-[4px] border px-4 py-3 text-sm'>
                    <div>
                      <span className='text-muted-ink'>Người nhận: </span>
                      <span className='font-medium'>
                        {currentUser.buyer?.name || currentUser.email}
                      </span>
                    </div>
                    <div>
                      <span className='text-muted-ink'>Email: </span>
                      <span className='font-mono-spec'>{currentUser.email}</span>
                    </div>
                  </div>
                )}

                {addresses.length > 0 && (
                  <RadioGroup
                    value={selectedAddressId ? String(selectedAddressId) : ''}
                    onValueChange={(val) => setSelectedAddressId(Number(val))}
                    className='space-y-2.5'
                  >
                    {addresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-[4px] border p-3.5 transition-colors ${
                          selectedAddressId === addr.id
                            ? 'border-ink bg-paper-2 border-2'
                            : 'border-rule hover:border-ink'
                        }`}
                      >
                        <RadioGroupItem
                          value={String(addr.id)}
                          className='mt-0.5'
                        />
                        <div className='flex-1 text-sm'>
                          <div className='flex items-center gap-2 font-medium'>
                            <span>{addr.address}</span>
                            {(addr.isDefault || addr.is_default) && (
                              <span className='bg-signal text-ink font-mono-spec rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold'>
                                Mặc định
                              </span>
                            )}
                          </div>
                        </div>
                      </label>
                    ))}
                  </RadioGroup>
                )}

                {showNewAddressForm && (
                  <form
                    onSubmit={handleCreateInlineAddress}
                    className='border-rule bg-paper-2 space-y-3 rounded-[4px] border p-4'
                  >
                    <div className='text-sm font-semibold'>
                      Thêm địa chỉ giao hàng mới
                    </div>
                    <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                      <div className='sm:col-span-1'>
                        <Label className='mb-1 block text-xs'>
                          Khu vực / Tỉnh thành
                        </Label>
                        <select
                          value={selectedPresetIdx}
                          onChange={(e) =>
                            setSelectedPresetIdx(Number(e.target.value))
                          }
                          className='border-rule bg-paper text-ink h-9 w-full rounded-[4px] border px-2.5 text-sm'
                        >
                          {CITY_PRESETS.map((preset, idx) => (
                            <option key={preset.label} value={idx}>
                              {preset.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className='sm:col-span-2'>
                        <Label className='mb-1 block text-xs'>
                          Số nhà, tên đường, phường/xã, quận/huyện
                        </Label>
                        <Input
                          value={newStreetAddress}
                          onChange={(e) => setNewStreetAddress(e.target.value)}
                          placeholder='VD: 123 Nguyễn Trãi, P. Bến Thành, Q.1'
                        />
                      </div>
                    </div>
                    <div className='flex justify-end'>
                      <Button
                        type='submit'
                        size='sm'
                        disabled={createAddressMutation.isPending}
                      >
                        {createAddressMutation.isPending
                          ? 'Đang lưu...'
                          : 'Lưu địa chỉ'}
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>

            {/* Shipping carrier + Note */}
            <Card className='border-rule bg-paper rounded-[4px] border'>
              <CardContent className='space-y-4 p-6'>
                <div className='flex items-center gap-2'>
                  <Truck className='text-ink h-5 w-5' />
                  <h2 className='font-display-sport text-xl'>
                    2. Đơn vị vận chuyển & Ghi chú
                  </h2>
                </div>

                <RadioGroup
                  value={shippingMethod}
                  onValueChange={(val) =>
                    setShippingMethod(val as ShippingMethod)
                  }
                  className='grid grid-cols-1 gap-3 sm:grid-cols-2'
                >
                  {SHIPPING_OPTIONS.map((option) => {
                    const effectiveFee =
                      itemsSubtotal >= FREE_SHIPPING_THRESHOLD
                        ? 0
                        : option.baseFee
                    const selected = shippingMethod === option.value
                    return (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-[4px] border p-4 transition-colors ${
                          selected
                            ? 'border-ink bg-paper-2 border-2'
                            : 'border-rule hover:border-ink'
                        }`}
                      >
                        <div className='flex items-start gap-2.5'>
                          <RadioGroupItem
                            value={option.value}
                            className='mt-1'
                          />
                          <div>
                            <div className='text-sm font-semibold'>
                              {option.label}
                            </div>
                            <div className='text-muted-ink text-xs'>
                              {option.eta}
                            </div>
                          </div>
                        </div>
                        <span className='font-mono-spec text-ink text-sm font-semibold'>
                          {effectiveFee === 0
                            ? 'Miễn phí'
                            : `${effectiveFee.toLocaleString('vi-VN')}đ`}
                        </span>
                      </label>
                    )
                  })}
                </RadioGroup>

                <div className='space-y-1.5'>
                  <Label htmlFor='checkout-note' className='text-sm'>
                    Ghi chú giao hàng (tùy chọn)
                  </Label>
                  <Textarea
                    id='checkout-note'
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder='Ví dụ: Giao giờ hành chính, gọi trước khi tới...'
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>

            {/* COD Payment */}
            <Card className='border-rule bg-paper rounded-[4px] border'>
              <CardContent className='space-y-3 p-6'>
                <div className='flex items-center gap-2'>
                  <ShieldCheck className='text-ink h-5 w-5' />
                  <h2 className='font-display-sport text-xl'>
                    3. Phương thức thanh toán
                  </h2>
                </div>
                <div className='border-ink bg-paper-2 flex items-start gap-3 rounded-[4px] border-2 p-4'>
                  <CheckCircle2 className='text-ink mt-0.5 h-5 w-5 shrink-0' />
                  <div>
                    <div className='text-sm font-semibold'>
                      Thanh toán khi nhận hàng (COD)
                    </div>
                    <p className='text-muted-ink mt-0.5 text-xs'>
                      Kiểm tra tình trạng vợt và phụ kiện trước khi thanh toán
                      tiền mặt cho bưu tá.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary Sidebar */}
          <div className='lg:col-span-1'>
            <Card className='border-ink bg-paper-2 sticky top-28 rounded-[4px] border'>
              <CardContent className='space-y-4 p-6'>
                <h2 className='font-display-sport border-ink border-b-2 pb-2 text-xl'>
                  Đơn hàng ({draftItems.length} mục)
                </h2>

                <div className='max-h-80 space-y-3 overflow-y-auto pr-1'>
                  {draftItems.map((item) => (
                    <div
                      key={item.sku}
                      className='border-rule flex items-center gap-3 border-b pb-3 last:border-none last:pb-0'
                    >
                      <Image
                        src={item.imageUrl || DEFAULT_IMAGE_URL}
                        alt={item.productName}
                        width={56}
                        height={56}
                        className='border-rule bg-paper size-14 shrink-0 rounded-[4px] border object-cover'
                      />
                      <div className='min-w-0 flex-1'>
                        <div className='line-clamp-1 text-sm font-medium'>
                          {item.productName}
                        </div>
                        <div className='font-mono-spec text-muted-ink text-xs'>
                          {item.variantName} · SL: {item.quantity}
                        </div>
                        <div className='font-mono-spec text-ink text-sm font-medium'>
                          {(item.unitPrice * item.quantity).toLocaleString(
                            'vi-VN'
                          )}
                          đ
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator className='bg-rule' />

                <div className='space-y-2 text-sm'>
                  <div className='flex justify-between'>
                    <span className='text-muted-ink'>Tạm tính</span>
                    <span className='font-mono-spec'>
                      {itemsSubtotal.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-ink'>
                      Vận chuyển ({shippingMethod})
                    </span>
                    <span className='font-mono-spec'>
                      {shippingFee === 0
                        ? '0đ'
                        : `${shippingFee.toLocaleString('vi-VN')}đ`}
                    </span>
                  </div>
                </div>

                <Separator className='bg-ink' />

                <div className='flex items-baseline justify-between'>
                  <span className='font-semibold'>Tổng thanh toán</span>
                  <span className='font-mono-spec text-ink text-2xl font-semibold'>
                    {finalTotal.toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <Button
                  type='button'
                  size='lg'
                  disabled={isSubmitting || !selectedAddressId}
                  onClick={handlePlaceCodOrder}
                  className='font-display-sport w-full text-base'
                >
                  {isSubmitting
                    ? 'Đang xác nhận đơn...'
                    : 'Xác nhận đặt hàng COD'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </div>
  )
}
