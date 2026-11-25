import Cookies from 'js-cookie'

import envConfig from '@/config'

type CustomOptions = RequestInit & {
  baseUrl?: string | undefined
}

type RequestBodyType = Record<string, unknown> | FormData | unknown[]

type ClerkTokenGetter = () => Promise<string | null>
let clerkTokenGetter: ClerkTokenGetter | null = null

export function registerBuyerTokenGetter(getter: ClerkTokenGetter) {
  clerkTokenGetter = getter
}

export class HttpError extends Error {
  status: number
  message: string
  constructor(apiResponse: ApiResponse) {
    super('Http Error')
    this.status = apiResponse.status
    this.message = apiResponse.message
  }
}

export interface ApiResponse<T = unknown> {
  status: number
  message: string
  data: T
  timestamp: string
  path: string
}

const request = async <T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
  url: string,
  options?: CustomOptions,
  requestBody?: RequestBodyType
) => {
  let body: string | FormData | undefined = undefined
  const baseHeaders: Record<string, string> = {}

  if (requestBody instanceof FormData) {
    body = requestBody
    // Don't set Content-Type for FormData, let browser set it with boundary
  } else if (requestBody) {
    body = JSON.stringify(requestBody)
    baseHeaders['Content-Type'] = 'application/json'
  }

  // Resolve Clerk token via registered getter when sending requests to our API
  const isExternalUrl =
    options?.baseUrl !== undefined &&
    options.baseUrl !== envConfig.NEXT_PUBLIC_API_ENDPOINT

  let accessToken =
    typeof window !== 'undefined' ? Cookies.get('access_token') : undefined
  if (!accessToken && !isExternalUrl && clerkTokenGetter) {
    try {
      accessToken = (await clerkTokenGetter()) ?? undefined
    } catch {
      accessToken = undefined
    }
  }

  const sessionId =
    typeof window !== 'undefined' ? Cookies.get('session_id') : undefined

  if (accessToken && !isExternalUrl) {
    baseHeaders['Authorization'] = `Bearer ${accessToken}`
  }

  if (sessionId && !isExternalUrl) {
    baseHeaders['X-Session-ID'] = sessionId
  }

  const baseUrl =
    options?.baseUrl === undefined
      ? envConfig.NEXT_PUBLIC_API_ENDPOINT
      : options.baseUrl

  const fullUrl = url.startsWith('/') ? `${baseUrl}${url}` : `${baseUrl}/${url}`

  const fetchOptions: RequestInit = {
    ...options,
    method,
    headers: { ...baseHeaders, ...options?.headers },
    credentials: options?.credentials || 'include'
  }

  if (body && method !== 'GET' && method !== 'DELETE') {
    fetchOptions.body = body
  }

  const res = await fetch(fullUrl, fetchOptions)

  const apiResponse: ApiResponse<T> = await res.json()

  // Token refresh is now handled by Clerk, not needed here

  if (!res.ok) throw new HttpError(apiResponse)

  return apiResponse
}

const http = {
  get<T>(url: string, options?: Omit<CustomOptions, 'body'> | undefined) {
    return request<T>('GET', url, options)
  },
  post<T>(
    url: string,
    body: RequestBodyType,
    options?: Omit<CustomOptions, 'body'> | undefined
  ) {
    return request<T>('POST', url, options, body)
  },
  put<T>(
    url: string,
    body: RequestBodyType,
    options?: Omit<CustomOptions, 'body'> | undefined
  ) {
    return request<T>('PUT', url, options, body)
  },
  delete<T>(url: string, options?: Omit<CustomOptions, 'body'> | undefined) {
    return request<T>('DELETE', url, options)
  },
  patch<T>(
    url: string,
    body: RequestBodyType,
    options?: Omit<CustomOptions, 'body'> | undefined
  ) {
    return request<T>('PATCH', url, options, body)
  }
}

export default http
