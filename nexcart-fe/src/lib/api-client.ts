'use client'

import { useAuth } from '@/providers/AuthProvider'
import envConfig from '@/config'

export interface ApiResponse<T = unknown> {
  status: number
  message: string
  data: T
  timestamp: string
  path: string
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

type RequestOptions = {
  body?: unknown
  params?: Record<string, string>
  headers?: Record<string, string>
}

const BASE_URL = envConfig.NEXT_PUBLIC_API_ENDPOINT

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  endpoint: string,
  token?: string | null,
  options?: RequestOptions
): Promise<T> {
  const url = new URL(`${BASE_URL}${endpoint}`)
  if (options?.params) {
    Object.entries(options.params).forEach(([k, v]) =>
      url.searchParams.append(k, v)
    )
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options?.headers
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: options?.body ? JSON.stringify(options.body) : undefined,
    credentials: 'include'
  })

  const json: ApiResponse<T> = await res.json()

  if (!res.ok) {
    throw new HttpError(json)
  }

  return json.data
}

/**
 * Hook-based API client that automatically attaches Clerk token
 * Usage: const api = useApiClient(); api.get('/products')
 */
export function useApiClient() {
  const { getToken } = useAuth()

  const makeRequest = async <T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    endpoint: string,
    options?: RequestOptions
  ): Promise<T> => {
    const token = await getToken()
    return request<T>(method, endpoint, token, options)
  }

  return {
    get: <T>(endpoint: string, options?: Omit<RequestOptions, 'body'>) =>
      makeRequest<T>('GET', endpoint, options),
    post: <T>(endpoint: string, body: unknown, options?: RequestOptions) =>
      makeRequest<T>('POST', endpoint, { ...options, body }),
    put: <T>(endpoint: string, body: unknown, options?: RequestOptions) =>
      makeRequest<T>('PUT', endpoint, { ...options, body }),
    patch: <T>(endpoint: string, body: unknown, options?: RequestOptions) =>
      makeRequest<T>('PATCH', endpoint, { ...options, body }),
    delete: <T>(endpoint: string, options?: Omit<RequestOptions, 'body'>) =>
      makeRequest<T>('DELETE', endpoint, options)
  }
}

/**
 * Server-side API client for use in Server Components and Route Handlers
 * Usage: const data = await serverApiClient.get('/products', token)
 */
export const serverApiClient = {
  get: <T>(
    endpoint: string,
    token?: string | null,
    options?: Omit<RequestOptions, 'body'>
  ) => request<T>('GET', endpoint, token, options),
  post: <T>(endpoint: string, body: unknown, token?: string | null) =>
    request<T>('POST', endpoint, token, { body }),
  put: <T>(endpoint: string, body: unknown, token?: string | null) =>
    request<T>('PUT', endpoint, token, { body }),
  patch: <T>(endpoint: string, body: unknown, token?: string | null) =>
    request<T>('PATCH', endpoint, token, { body }),
  delete: <T>(endpoint: string, token?: string | null) =>
    request<T>('DELETE', endpoint, token)
}
