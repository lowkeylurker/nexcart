export interface ApiResponse<T = unknown> {
  status: number
  message: string | null
  data: T
  timestamp: string
  path: string
}

export interface ApiErrorResponse {
  status: number
  message: string | null
  timestamp: string
  path: string
  stack: string
}
