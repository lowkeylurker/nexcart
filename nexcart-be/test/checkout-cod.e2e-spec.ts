import {
  INestApplication,
  UnauthorizedException,
  ValidationPipe
} from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { Role } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { type Server } from 'node:http'
import { PrismaService } from 'prisma/prisma.service'
import request, { type Response } from 'supertest'

import { ClerkIdentityService } from '~/modules/iam/infrastructure/services/clerk-identity.service'
import { PaymentCompletedEvent } from '~/modules/payment/domain/events/payment-completed.event'
import { PaymentRefundedEvent } from '~/modules/payment/domain/events/payment-refunded.event'
import { PaymentEventsOrderHandler } from '~/modules/sales/application/events/payment-events-order.handler'
import { OrderService } from '~/modules/sales/order.service'

type Identity = {
  clerkId: string
  userId: string
  buyerId?: string
  role: Role
}
type PlacedOrder = { id: string; orderCode: string; finalPrice: number }
type BuyerFixture = Awaited<ReturnType<typeof createBuyer>>
type VariantFixture = Awaited<ReturnType<typeof createVariant>>

let app: INestApplication
let db: PrismaService
const identities = new Map<string, Identity>()
let admin: string

const api = () => request(app.getHttpServer() as Server)

function envelope<T = unknown>(response: Response) {
  return response.body as { data: T; message: string | null }
}

async function createBuyer() {
  const clerkId = `checkout-e2e-${randomUUID()}`
  const user = await db.user.create({
    data: { clerkId, email: `${clerkId}@example.test` }
  })
  const buyer = await db.buyer.create({ data: { userId: user.id } })
  const address = await db.address.create({
    data: {
      buyerId: buyer.id,
      address: 'Checkout test address',
      provinceId: 202,
      districtId: 1442,
      wardCode: '20101',
      isDefault: true
    }
  })
  const cart = await db.cart.create({ data: { buyerId: buyer.id } })
  identities.set(clerkId, {
    clerkId,
    userId: user.id,
    buyerId: buyer.id,
    role: user.role
  })
  return { clerkId, user, buyer, address, cart }
}

async function createVariant(quantity = 10, price = 200_000) {
  const slug = `checkout-e2e-${randomUUID()}`
  const product = await db.product.create({
    data: {
      name: 'Checkout Test Racket',
      description: 'E2E fixture',
      sku: slug,
      thumbnailUrl: '/test.jpg',
      rating: 0,
      sold: 0,
      slug,
      brand: { create: { name: 'E2E Brand', slug } },
      category: { create: { name: 'E2E Category', isLeaf: true, slug } },
      productVariants: {
        create: {
          sku: `${slug}-SKU`,
          name: '4U-G5',
          discount: 0,
          price,
          weight: 83,
          length: 68,
          width: 24,
          height: 4,
          imageUrl: '/test.jpg'
        }
      }
    },
    include: { productVariants: true }
  })
  const [variant] = product.productVariants
  await db.inventoryItem.create({
    data: { productId: String(product.id), sku: variant.sku, quantity }
  })
  return variant
}

function place(
  buyer: BuyerFixture,
  data: Record<string, unknown>,
  key?: string
) {
  const call = api()
    .post('/orders/place')
    .set('Authorization', `Bearer ${buyer.clerkId}`)
  if (key) call.set('Idempotency-Key', key)
  return call.send({ buyerAddressId: buyer.address.id, ...data })
}

function direct(
  buyer: BuyerFixture,
  variant: VariantFixture,
  key = randomUUID()
) {
  return place(buyer, { directItems: [{ sku: variant.sku, quantity: 1 }] }, key)
}

function initialize(buyer: BuyerFixture, order: PlacedOrder) {
  return api()
    .post('/payments/init')
    .set('Authorization', `Bearer ${buyer.clerkId}`)
    .send({
      orderId: String(order.id),
      amount: order.finalPrice,
      method: 'COD',
      currency: 'VND'
    })
}

function transition(order: PlacedOrder, status: string, token = admin) {
  return api()
    .patch(`/orders/${order.id}/status`)
    .set('Authorization', `Bearer ${token}`)
    .send({ status })
}

function receipt(order: PlacedOrder, buyer: BuyerFixture) {
  return api()
    .get(`/orders/${order.orderCode}`)
    .set('Authorization', `Bearer ${buyer.clerkId}`)
}

function audit(order: PlacedOrder) {
  return db.paymentTransaction
    .findMany({
      where: { payment: { orderId: Number(order.id) } },
      orderBy: { id: 'asc' },
      select: { status: true }
    })
    .then((entries) => entries.map((entry) => entry.status))
}

async function stock(variant: VariantFixture) {
  const inventory = await db.inventoryItem.findUniqueOrThrow({
    where: { sku: variant.sku },
    include: { stockTransactions: true }
  })
  return {
    quantity: inventory.quantity,
    reserved: inventory.reserved,
    ledger: inventory.stockTransactions.map((entry) => entry.type).sort()
  }
}

async function connectNotifications(token: string) {
  const url = new URL('/socket.io/?EIO=4&transport=polling', await app.getUrl())
  const requestOptions = { signal: AbortSignal.timeout(6000) }
  const handshake = await fetch(url, requestOptions).then((response) =>
    response.text()
  )
  const { sid } = JSON.parse(handshake.slice(1)) as { sid: string }
  url.searchParams.set('sid', sid)
  const send = (body: string) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=UTF-8' },
      body,
      signal: AbortSignal.timeout(6000)
    }).then((response) => response.text())
  const poll = (timeout: number) =>
    fetch(url, {
      signal: AbortSignal.timeout(timeout)
    }).then((response) => response.text())

  await send(`40/notifications,${JSON.stringify({ token })}`)
  expect(await poll(6000)).toContain('40/notifications,')
  return { poll, close: () => send('1') }
}

beforeAll(async () => {
  const database = process.env.CHECKOUT_E2E_DATABASE_URL
  const redisPort = process.env.CHECKOUT_E2E_REDIS_PORT
  if (!database || !new URL(database).pathname.endsWith('_e2e') || !redisPort) {
    throw new Error(
      'Set CHECKOUT_E2E_DATABASE_URL to a migrated, disposable *_e2e database and CHECKOUT_E2E_REDIS_PORT to a dedicated local Redis port.'
    )
  }

  // The real app validates deployment settings. Only identity verification is
  // replaced, so lifecycle tests exercise controllers, role guards and queues.
  Object.assign(process.env, {
    NODE_ENV: 'development',
    DATABASE_URL: database,
    DATABASE_NAME: 'checkout_e2e',
    CLERK_SECRET_KEY: 'sk_test_checkout_e2e',
    CLERK_PUBLISHABLE_KEY: 'pk_test_checkout_e2e',
    WHITELIST_DOMAINS: 'http://localhost',
    EMAIL_PASSWORD: 'checkout_e2e',
    EMAIL_USER: 'checkout@example.test',
    GOOGLE_CLIENT_ID: 'checkout_e2e',
    LOCAL_DEV_APP_HOST: 'localhost',
    LOCAL_DEV_APP_PORT: '3001',
    WEBSITE_DOMAIN_DEVELOPMENT: 'http://localhost',
    WEBSITE_DOMAIN_PRODUCTION: 'https://example.test',
    GHN_TOKEN_API: 'checkout_e2e',
    MOMO_RETURN_URL: 'http://localhost/return',
    MOMO_NOTIFY_URL: 'http://localhost/notify',
    MOMO_PARTNER_CODE: 'checkout_e2e',
    MOMO_ACCESS_KEY: 'checkout_e2e',
    MOMO_SECRET_KEY: 'checkout_e2e',
    REDIS_HOST: '127.0.0.1',
    REDIS_PORT: redisPort,
    REDIS_PASSWORD: ''
  })

  const { AppModule } = await import('~/app.module')
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ClerkIdentityService)
    .useValue({
      verifyAndResolveUser(token: string) {
        const identity = identities.get(token)
        if (!identity) throw new UnauthorizedException()
        return Promise.resolve(identity)
      }
    })
    .compile()

  app = module.createNestApplication({ logger: false })
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }))
  await app.listen(0, '127.0.0.1')
  db = module.get(PrismaService)
  await db.shop.create({ data: { name: 'Checkout E2E Store', phone: '000' } })
  admin = `checkout-e2e-admin-${randomUUID()}`
  const administrator = await db.user.create({
    data: { clerkId: admin, email: `${admin}@example.test`, role: Role.ADMIN }
  })
  identities.set(admin, {
    clerkId: admin,
    userId: administrator.id,
    role: Role.ADMIN
  })
})

afterAll(async () => {
  await app?.close()
})

it('consumes a whole cart, replays it and settles COD exactly once', async () => {
  const buyer = await createBuyer()
  const anotherBuyer = await createBuyer()
  const variant = await createVariant()
  await db.cartItem.create({
    data: { cartId: buyer.cart.id, productVariantId: variant.id, quantity: 2 }
  })
  const key = randomUUID()
  const payload = {
    cartId: String(buyer.cart.id),
    selectedSkus: [variant.sku],
    shippingMethod: 'GHTK',
    shippingFee: 1,
    note: 'Deliver to reception'
  }

  await place(buyer, { ...payload, cartId: `${buyer.cart.id}invalid` }).expect(
    400
  )
  await place(buyer, { ...payload, cartId: '' }).expect(400)

  const responses = await Promise.all([
    place(buyer, payload, key),
    place(buyer, payload, key)
  ])
  const order = envelope<PlacedOrder>(responses[0]).data
  expect(responses.map((response) => response.status)).toEqual([201, 201])
  expect(envelope<PlacedOrder>(responses[1]).data.id).toBe(order.id)
  expect(order.finalPrice).toBe(425_000)
  expect(await db.cartItem.count({ where: { cartId: buyer.cart.id } })).toBe(0)
  expect(await stock(variant)).toEqual({
    quantity: 10,
    reserved: 2,
    ledger: ['RESERVED']
  })
  await place(buyer, { ...payload, note: 'changed' }, key).expect(409)
  await place(buyer, { ...payload, idempotencyKey: 'other' }, key).expect(400)
  await place(anotherBuyer, { cartId: String(buyer.cart.id) }).expect(401)
  await receipt(order, anotherBuyer).expect(403)
  await initialize(anotherBuyer, order).expect(403)
  await transition(order, 'CANCELLED', buyer.clerkId).expect(403)
  await transition(order, 'CONFIRMED').expect(409)
  expect(envelope(await receipt(order, buyer).expect(200)).data).toMatchObject({
    codInitialized: false,
    shippingFee: 25_000,
    shippingMethod: 'GHTK',
    note: payload.note
  })

  const sockets = await Promise.all([
    connectNotifications(buyer.clerkId),
    connectNotifications(anotherBuyer.clerkId)
  ])
  try {
    const initializations = await Promise.all([
      initialize(buyer, order),
      initialize(buyer, order)
    ])
    expect(initializations.map((response) => response.status)).toEqual([
      201, 201
    ])
    expect(
      envelope<{ paymentId: string }>(initializations[0]).data.paymentId
    ).toBe(envelope<{ paymentId: string }>(initializations[1]).data.paymentId)

    const message = await sockets[0].poll(6000)
    expect(message).toContain('server:new_notification')
    expect(message).toContain(order.orderCode)
    await expect(sockets[1].poll(200)).rejects.toThrow()
    expect(
      await db.notification.count({ where: { userId: buyer.user.id } })
    ).toBe(1)
    expect(await audit(order)).toEqual(['PENDING'])
  } finally {
    await Promise.all(sockets.map((socket) => socket.close()))
  }

  await transition(order, 'SHIPPING').expect(409)
  await transition(order, 'CONFIRMED').expect(200)
  await transition(order, 'SHIPPING').expect(200)
  expect(envelope(await receipt(order, buyer).expect(200)).data).toMatchObject({
    codInitialized: true,
    paymentStatus: 'UNPAID'
  })
  const history = await api()
    .get('/orders/user/me')
    .set('Authorization', `Bearer ${buyer.clerkId}`)
    .expect(200)
  expect(envelope<unknown[]>(history).data[0]).toMatchObject({
    status: 'SHIPPING',
    paymentStatus: 'UNPAID'
  })

  const completed = await Promise.all([
    transition(order, 'SUCCESS'),
    transition(order, 'SUCCESS')
  ])
  expect(completed.map((response) => response.status)).toEqual([200, 200])
  expect(envelope(completed[1]).data).toEqual(envelope(completed[0]).data)
  await transition(order, 'CANCELLED').expect(409)
  await initialize(buyer, order).expect(201)
  expect(await audit(order)).toEqual(['PENDING', 'COMPLETED'])
  expect(await stock(variant)).toEqual({
    quantity: 8,
    reserved: 0,
    ledger: ['RESERVED', 'SOLD']
  })
  const payment = await db.payment.findUnique({
    where: { orderId: Number(order.id) }
  })
  expect(payment?.status).toBe('COMPLETED')
  expect(payment?.paidAt).toBeInstanceOf(Date)
})

it('allows independent buyer keys and only one buyer to reserve the last SKU', async () => {
  const buyers = await Promise.all([createBuyer(), createBuyer()])
  const limited = await createVariant(1)
  const attempts = await Promise.all(
    buyers.map((buyer) => direct(buyer, limited))
  )
  expect(attempts.map((response) => response.status).sort()).toEqual([201, 400])
  expect(await stock(limited)).toEqual({
    quantity: 1,
    reserved: 1,
    ledger: ['RESERVED']
  })

  const available = await createVariant()
  const sharedKey = randomUUID()
  const orders = await Promise.all(
    buyers.map((buyer) => direct(buyer, available, sharedKey))
  )
  expect(orders.map((response) => response.status)).toEqual([201, 201])
  expect(envelope<PlacedOrder>(orders[0]).data.id).not.toBe(
    envelope<PlacedOrder>(orders[1]).data.id
  )
  expect(await db.order.count({ where: { idempotencyKey: sharedKey } })).toBe(2)
})

it('serializes competing cart checkouts with different keys and preserves later cart mutations', async () => {
  const buyer = await createBuyer()
  const variant = await createVariant()
  const kept = await createVariant()
  await db.cartItem.createMany({
    data: [variant.id, kept.id].map((id) => ({
      cartId: buyer.cart.id,
      productVariantId: id,
      quantity: 1
    }))
  })
  const payload = { cartId: String(buyer.cart.id), selectedSkus: [variant.sku] }
  const attempts = await Promise.all([
    place(buyer, payload, randomUUID()),
    place(buyer, payload, randomUUID()),
    api()
      .put(`/cart/${buyer.cart.id}/items/${kept.sku}`)
      .set('Authorization', `Bearer ${buyer.clerkId}`)
      .send({ quantity: 2 })
  ])
  expect(
    attempts
      .slice(0, 2)
      .map((response) => response.status)
      .sort()
  ).toEqual([201, 400])
  expect(attempts[2].status).toBe(200)
  expect(
    await db.cartItem.findMany({ where: { cartId: buyer.cart.id } })
  ).toMatchObject([{ productVariantId: kept.id, quantity: 2 }])
  expect(await stock(variant)).toEqual({
    quantity: 10,
    reserved: 1,
    ledger: ['RESERVED']
  })
})

it('rolls back every reservation and order write if cart consumption fails', async () => {
  const buyer = await createBuyer()
  const variants = await Promise.all([createVariant(), createVariant()])
  await db.cartItem.createMany({
    data: variants.map((variant) => ({
      cartId: buyer.cart.id,
      productVariantId: variant.id,
      quantity: 1
    }))
  })
  const functionName = `checkout_fail_cart_${buyer.cart.id}`
  await db.$executeRawUnsafe(`
    CREATE FUNCTION ${functionName}() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF OLD.cart_id = ${buyer.cart.id} THEN RAISE EXCEPTION 'checkout test rollback'; END IF;
      RETURN OLD;
    END;
    $$`)
  try {
    await db.$executeRawUnsafe(
      `CREATE TRIGGER ${functionName} BEFORE DELETE ON cart_items FOR EACH ROW EXECUTE FUNCTION ${functionName}()`
    )
    await place(buyer, { cartId: String(buyer.cart.id) }).expect(500)
    expect(await db.order.count({ where: { buyerId: buyer.buyer.id } })).toBe(0)
    expect(await db.cartItem.count({ where: { cartId: buyer.cart.id } })).toBe(
      2
    )
    for (const variant of variants) {
      expect(await stock(variant)).toEqual({
        quantity: 10,
        reserved: 0,
        ledger: []
      })
    }
  } finally {
    await db.$executeRawUnsafe(
      `DROP TRIGGER IF EXISTS ${functionName} ON cart_items`
    )
    await db.$executeRawUnsafe(`DROP FUNCTION ${functionName}()`)
  }
})

it('releases a failed or cancelled reservation once and rolls back a multi-SKU settlement failure', async () => {
  const buyer = await createBuyer()
  const variants = (await Promise.all([createVariant(), createVariant()])).sort(
    (a, b) => a.sku.localeCompare(b.sku)
  )
  const order = envelope<PlacedOrder>(
    await place(buyer, {
      directItems: variants.map((variant) => ({
        sku: variant.sku,
        quantity: 1
      }))
    }).expect(201)
  ).data
  await initialize(buyer, order).expect(201)
  await transition(order, 'CONFIRMED').expect(200)
  await transition(order, 'SHIPPING').expect(200)

  // Simulate incorrect existing stock to make the second optimistic mutation
  // reject after the first SKU has already been changed in the transaction.
  await db.inventoryItem.update({
    where: { sku: variants[1].sku },
    data: { reserved: 0 }
  })
  await transition(order, 'SUCCESS').expect(500)
  expect(
    await db.order.findUnique({ where: { id: Number(order.id) } })
  ).toMatchObject({ status: 'SHIPPING' })
  expect(await audit(order)).toEqual(['PENDING'])
  expect(await stock(variants[0])).toEqual({
    quantity: 10,
    reserved: 1,
    ledger: ['RESERVED']
  })

  await db.inventoryItem.update({
    where: { sku: variants[1].sku },
    data: { reserved: 1 }
  })
  await transition(order, 'FAIL').expect(200)
  await transition(order, 'FAIL').expect(200)
  await transition(order, 'CONFIRMED').expect(409)
  expect(await audit(order)).toEqual(['PENDING', 'FAILED'])
  for (const variant of variants) {
    expect(await stock(variant)).toEqual({
      quantity: 10,
      reserved: 0,
      ledger: ['RELEASED', 'RESERVED']
    })
  }

  const cancelled = envelope<PlacedOrder>(
    await direct(buyer, variants[0]).expect(201)
  ).data
  const initializedThenCancelled = envelope<PlacedOrder>(
    await direct(buyer, variants[1]).expect(201)
  ).data
  await initialize(buyer, initializedThenCancelled).expect(201)
  await transition(initializedThenCancelled, 'CANCELLED').expect(200)
  await transition(cancelled, 'CANCELLED').expect(200)
  await transition(cancelled, 'CANCELLED').expect(200)
  await initialize(buyer, cancelled).expect(409)
  expect(await audit(cancelled)).toEqual([])
  expect(await audit(initializedThenCancelled)).toEqual(['PENDING', 'FAILED'])
  expect((await stock(variants[0])).reserved).toBe(0)
})

it('expires abandoned COD while preserving a payment initialized before the cutoff', async () => {
  const buyer = await createBuyer()
  const variant = await createVariant()
  const expired = envelope<PlacedOrder>(
    await direct(buyer, variant).expect(201)
  ).data
  const initialized = envelope<PlacedOrder>(
    await direct(buyer, variant).expect(201)
  ).data
  await initialize(buyer, initialized).expect(201)
  const ids = [Number(expired.id), Number(initialized.id)]
  await db.order.updateMany({
    where: { id: { in: ids } },
    data: { codInitExpiresAt: new Date() }
  })
  const service = app.get(OrderService)
  const [init] = await Promise.all([
    initialize(buyer, expired),
    service.expireCodReservations()
  ])
  expect(init.status).toBe(409)
  expect(envelope(init).message).toBe('COD_INIT_EXPIRED')
  await service.expireCodReservations()
  expect(await stock(variant)).toEqual({
    quantity: 10,
    reserved: 1,
    ledger: ['RELEASED', 'RESERVED', 'RESERVED']
  })
  expect(await audit(expired)).toEqual([])
  expect(await audit(initialized)).toEqual(['PENDING'])
  expect(
    await db.order.findUnique({ where: { id: Number(expired.id) } })
  ).toMatchObject({ status: 'CANCELLED' })
  await initialize(buyer, initialized).expect(201)
})

it('reads legacy orders and sends unsafe legacy COD actions to reconciliation', async () => {
  const buyer = await createBuyer()
  const shop = await db.shop.findFirstOrThrow({ orderBy: { id: 'asc' } })
  const legacy = await db.order.create({
    data: {
      buyerId: buyer.buyer.id,
      buyerAddressId: buyer.address.id,
      shopId: shop.id,
      orderCode: `legacy-cod-${randomUUID()}`,
      idempotencyKey: ` legacy-${randomUUID()} `,
      finalPrice: 50_000,
      shippingFee: 25_000,
      shippingMethod: 'GHTK'
    }
  })
  const order = { ...legacy, id: String(legacy.id) }
  const result = await receipt(order, buyer).expect(200)
  expect(envelope(result).data).toMatchObject({
    finalPrice: 50_000,
    shippingFee: 25_000
  })
  await initialize(buyer, order).expect(409)
  await place(buyer, { idempotencyKey: legacy.idempotencyKey }).expect(409)
  await transition(order, 'PENDING').expect(409)
  await transition(order, 'CANCELLED').expect(409)
  expect(await db.order.findUnique({ where: { id: legacy.id } })).toMatchObject(
    {
      status: 'PENDING',
      codInitExpiresAt: null
    }
  )
})

it('serializes initializing COD against admin cancellation', async () => {
  const buyer = await createBuyer()
  const variant = await createVariant()
  const order = envelope<PlacedOrder>(
    await direct(buyer, variant).expect(201)
  ).data

  const [init, cancel] = await Promise.all([
    initialize(buyer, order),
    transition(order, 'CANCELLED')
  ])
  expect(cancel.status).toBe(200)
  expect([201, 409]).toContain(init.status)
  expect(await audit(order)).toEqual(
    init.status === 201 ? ['PENDING', 'FAILED'] : []
  )
  expect(await stock(variant)).toEqual({
    quantity: 10,
    reserved: 0,
    ledger: ['RELEASED', 'RESERVED']
  })
})

it('preserves fulfillment side effects when a legacy online provider has saved its payment status', async () => {
  const buyer = await createBuyer()
  const variant = await createVariant()
  const shop = await db.shop.findFirstOrThrow({ orderBy: { id: 'asc' } })
  const order = await db.order.create({
    data: {
      buyerId: buyer.buyer.id,
      buyerAddressId: buyer.address.id,
      shopId: shop.id,
      orderCode: `legacy-online-${randomUUID()}`,
      finalPrice: 200_000,
      shippingMethod: 'GHTK',
      orderItems: {
        create: {
          priceAtPurchase: 200_000,
          quantity: 1,
          productVariantId: variant.id
        }
      },
      payment: {
        create: { method: 'STRIPE', status: 'COMPLETED', amount: 200_000 }
      }
    },
    include: { payment: true }
  })
  await db.inventoryItem.update({
    where: { sku: variant.sku },
    data: { reserved: 1 }
  })
  const paymentId = order.payment!.id
  const handler = app.get(PaymentEventsOrderHandler)
  await handler.handle(
    new PaymentCompletedEvent(
      String(paymentId),
      String(order.id),
      buyer.user.id,
      order.finalPrice,
      'VND',
      new Date()
    )
  )
  expect(await stock(variant)).toEqual({
    quantity: 9,
    reserved: 0,
    ledger: ['SOLD']
  })
  expect(await db.order.findUnique({ where: { id: order.id } })).toMatchObject({
    status: 'CONFIRMED'
  })

  await db.payment.update({
    where: { id: paymentId },
    data: { status: 'REFUNDED' }
  })
  await handler.handle(
    new PaymentRefundedEvent(
      String(paymentId),
      String(order.id),
      order.finalPrice,
      new Date()
    )
  )
  expect(await db.order.findUnique({ where: { id: order.id } })).toMatchObject({
    status: 'CANCELLED'
  })
  expect(
    envelope(
      await receipt({ ...order, id: String(order.id) }, buyer).expect(200)
    ).data
  ).toMatchObject({ paymentStatus: 'REFUNDED' })
})

it('rechecks the COD cutoff after waiting on the order row', async () => {
  const buyer = await createBuyer()
  const variant = await createVariant()
  const order = envelope<PlacedOrder>(
    await direct(buyer, variant).expect(201)
  ).data
  const orderId = Number(order.id)
  const cutoff = new Date(Date.now() + 1200)
  await db.order.update({
    where: { id: orderId },
    data: { codInitExpiresAt: cutoff }
  })

  let initialization: Promise<Response> | undefined
  let sweep: Promise<void> | undefined
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${orderId} FOR UPDATE`
    initialization = initialize(buyer, order).then((response) => response)

    let blocked = false
    while (!blocked && Date.now() < cutoff.getTime()) {
      const [result] = await tx.$queryRaw<Array<{ blocked: boolean }>>`
        SELECT EXISTS (
          SELECT 1 FROM pg_stat_activity
          WHERE pg_backend_pid() = ANY(pg_blocking_pids(pid))
        ) AS blocked
      `
      blocked = result.blocked
      if (!blocked) await new Promise((resolve) => setTimeout(resolve, 10))
    }
    expect(blocked).toBe(true)

    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, cutoff.getTime() - Date.now() + 1))
    )
    sweep = app.get(OrderService).expireCodReservations()
  })

  const [response] = await Promise.all([initialization!, sweep!])
  expect(response.status).toBe(409)
  expect(envelope(response).message).toBe('COD_INIT_EXPIRED')
  expect(await audit(order)).toEqual([])
  expect(await stock(variant)).toEqual({
    quantity: 10,
    reserved: 0,
    ledger: ['RELEASED', 'RESERVED']
  })
})
