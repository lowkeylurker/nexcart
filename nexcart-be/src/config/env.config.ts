import { z } from 'zod'

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'staging', 'dev'])
    .default('development'),

  DATABASE_URL: z.string().min(1),

  PORT: z.coerce.number().min(1).default(4000),

  // Clerk Configuration
  CLERK_SECRET_KEY: z.string().min(1),
  CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_WEBHOOK_SECRET: z.string().min(1).optional(),

  WHITELIST_DOMAINS: z.string().min(1),

  DATABASE_NAME: z.string().min(1),

  EMAIL_PASSWORD: z.string().min(1),
  EMAIL_USER: z.string().min(1),

  GOOGLE_CLIENT_ID: z.string().min(1),

  LOCAL_DEV_APP_HOST: z.string().min(1),
  LOCAL_DEV_APP_PORT: z.coerce.number().min(1),

  WEBSITE_DOMAIN_DEVELOPMENT: z.string().min(1),
  WEBSITE_DOMAIN_PRODUCTION: z.string().min(1),

  GHN_TOKEN_API: z.string().min(1),

  // MinIO Configuration
  MINIO_ENDPOINT: z.string().min(1).default('http://localhost:9000'),
  MINIO_ACCESS_KEY: z.string().min(1).default('minioadmin'),
  MINIO_SECRET_KEY: z.string().min(1).default('minioadmin'),
  MINIO_BUCKET: z.string().min(1).default('nexcart-public'),

  MOMO_RETURN_URL: z.string().min(1),
  MOMO_NOTIFY_URL: z.string().min(1),
  MOMO_PARTNER_CODE: z.string().min(1),
  MOMO_ACCESS_KEY: z.string().min(1),
  MOMO_SECRET_KEY: z.string().min(1),

  REDIS_HOST: z.string().min(1).default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().min(1).default(6379),
  REDIS_PASSWORD: z.string().optional(),

  // Legacy JWT configuration (for backward compatibility with auth module)
  ACCESS_TOKEN_SECRET_SIGNATURE: z.string().min(1).optional(),
  ACCESS_TOKEN_LIFE: z.string().default('1h'),
  REFRESH_TOKEN_SECRET_SIGNATURE: z.string().min(1).optional(),
  REFRESH_TOKEN_LIFE: z.string().default('7d')
})

export type EnvConfig = z.infer<typeof envSchema>
