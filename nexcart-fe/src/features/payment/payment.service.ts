import http from '@/lib/http'

export interface InitializePaymentPayload {
  orderId: string
  amount: number
  method: 'COD' | 'STRIPE' | 'MOMO'
  currency?: string
}

export const initializePaymentApi = async (
  payload: InitializePaymentPayload,
  idempotencyKey?: string,
  token?: string
) => {
  const response = await http.post<{ paymentId: string }>(
    '/payments/init',
    { ...payload },
    {
      credentials: 'include',
      headers: {
        ...(idempotencyKey ? { 'x-idempotency-key': idempotencyKey } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    }
  )
  return response.data
}
