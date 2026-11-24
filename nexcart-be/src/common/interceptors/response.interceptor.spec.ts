import { CallHandler, ExecutionContext, HttpStatus } from '@nestjs/common'
import { firstValueFrom, of } from 'rxjs'

import { ResponseInterceptor } from '~/common/interceptors/response.interceptor'

describe('ResponseInterceptor', () => {
  const createContext = (statusCode = 200): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ url: '/test' }),
        getResponse: () => ({ statusCode })
      })
    }) as unknown as ExecutionContext

  const callWith = <T>(value: T): CallHandler<T> => ({
    handle: () => of(value)
  })

  it('wraps raw objects and arrays into standard data envelope', async () => {
    const interceptor = new ResponseInterceptor()
    const rawObj = await firstValueFrom(
      interceptor.intercept(createContext(200), callWith({ id: 1 }))
    )
    expect(rawObj).toMatchObject({
      status: 200,
      message: null,
      data: { id: 1 },
      path: '/test'
    })

    const rawArray = await firstValueFrom(
      interceptor.intercept(createContext(200), callWith([{ id: 1 }]))
    )
    expect(rawArray).toMatchObject({
      status: 200,
      message: null,
      data: [{ id: 1 }]
    })
  })

  it('preserves explicit { message, data } and message-only objects', async () => {
    const interceptor = new ResponseInterceptor()
    const wrapped = await firstValueFrom(
      interceptor.intercept(
        createContext(200),
        callWith({ message: 'ok', data: { name: 'Alice' } })
      )
    )
    expect(wrapped).toMatchObject({
      status: 200,
      message: 'ok',
      data: { name: 'Alice' }
    })

    const msgOnly = await firstValueFrom(
      interceptor.intercept(
        createContext(200),
        callWith({ message: 'Stock adjusted successfully' })
      )
    )
    expect(msgOnly).toMatchObject({
      status: 200,
      message: 'Stock adjusted successfully',
      data: undefined
    })
  })

  it('skips wrapping on 204 No Content', async () => {
    const interceptor = new ResponseInterceptor()
    const res = await firstValueFrom(
      interceptor.intercept(
        createContext(HttpStatus.NO_CONTENT),
        callWith(undefined)
      )
    )
    expect(res).toBeUndefined()
  })
})
