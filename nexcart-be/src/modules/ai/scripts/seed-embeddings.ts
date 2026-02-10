/**
 * Seed Embeddings Script
 * Indexes all products in the database with vector embeddings
 *
 * Usage: npx ts-node src/modules/ai/scripts/seed-embeddings.ts
 *
 * IMPORTANT: Uses 2-second delay between API calls to respect Gemini Free Tier rate limits
 */

/* eslint-disable no-console */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { PrismaClient } from '@prisma/client'
import * as dotenv from 'dotenv'

// Load environment variables
dotenv.config()

const prisma = new PrismaClient()

// Initialize Gemini
const apiKey = process.env.GEMINI_API_KEY
if (!apiKey) {
  console.error('❌ GEMINI_API_KEY not found in environment variables')
  process.exit(1)
}

const genAI = new GoogleGenerativeAI(apiKey)
const embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' })

/**
 * Sleep utility for rate limiting
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Generate embedding for text
 */
async function embedText(text: string): Promise<number[]> {
  const result = await embeddingModel.embedContent(text)
  return result.embedding.values
}

/**
 * Build content string for a product
 */
function buildProductContent(product: {
  name: string
  description: string
  category?: { name: string } | null
  brand?: { name: string } | null
  productVariants?: { name: string; price: number }[]
}): string {
  const parts: string[] = []

  // Name
  parts.push(`Tên sản phẩm: ${product.name}`)

  // Category & Brand
  if (product.category) {
    parts.push(`Danh mục: ${product.category.name}`)
  }
  if (product.brand) {
    parts.push(`Thương hiệu: ${product.brand.name}`)
  }

  // Price range from variants
  if (product.productVariants && product.productVariants.length > 0) {
    const prices = product.productVariants.map((v) => v.price)
    const minPrice = Math.min(...prices)
    const maxPrice = Math.max(...prices)

    if (minPrice === maxPrice) {
      parts.push(`Giá: ${minPrice.toLocaleString('vi-VN')}đ`)
    } else {
      parts.push(
        `Giá: ${minPrice.toLocaleString('vi-VN')}đ - ${maxPrice.toLocaleString('vi-VN')}đ`
      )
    }

    // Variant names
    const variantNames = product.productVariants.map((v) => v.name).join(', ')
    parts.push(`Phân loại: ${variantNames}`)
  }

  // Description (truncated)
  const description =
    product.description.length > 500
      ? product.description.substring(0, 500) + '...'
      : product.description
  parts.push(`Mô tả: ${description}`)

  return parts.join('. ')
}

/**
 * Main seeding function
 */
async function seedEmbeddings() {
  console.log('🚀 Starting product embedding seeding...\n')

  try {
    // Fetch all products with relations
    const products = await prisma.product.findMany({
      where: { isDeleted: false },
      include: {
        category: true,
        brand: true,
        productVariants: {
          select: { name: true, price: true }
        }
      },
      orderBy: { id: 'asc' }
    })

    console.log(`📦 Found ${products.length} products to process\n`)

    let processed = 0
    let errors = 0

    for (const product of products) {
      try {
        // Build content string
        const content = buildProductContent(product)

        // Generate embedding
        console.log(
          `⏳ [${processed + 1}/${products.length}] Embedding: ${product.name.substring(0, 50)}...`
        )
        const vector = await embedText(content)

        // Store embedding using raw SQL (for pgvector)
        const vectorString = `[${vector.join(',')}]`

        await prisma.$executeRaw`
          INSERT INTO product_embeddings (id, product_id, content, vector, created_at)
          VALUES (gen_random_uuid(), ${product.id}, ${content}, ${vectorString}::vector, NOW())
          ON CONFLICT (product_id)
          DO UPDATE SET
            content = ${content},
            vector = ${vectorString}::vector,
            created_at = NOW()
        `

        processed++
        console.log(
          `✅ [${processed}/${products.length}] Done: ${product.name.substring(0, 50)}`
        )

        // Rate limiting: 2 second delay between API calls (Gemini Free Tier)
        if (processed < products.length) {
          console.log('   ⏱️  Waiting 2 seconds (rate limit)...\n')
          await sleep(2000)
        }
      } catch (error) {
        errors++
        console.error(
          `❌ Error processing product ${product.id}: ${(error as Error).message}`
        )

        // Still wait to avoid rate limiting
        await sleep(2000)
      }
    }

    console.log('\n' + '='.repeat(50))
    console.log('📊 Seeding Summary:')
    console.log(`   ✅ Successfully processed: ${processed}`)
    console.log(`   ❌ Errors: ${errors}`)
    console.log(`   📦 Total products: ${products.length}`)
    console.log('='.repeat(50))
  } catch (error) {
    console.error('❌ Fatal error during seeding:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
seedEmbeddings()
  .then(() => {
    console.log('\n🎉 Embedding seeding completed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Embedding seeding failed:', error)
    process.exit(1)
  })
