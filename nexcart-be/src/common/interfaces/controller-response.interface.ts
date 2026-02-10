export interface ControllerResponse<T> {
  success?: boolean
  message: string
  data?: T
  errors?: any
}
