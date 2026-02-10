/* eslint-disable @typescript-eslint/no-misused-promises */
/* eslint-disable no-console */
import { PrismaClient, Role, ShopStatus } from '@prisma/client'

const prisma = new PrismaClient()

// Helper to generate unique slugs
const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

// Helper to generate random number in range
const randomInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min

// Helper to generate random float with 1 decimal
const randomRating = (): number => Math.round((Math.random() * 2 + 3) * 10) / 10 // 3.0 - 5.0

// Helper to pick random item from array
const randomPick = <T>(arr: T[]): T =>
  arr[Math.floor(Math.random() * arr.length)]

// =====================
// SEED DATA DEFINITIONS
// =====================

const SELLERS_DATA = [
  {
    name: 'TechWorld Electronics',
    description: 'Premium electronics and gadgets retailer',
    socialPrefix: 'techworld'
  },
  {
    name: 'Fashion Forward',
    description: 'Trendy clothing and accessories',
    socialPrefix: 'fashionforward'
  },
  {
    name: 'Home & Living Co',
    description: 'Quality furniture and home decor',
    socialPrefix: 'homeliving'
  },
  {
    name: 'Sports Galaxy',
    description: 'Athletic gear and sportswear',
    socialPrefix: 'sportsgalaxy'
  },
  {
    name: 'Beauty Essentials',
    description: 'Skincare and beauty products',
    socialPrefix: 'beautyessentials'
  },
  {
    name: 'Gourmet Kitchen',
    description: 'Kitchen appliances and cookware',
    socialPrefix: 'gourmetkitchen'
  },
  {
    name: 'Book Haven',
    description: 'Books and stationery supplies',
    socialPrefix: 'bookhaven'
  },
  {
    name: 'Toy Kingdom',
    description: 'Toys and games for all ages',
    socialPrefix: 'toykingdom'
  },
  {
    name: 'Garden Paradise',
    description: 'Plants, tools and outdoor decor',
    socialPrefix: 'gardenparadise'
  },
  {
    name: 'Pet Supplies Plus',
    description: 'Everything for your furry friends',
    socialPrefix: 'petsuppliesplus'
  }
]

const BRANDS_DATA = [
  // Electronics
  { name: 'Apple', slug: 'apple' },
  { name: 'Samsung', slug: 'samsung' },
  { name: 'Sony', slug: 'sony' },
  { name: 'LG', slug: 'lg' },
  { name: 'Dell', slug: 'dell' },
  { name: 'HP', slug: 'hp' },
  { name: 'Lenovo', slug: 'lenovo' },
  { name: 'Asus', slug: 'asus' },
  { name: 'Xiaomi', slug: 'xiaomi' },
  { name: 'Bose', slug: 'bose' },
  // Fashion
  { name: 'Nike', slug: 'nike' },
  { name: 'Adidas', slug: 'adidas' },
  { name: 'Puma', slug: 'puma' },
  { name: 'Zara', slug: 'zara' },
  { name: 'H&M', slug: 'h-m' },
  { name: 'Uniqlo', slug: 'uniqlo' },
  { name: 'Levis', slug: 'levis' },
  { name: 'Calvin Klein', slug: 'calvin-klein' },
  // Home & Living
  { name: 'IKEA', slug: 'ikea' },
  { name: 'Ashley Furniture', slug: 'ashley-furniture' },
  { name: 'Pottery Barn', slug: 'pottery-barn' },
  // Beauty
  { name: 'LOreal', slug: 'loreal' },
  { name: 'Maybelline', slug: 'maybelline' },
  { name: 'The Ordinary', slug: 'the-ordinary' },
  { name: 'Cetaphil', slug: 'cetaphil' },
  // Kitchen
  { name: 'KitchenAid', slug: 'kitchenaid' },
  { name: 'Cuisinart', slug: 'cuisinart' },
  { name: 'Tefal', slug: 'tefal' },
  // Sports
  { name: 'Under Armour', slug: 'under-armour' },
  { name: 'New Balance', slug: 'new-balance' },
  { name: 'Reebok', slug: 'reebok' },
  // Books & Stationery
  { name: 'Penguin Books', slug: 'penguin-books' },
  { name: 'Moleskine', slug: 'moleskine' },
  // Toys
  { name: 'LEGO', slug: 'lego' },
  { name: 'Hasbro', slug: 'hasbro' },
  { name: 'Mattel', slug: 'mattel' },
  // Garden
  { name: 'Fiskars', slug: 'fiskars' },
  { name: 'Gardena', slug: 'gardena' },
  // Pets
  { name: 'Royal Canin', slug: 'royal-canin' },
  { name: 'Pedigree', slug: 'pedigree' }
]

interface CategoryDef {
  name: string
  slug: string
  description: string
  children?: CategoryDef[]
}

const CATEGORIES_DATA: CategoryDef[] = [
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Electronic devices and accessories',
    children: [
      {
        name: 'Smartphones',
        slug: 'smartphones',
        description: 'Mobile phones and accessories'
      },
      {
        name: 'Laptops',
        slug: 'laptops',
        description: 'Notebooks and ultrabooks'
      },
      {
        name: 'Tablets',
        slug: 'tablets',
        description: 'Tablets and e-readers'
      },
      {
        name: 'Audio',
        slug: 'audio',
        description: 'Headphones, speakers and audio equipment'
      },
      {
        name: 'TVs & Monitors',
        slug: 'tvs-monitors',
        description: 'Television and computer monitors'
      },
      {
        name: 'Cameras',
        slug: 'cameras',
        description: 'Digital cameras and accessories'
      },
      {
        name: 'Gaming',
        slug: 'gaming',
        description: 'Gaming consoles and accessories'
      }
    ]
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    description: 'Clothing and accessories',
    children: [
      {
        name: 'Mens Clothing',
        slug: 'mens-clothing',
        description: 'Clothing for men'
      },
      {
        name: 'Womens Clothing',
        slug: 'womens-clothing',
        description: 'Clothing for women'
      },
      { name: 'Shoes', slug: 'shoes', description: 'Footwear for all' },
      {
        name: 'Bags',
        slug: 'bags',
        description: 'Handbags, backpacks and luggage'
      },
      {
        name: 'Watches',
        slug: 'watches',
        description: 'Wristwatches and smartwatches'
      },
      {
        name: 'Jewelry',
        slug: 'jewelry',
        description: 'Rings, necklaces and accessories'
      }
    ]
  },
  {
    name: 'Home & Living',
    slug: 'home-living',
    description: 'Furniture and home decor',
    children: [
      {
        name: 'Furniture',
        slug: 'furniture',
        description: 'Sofas, tables, chairs and more'
      },
      {
        name: 'Bedding',
        slug: 'bedding',
        description: 'Mattresses, pillows and linens'
      },
      { name: 'Decor', slug: 'decor', description: 'Home decoration items' },
      {
        name: 'Lighting',
        slug: 'lighting',
        description: 'Lamps and light fixtures'
      },
      {
        name: 'Storage',
        slug: 'storage',
        description: 'Shelves, organizers and boxes'
      }
    ]
  },
  {
    name: 'Sports & Outdoors',
    slug: 'sports-outdoors',
    description: 'Sports equipment and outdoor gear',
    children: [
      {
        name: 'Exercise Equipment',
        slug: 'exercise-equipment',
        description: 'Gym and fitness equipment'
      },
      {
        name: 'Sportswear',
        slug: 'sportswear',
        description: 'Athletic clothing'
      },
      {
        name: 'Running',
        slug: 'running',
        description: 'Running shoes and gear'
      },
      {
        name: 'Cycling',
        slug: 'cycling',
        description: 'Bikes and cycling accessories'
      },
      {
        name: 'Camping',
        slug: 'camping',
        description: 'Camping gear and outdoor equipment'
      }
    ]
  },
  {
    name: 'Beauty & Personal Care',
    slug: 'beauty-personal-care',
    description: 'Skincare, makeup and personal care',
    children: [
      {
        name: 'Skincare',
        slug: 'skincare',
        description: 'Face and body skincare'
      },
      {
        name: 'Makeup',
        slug: 'makeup',
        description: 'Cosmetics and makeup products'
      },
      {
        name: 'Hair Care',
        slug: 'hair-care',
        description: 'Shampoo, conditioner and styling'
      },
      {
        name: 'Fragrances',
        slug: 'fragrances',
        description: 'Perfumes and body sprays'
      }
    ]
  },
  {
    name: 'Kitchen & Dining',
    slug: 'kitchen-dining',
    description: 'Kitchen appliances and cookware',
    children: [
      {
        name: 'Cookware',
        slug: 'cookware',
        description: 'Pots, pans and cooking tools'
      },
      {
        name: 'Small Appliances',
        slug: 'small-appliances',
        description: 'Blenders, toasters and more'
      },
      {
        name: 'Dinnerware',
        slug: 'dinnerware',
        description: 'Plates, glasses and utensils'
      },
      {
        name: 'Food Storage',
        slug: 'food-storage',
        description: 'Containers and food wrap'
      }
    ]
  },
  {
    name: 'Books & Stationery',
    slug: 'books-stationery',
    description: 'Books and office supplies',
    children: [
      {
        name: 'Fiction',
        slug: 'fiction',
        description: 'Novels and fiction books'
      },
      {
        name: 'Non-Fiction',
        slug: 'non-fiction',
        description: 'Educational and reference books'
      },
      {
        name: 'Notebooks',
        slug: 'notebooks',
        description: 'Journals and notebooks'
      },
      {
        name: 'Office Supplies',
        slug: 'office-supplies',
        description: 'Pens, paper and desk items'
      }
    ]
  },
  {
    name: 'Toys & Games',
    slug: 'toys-games',
    description: 'Toys and games for all ages',
    children: [
      {
        name: 'Building Toys',
        slug: 'building-toys',
        description: 'LEGO and construction toys'
      },
      {
        name: 'Action Figures',
        slug: 'action-figures',
        description: 'Figures and collectibles'
      },
      {
        name: 'Board Games',
        slug: 'board-games',
        description: 'Board and card games'
      },
      { name: 'Dolls', slug: 'dolls', description: 'Dolls and playsets' },
      {
        name: 'Outdoor Toys',
        slug: 'outdoor-toys',
        description: 'Outdoor play equipment'
      }
    ]
  },
  {
    name: 'Garden & Outdoor',
    slug: 'garden-outdoor',
    description: 'Gardening tools and outdoor decor',
    children: [
      {
        name: 'Plants',
        slug: 'plants',
        description: 'Indoor and outdoor plants'
      },
      {
        name: 'Garden Tools',
        slug: 'garden-tools',
        description: 'Tools for gardening'
      },
      {
        name: 'Outdoor Furniture',
        slug: 'outdoor-furniture',
        description: 'Patio furniture'
      },
      { name: 'Planters', slug: 'planters', description: 'Pots and planters' }
    ]
  },
  {
    name: 'Pet Supplies',
    slug: 'pet-supplies',
    description: 'Products for pets',
    children: [
      {
        name: 'Dog Supplies',
        slug: 'dog-supplies',
        description: 'Food, toys and accessories for dogs'
      },
      {
        name: 'Cat Supplies',
        slug: 'cat-supplies',
        description: 'Food, toys and accessories for cats'
      },
      {
        name: 'Fish & Aquarium',
        slug: 'fish-aquarium',
        description: 'Aquarium supplies'
      },
      {
        name: 'Bird Supplies',
        slug: 'bird-supplies',
        description: 'Cages, food and toys for birds'
      }
    ]
  }
]

// Product templates by category
interface ProductTemplate {
  nameTemplate: string
  basePrice: number
  priceVariance: number
  variants: string[]
  weight: number
  dimensions: { length: number; width: number; height: number }
}

const PRODUCT_TEMPLATES: Record<string, ProductTemplate[]> = {
  smartphones: [
    {
      nameTemplate: '{brand} Smartphone Pro',
      basePrice: 699,
      priceVariance: 300,
      variants: ['64GB', '128GB', '256GB'],
      weight: 180,
      dimensions: { length: 15, width: 7, height: 1 }
    },
    {
      nameTemplate: '{brand} Phone Ultra',
      basePrice: 999,
      priceVariance: 200,
      variants: ['128GB', '256GB', '512GB'],
      weight: 200,
      dimensions: { length: 16, width: 8, height: 1 }
    },
    {
      nameTemplate: '{brand} Lite Phone',
      basePrice: 299,
      priceVariance: 100,
      variants: ['32GB', '64GB'],
      weight: 160,
      dimensions: { length: 14, width: 7, height: 1 }
    }
  ],
  laptops: [
    {
      nameTemplate: '{brand} Laptop Pro',
      basePrice: 1299,
      priceVariance: 500,
      variants: ['8GB/256GB', '16GB/512GB', '32GB/1TB'],
      weight: 1800,
      dimensions: { length: 35, width: 24, height: 2 }
    },
    {
      nameTemplate: '{brand} Ultrabook',
      basePrice: 999,
      priceVariance: 300,
      variants: ['8GB/256GB', '16GB/512GB'],
      weight: 1200,
      dimensions: { length: 32, width: 22, height: 1 }
    },
    {
      nameTemplate: '{brand} Gaming Laptop',
      basePrice: 1499,
      priceVariance: 600,
      variants: ['16GB/512GB RTX3060', '32GB/1TB RTX3070'],
      weight: 2500,
      dimensions: { length: 38, width: 27, height: 3 }
    }
  ],
  tablets: [
    {
      nameTemplate: '{brand} Tablet Pro',
      basePrice: 599,
      priceVariance: 200,
      variants: ['64GB WiFi', '128GB WiFi', '256GB Cellular'],
      weight: 500,
      dimensions: { length: 25, width: 18, height: 1 }
    },
    {
      nameTemplate: '{brand} Tab Lite',
      basePrice: 299,
      priceVariance: 100,
      variants: ['32GB', '64GB'],
      weight: 400,
      dimensions: { length: 22, width: 15, height: 1 }
    }
  ],
  audio: [
    {
      nameTemplate: '{brand} Wireless Earbuds',
      basePrice: 149,
      priceVariance: 100,
      variants: ['Black', 'White', 'Blue'],
      weight: 50,
      dimensions: { length: 6, width: 5, height: 3 }
    },
    {
      nameTemplate: '{brand} Headphones Pro',
      basePrice: 299,
      priceVariance: 150,
      variants: ['Black', 'Silver', 'Gold'],
      weight: 250,
      dimensions: { length: 20, width: 18, height: 8 }
    },
    {
      nameTemplate: '{brand} Bluetooth Speaker',
      basePrice: 99,
      priceVariance: 80,
      variants: ['Small', 'Medium', 'Large'],
      weight: 400,
      dimensions: { length: 15, width: 8, height: 8 }
    }
  ],
  'tvs-monitors': [
    {
      nameTemplate: '{brand} Smart TV 55"',
      basePrice: 699,
      priceVariance: 300,
      variants: ['Standard', 'Premium'],
      weight: 15000,
      dimensions: { length: 124, width: 72, height: 8 }
    },
    {
      nameTemplate: '{brand} Gaming Monitor 27"',
      basePrice: 399,
      priceVariance: 200,
      variants: ['144Hz', '165Hz', '240Hz'],
      weight: 6000,
      dimensions: { length: 61, width: 45, height: 20 }
    },
    {
      nameTemplate: '{brand} 4K Monitor 32"',
      basePrice: 499,
      priceVariance: 200,
      variants: ['IPS', 'VA Panel'],
      weight: 7000,
      dimensions: { length: 73, width: 52, height: 22 }
    }
  ],
  cameras: [
    {
      nameTemplate: '{brand} DSLR Camera',
      basePrice: 999,
      priceVariance: 500,
      variants: ['Body Only', 'With 18-55mm Lens', 'With 24-70mm Lens'],
      weight: 800,
      dimensions: { length: 15, width: 12, height: 10 }
    },
    {
      nameTemplate: '{brand} Action Camera',
      basePrice: 299,
      priceVariance: 150,
      variants: ['Standard', 'Bundle Pack'],
      weight: 150,
      dimensions: { length: 6, width: 4, height: 3 }
    }
  ],
  gaming: [
    {
      nameTemplate: '{brand} Gaming Console',
      basePrice: 499,
      priceVariance: 100,
      variants: ['Standard', 'Digital Edition'],
      weight: 4500,
      dimensions: { length: 39, width: 26, height: 10 }
    },
    {
      nameTemplate: '{brand} Gaming Controller',
      basePrice: 69,
      priceVariance: 30,
      variants: ['Black', 'White', 'Red', 'Blue'],
      weight: 280,
      dimensions: { length: 16, width: 10, height: 6 }
    }
  ],
  'mens-clothing': [
    {
      nameTemplate: '{brand} Mens T-Shirt',
      basePrice: 29,
      priceVariance: 20,
      variants: ['S', 'M', 'L', 'XL'],
      weight: 200,
      dimensions: { length: 30, width: 25, height: 2 }
    },
    {
      nameTemplate: '{brand} Mens Jeans',
      basePrice: 79,
      priceVariance: 40,
      variants: ['30x30', '32x32', '34x32', '36x34'],
      weight: 500,
      dimensions: { length: 40, width: 30, height: 3 }
    },
    {
      nameTemplate: '{brand} Mens Polo',
      basePrice: 49,
      priceVariance: 25,
      variants: ['S', 'M', 'L', 'XL'],
      weight: 250,
      dimensions: { length: 30, width: 25, height: 2 }
    },
    {
      nameTemplate: '{brand} Mens Hoodie',
      basePrice: 69,
      priceVariance: 30,
      variants: ['S', 'M', 'L', 'XL'],
      weight: 450,
      dimensions: { length: 35, width: 30, height: 5 }
    }
  ],
  'womens-clothing': [
    {
      nameTemplate: '{brand} Womens Dress',
      basePrice: 89,
      priceVariance: 50,
      variants: ['XS', 'S', 'M', 'L'],
      weight: 300,
      dimensions: { length: 40, width: 30, height: 3 }
    },
    {
      nameTemplate: '{brand} Womens Blouse',
      basePrice: 49,
      priceVariance: 25,
      variants: ['XS', 'S', 'M', 'L'],
      weight: 180,
      dimensions: { length: 30, width: 25, height: 2 }
    },
    {
      nameTemplate: '{brand} Womens Jeans',
      basePrice: 69,
      priceVariance: 35,
      variants: ['24', '26', '28', '30'],
      weight: 450,
      dimensions: { length: 38, width: 28, height: 3 }
    }
  ],
  shoes: [
    {
      nameTemplate: '{brand} Running Shoes',
      basePrice: 129,
      priceVariance: 70,
      variants: ['US 7', 'US 8', 'US 9', 'US 10', 'US 11'],
      weight: 600,
      dimensions: { length: 32, width: 20, height: 12 }
    },
    {
      nameTemplate: '{brand} Casual Sneakers',
      basePrice: 89,
      priceVariance: 40,
      variants: ['US 7', 'US 8', 'US 9', 'US 10'],
      weight: 550,
      dimensions: { length: 32, width: 20, height: 12 }
    },
    {
      nameTemplate: '{brand} Sports Shoes',
      basePrice: 109,
      priceVariance: 50,
      variants: ['US 7', 'US 8', 'US 9', 'US 10', 'US 11'],
      weight: 650,
      dimensions: { length: 33, width: 21, height: 13 }
    }
  ],
  bags: [
    {
      nameTemplate: '{brand} Backpack',
      basePrice: 79,
      priceVariance: 40,
      variants: ['Small', 'Medium', 'Large'],
      weight: 600,
      dimensions: { length: 45, width: 30, height: 15 }
    },
    {
      nameTemplate: '{brand} Tote Bag',
      basePrice: 59,
      priceVariance: 30,
      variants: ['Black', 'Brown', 'Navy'],
      weight: 400,
      dimensions: { length: 40, width: 35, height: 10 }
    },
    {
      nameTemplate: '{brand} Laptop Bag',
      basePrice: 69,
      priceVariance: 35,
      variants: ['13 inch', '15 inch', '17 inch'],
      weight: 700,
      dimensions: { length: 42, width: 32, height: 8 }
    }
  ],
  watches: [
    {
      nameTemplate: '{brand} Smart Watch',
      basePrice: 299,
      priceVariance: 150,
      variants: ['40mm', '44mm'],
      weight: 45,
      dimensions: { length: 5, width: 5, height: 1 }
    },
    {
      nameTemplate: '{brand} Classic Watch',
      basePrice: 199,
      priceVariance: 100,
      variants: ['Silver Black', 'Gold Brown', 'Rose Gold Pink'],
      weight: 80,
      dimensions: { length: 5, width: 5, height: 1 }
    }
  ],
  jewelry: [
    {
      nameTemplate: '{brand} Necklace',
      basePrice: 49,
      priceVariance: 30,
      variants: ['Gold', 'Silver', 'Rose Gold'],
      weight: 15,
      dimensions: { length: 10, width: 8, height: 2 }
    },
    {
      nameTemplate: '{brand} Bracelet',
      basePrice: 39,
      priceVariance: 25,
      variants: ['Small', 'Medium', 'Large'],
      weight: 20,
      dimensions: { length: 8, width: 6, height: 2 }
    }
  ],
  furniture: [
    {
      nameTemplate: '{brand} Sofa',
      basePrice: 799,
      priceVariance: 400,
      variants: ['2-Seater', '3-Seater', 'L-Shaped'],
      weight: 50000,
      dimensions: { length: 200, width: 90, height: 85 }
    },
    {
      nameTemplate: '{brand} Dining Table',
      basePrice: 499,
      priceVariance: 250,
      variants: ['4-Seater', '6-Seater'],
      weight: 35000,
      dimensions: { length: 150, width: 90, height: 75 }
    },
    {
      nameTemplate: '{brand} Office Chair',
      basePrice: 249,
      priceVariance: 150,
      variants: ['Standard', 'Ergonomic', 'Executive'],
      weight: 15000,
      dimensions: { length: 65, width: 65, height: 120 }
    }
  ],
  bedding: [
    {
      nameTemplate: '{brand} Mattress',
      basePrice: 599,
      priceVariance: 300,
      variants: ['Twin', 'Full', 'Queen', 'King'],
      weight: 30000,
      dimensions: { length: 200, width: 150, height: 25 }
    },
    {
      nameTemplate: '{brand} Pillow Set',
      basePrice: 49,
      priceVariance: 30,
      variants: ['Soft', 'Medium', 'Firm'],
      weight: 1500,
      dimensions: { length: 70, width: 50, height: 15 }
    },
    {
      nameTemplate: '{brand} Bed Sheet Set',
      basePrice: 79,
      priceVariance: 40,
      variants: ['Twin', 'Full', 'Queen', 'King'],
      weight: 2000,
      dimensions: { length: 40, width: 35, height: 10 }
    }
  ],
  decor: [
    {
      nameTemplate: '{brand} Wall Art',
      basePrice: 49,
      priceVariance: 30,
      variants: ['Small', 'Medium', 'Large'],
      weight: 800,
      dimensions: { length: 60, width: 40, height: 3 }
    },
    {
      nameTemplate: '{brand} Throw Pillow',
      basePrice: 29,
      priceVariance: 15,
      variants: ['Square', 'Rectangular', 'Round'],
      weight: 400,
      dimensions: { length: 45, width: 45, height: 15 }
    },
    {
      nameTemplate: '{brand} Vase',
      basePrice: 39,
      priceVariance: 25,
      variants: ['Small', 'Medium', 'Large'],
      weight: 600,
      dimensions: { length: 15, width: 15, height: 30 }
    }
  ],
  lighting: [
    {
      nameTemplate: '{brand} Table Lamp',
      basePrice: 49,
      priceVariance: 30,
      variants: ['Small', 'Medium', 'Large'],
      weight: 1200,
      dimensions: { length: 20, width: 20, height: 40 }
    },
    {
      nameTemplate: '{brand} Floor Lamp',
      basePrice: 99,
      priceVariance: 50,
      variants: ['Black', 'White', 'Brass'],
      weight: 5000,
      dimensions: { length: 40, width: 40, height: 160 }
    }
  ],
  storage: [
    {
      nameTemplate: '{brand} Bookshelf',
      basePrice: 149,
      priceVariance: 80,
      variants: ['3-Tier', '4-Tier', '5-Tier'],
      weight: 20000,
      dimensions: { length: 80, width: 30, height: 150 }
    },
    {
      nameTemplate: '{brand} Storage Box Set',
      basePrice: 29,
      priceVariance: 15,
      variants: ['Small 3-Pack', 'Medium 2-Pack', 'Large'],
      weight: 1500,
      dimensions: { length: 40, width: 30, height: 25 }
    }
  ],
  'exercise-equipment': [
    {
      nameTemplate: '{brand} Dumbbell Set',
      basePrice: 149,
      priceVariance: 100,
      variants: ['5-25 lbs', '10-50 lbs', '15-75 lbs'],
      weight: 25000,
      dimensions: { length: 40, width: 25, height: 20 }
    },
    {
      nameTemplate: '{brand} Yoga Mat',
      basePrice: 29,
      priceVariance: 20,
      variants: ['Standard', 'Extra Thick', 'Travel'],
      weight: 1200,
      dimensions: { length: 180, width: 60, height: 1 }
    },
    {
      nameTemplate: '{brand} Resistance Bands',
      basePrice: 19,
      priceVariance: 15,
      variants: ['Light', 'Medium', 'Heavy', 'Set of 5'],
      weight: 300,
      dimensions: { length: 20, width: 15, height: 5 }
    }
  ],
  sportswear: [
    {
      nameTemplate: '{brand} Sports Shorts',
      basePrice: 39,
      priceVariance: 20,
      variants: ['S', 'M', 'L', 'XL'],
      weight: 150,
      dimensions: { length: 25, width: 20, height: 2 }
    },
    {
      nameTemplate: '{brand} Athletic Tank',
      basePrice: 29,
      priceVariance: 15,
      variants: ['S', 'M', 'L', 'XL'],
      weight: 120,
      dimensions: { length: 28, width: 22, height: 2 }
    },
    {
      nameTemplate: '{brand} Compression Leggings',
      basePrice: 49,
      priceVariance: 25,
      variants: ['XS', 'S', 'M', 'L'],
      weight: 200,
      dimensions: { length: 35, width: 25, height: 2 }
    }
  ],
  running: [
    {
      nameTemplate: '{brand} Running Shorts',
      basePrice: 45,
      priceVariance: 20,
      variants: ['S', 'M', 'L', 'XL'],
      weight: 100,
      dimensions: { length: 22, width: 18, height: 2 }
    },
    {
      nameTemplate: '{brand} Running Jacket',
      basePrice: 89,
      priceVariance: 40,
      variants: ['S', 'M', 'L', 'XL'],
      weight: 300,
      dimensions: { length: 35, width: 28, height: 3 }
    }
  ],
  cycling: [
    {
      nameTemplate: '{brand} Cycling Helmet',
      basePrice: 79,
      priceVariance: 50,
      variants: ['S', 'M', 'L'],
      weight: 350,
      dimensions: { length: 28, width: 22, height: 18 }
    },
    {
      nameTemplate: '{brand} Bike Light Set',
      basePrice: 29,
      priceVariance: 20,
      variants: ['Basic', 'Pro', 'Ultra'],
      weight: 150,
      dimensions: { length: 10, width: 5, height: 5 }
    }
  ],
  camping: [
    {
      nameTemplate: '{brand} Tent',
      basePrice: 199,
      priceVariance: 150,
      variants: ['2-Person', '4-Person', '6-Person'],
      weight: 3500,
      dimensions: { length: 50, width: 20, height: 20 }
    },
    {
      nameTemplate: '{brand} Sleeping Bag',
      basePrice: 79,
      priceVariance: 50,
      variants: ['Summer', '3-Season', 'Winter'],
      weight: 1500,
      dimensions: { length: 40, width: 25, height: 25 }
    }
  ],
  skincare: [
    {
      nameTemplate: '{brand} Moisturizer',
      basePrice: 29,
      priceVariance: 20,
      variants: ['30ml', '50ml', '100ml'],
      weight: 120,
      dimensions: { length: 8, width: 5, height: 5 }
    },
    {
      nameTemplate: '{brand} Cleanser',
      basePrice: 19,
      priceVariance: 15,
      variants: ['100ml', '200ml'],
      weight: 220,
      dimensions: { length: 15, width: 5, height: 5 }
    },
    {
      nameTemplate: '{brand} Serum',
      basePrice: 39,
      priceVariance: 30,
      variants: ['15ml', '30ml'],
      weight: 80,
      dimensions: { length: 10, width: 3, height: 3 }
    },
    {
      nameTemplate: '{brand} Sunscreen SPF50',
      basePrice: 24,
      priceVariance: 15,
      variants: ['30ml', '50ml', '100ml'],
      weight: 100,
      dimensions: { length: 12, width: 4, height: 4 }
    }
  ],
  makeup: [
    {
      nameTemplate: '{brand} Foundation',
      basePrice: 35,
      priceVariance: 20,
      variants: ['Fair', 'Light', 'Medium', 'Dark'],
      weight: 50,
      dimensions: { length: 8, width: 3, height: 3 }
    },
    {
      nameTemplate: '{brand} Lipstick',
      basePrice: 19,
      priceVariance: 15,
      variants: ['Red', 'Pink', 'Nude', 'Berry'],
      weight: 20,
      dimensions: { length: 8, width: 2, height: 2 }
    },
    {
      nameTemplate: '{brand} Mascara',
      basePrice: 15,
      priceVariance: 10,
      variants: ['Black', 'Brown'],
      weight: 15,
      dimensions: { length: 12, width: 2, height: 2 }
    }
  ],
  'hair-care': [
    {
      nameTemplate: '{brand} Shampoo',
      basePrice: 12,
      priceVariance: 8,
      variants: ['250ml', '500ml', '1L'],
      weight: 550,
      dimensions: { length: 20, width: 8, height: 8 }
    },
    {
      nameTemplate: '{brand} Conditioner',
      basePrice: 12,
      priceVariance: 8,
      variants: ['250ml', '500ml', '1L'],
      weight: 550,
      dimensions: { length: 20, width: 8, height: 8 }
    },
    {
      nameTemplate: '{brand} Hair Oil',
      basePrice: 18,
      priceVariance: 12,
      variants: ['50ml', '100ml'],
      weight: 120,
      dimensions: { length: 12, width: 4, height: 4 }
    }
  ],
  fragrances: [
    {
      nameTemplate: '{brand} Eau de Parfum',
      basePrice: 79,
      priceVariance: 50,
      variants: ['30ml', '50ml', '100ml'],
      weight: 200,
      dimensions: { length: 12, width: 6, height: 6 }
    },
    {
      nameTemplate: '{brand} Body Mist',
      basePrice: 25,
      priceVariance: 15,
      variants: ['100ml', '250ml'],
      weight: 280,
      dimensions: { length: 18, width: 5, height: 5 }
    }
  ],
  cookware: [
    {
      nameTemplate: '{brand} Non-Stick Pan',
      basePrice: 49,
      priceVariance: 30,
      variants: ['8 inch', '10 inch', '12 inch'],
      weight: 900,
      dimensions: { length: 35, width: 35, height: 8 }
    },
    {
      nameTemplate: '{brand} Pot Set',
      basePrice: 129,
      priceVariance: 70,
      variants: ['3-Piece', '5-Piece', '7-Piece'],
      weight: 5000,
      dimensions: { length: 40, width: 40, height: 30 }
    },
    {
      nameTemplate: '{brand} Knife Set',
      basePrice: 79,
      priceVariance: 50,
      variants: ['5-Piece', '8-Piece', '14-Piece'],
      weight: 2000,
      dimensions: { length: 40, width: 15, height: 5 }
    }
  ],
  'small-appliances': [
    {
      nameTemplate: '{brand} Blender',
      basePrice: 69,
      priceVariance: 40,
      variants: ['Standard', 'High-Power', 'Professional'],
      weight: 3000,
      dimensions: { length: 20, width: 20, height: 40 }
    },
    {
      nameTemplate: '{brand} Coffee Maker',
      basePrice: 89,
      priceVariance: 60,
      variants: ['4-Cup', '8-Cup', '12-Cup'],
      weight: 2500,
      dimensions: { length: 25, width: 20, height: 35 }
    },
    {
      nameTemplate: '{brand} Toaster',
      basePrice: 39,
      priceVariance: 25,
      variants: ['2-Slice', '4-Slice'],
      weight: 1800,
      dimensions: { length: 30, width: 18, height: 20 }
    },
    {
      nameTemplate: '{brand} Air Fryer',
      basePrice: 99,
      priceVariance: 50,
      variants: ['3L', '5L', '7L'],
      weight: 4500,
      dimensions: { length: 35, width: 30, height: 35 }
    }
  ],
  dinnerware: [
    {
      nameTemplate: '{brand} Dinner Set',
      basePrice: 89,
      priceVariance: 50,
      variants: ['12-Piece', '16-Piece', '24-Piece'],
      weight: 8000,
      dimensions: { length: 45, width: 45, height: 30 }
    },
    {
      nameTemplate: '{brand} Glassware Set',
      basePrice: 39,
      priceVariance: 25,
      variants: ['6-Pack', '8-Pack', '12-Pack'],
      weight: 2500,
      dimensions: { length: 30, width: 25, height: 15 }
    }
  ],
  'food-storage': [
    {
      nameTemplate: '{brand} Container Set',
      basePrice: 29,
      priceVariance: 20,
      variants: ['5-Piece', '10-Piece', '15-Piece'],
      weight: 1200,
      dimensions: { length: 35, width: 25, height: 20 }
    },
    {
      nameTemplate: '{brand} Lunch Box',
      basePrice: 19,
      priceVariance: 10,
      variants: ['Small', 'Medium', 'Large'],
      weight: 400,
      dimensions: { length: 20, width: 15, height: 8 }
    }
  ],
  fiction: [
    {
      nameTemplate: 'The {brand} Chronicles',
      basePrice: 15,
      priceVariance: 10,
      variants: ['Paperback', 'Hardcover', 'E-book'],
      weight: 350,
      dimensions: { length: 21, width: 14, height: 3 }
    },
    {
      nameTemplate: '{brand} Mystery Novel',
      basePrice: 12,
      priceVariance: 8,
      variants: ['Paperback', 'Hardcover'],
      weight: 300,
      dimensions: { length: 20, width: 13, height: 2 }
    }
  ],
  'non-fiction': [
    {
      nameTemplate: '{brand} Guide to Success',
      basePrice: 19,
      priceVariance: 12,
      variants: ['Paperback', 'Hardcover', 'E-book'],
      weight: 400,
      dimensions: { length: 23, width: 15, height: 3 }
    },
    {
      nameTemplate: 'Learning with {brand}',
      basePrice: 25,
      priceVariance: 15,
      variants: ['Paperback', 'Hardcover'],
      weight: 500,
      dimensions: { length: 25, width: 18, height: 3 }
    }
  ],
  notebooks: [
    {
      nameTemplate: '{brand} Classic Notebook',
      basePrice: 19,
      priceVariance: 12,
      variants: ['Pocket', 'Large', 'XL'],
      weight: 250,
      dimensions: { length: 21, width: 13, height: 2 }
    },
    {
      nameTemplate: '{brand} Journal',
      basePrice: 15,
      priceVariance: 10,
      variants: ['Ruled', 'Dotted', 'Plain'],
      weight: 200,
      dimensions: { length: 18, width: 13, height: 2 }
    }
  ],
  'office-supplies': [
    {
      nameTemplate: '{brand} Pen Set',
      basePrice: 12,
      priceVariance: 8,
      variants: ['5-Pack', '10-Pack', '20-Pack'],
      weight: 100,
      dimensions: { length: 15, width: 8, height: 2 }
    },
    {
      nameTemplate: '{brand} Desk Organizer',
      basePrice: 25,
      priceVariance: 15,
      variants: ['Small', 'Medium', 'Large'],
      weight: 500,
      dimensions: { length: 25, width: 15, height: 12 }
    }
  ],
  'building-toys': [
    {
      nameTemplate: '{brand} Building Set',
      basePrice: 49,
      priceVariance: 40,
      variants: ['Basic', 'Advanced', 'Expert'],
      weight: 800,
      dimensions: { length: 30, width: 25, height: 8 }
    },
    {
      nameTemplate: '{brand} Architecture Set',
      basePrice: 79,
      priceVariance: 50,
      variants: ['Small', 'Medium', 'Large'],
      weight: 1200,
      dimensions: { length: 40, width: 30, height: 10 }
    }
  ],
  'action-figures': [
    {
      nameTemplate: '{brand} Action Figure',
      basePrice: 19,
      priceVariance: 15,
      variants: ['Standard', 'Deluxe', 'Collector'],
      weight: 200,
      dimensions: { length: 20, width: 12, height: 8 }
    },
    {
      nameTemplate: '{brand} Figure Set',
      basePrice: 39,
      priceVariance: 25,
      variants: ['3-Pack', '5-Pack'],
      weight: 500,
      dimensions: { length: 30, width: 20, height: 10 }
    }
  ],
  'board-games': [
    {
      nameTemplate: '{brand} Strategy Game',
      basePrice: 39,
      priceVariance: 25,
      variants: ['Standard', 'Deluxe Edition'],
      weight: 1200,
      dimensions: { length: 30, width: 30, height: 8 }
    },
    {
      nameTemplate: '{brand} Family Game',
      basePrice: 25,
      priceVariance: 15,
      variants: ['Standard', 'Travel Size'],
      weight: 800,
      dimensions: { length: 25, width: 25, height: 6 }
    }
  ],
  dolls: [
    {
      nameTemplate: '{brand} Fashion Doll',
      basePrice: 25,
      priceVariance: 15,
      variants: ['Blonde', 'Brunette', 'Redhead'],
      weight: 300,
      dimensions: { length: 33, width: 12, height: 6 }
    },
    {
      nameTemplate: '{brand} Doll Playset',
      basePrice: 49,
      priceVariance: 30,
      variants: ['House', 'Car', 'Fashion Studio'],
      weight: 2000,
      dimensions: { length: 50, width: 35, height: 40 }
    }
  ],
  'outdoor-toys': [
    {
      nameTemplate: '{brand} Water Gun',
      basePrice: 15,
      priceVariance: 10,
      variants: ['Small', 'Medium', 'Large'],
      weight: 400,
      dimensions: { length: 35, width: 15, height: 8 }
    },
    {
      nameTemplate: '{brand} Ball Set',
      basePrice: 19,
      priceVariance: 12,
      variants: ['Soccer', 'Basketball', 'Multi-Sport'],
      weight: 600,
      dimensions: { length: 25, width: 25, height: 25 }
    }
  ],
  plants: [
    {
      nameTemplate: '{brand} Indoor Plant',
      basePrice: 29,
      priceVariance: 20,
      variants: ['Small', 'Medium', 'Large'],
      weight: 2000,
      dimensions: { length: 15, width: 15, height: 30 }
    },
    {
      nameTemplate: '{brand} Succulent Set',
      basePrice: 19,
      priceVariance: 12,
      variants: ['3-Pack', '6-Pack'],
      weight: 800,
      dimensions: { length: 20, width: 15, height: 10 }
    }
  ],
  'garden-tools': [
    {
      nameTemplate: '{brand} Garden Tool Set',
      basePrice: 39,
      priceVariance: 25,
      variants: ['5-Piece', '8-Piece', '12-Piece'],
      weight: 2500,
      dimensions: { length: 40, width: 25, height: 10 }
    },
    {
      nameTemplate: '{brand} Pruning Shears',
      basePrice: 19,
      priceVariance: 12,
      variants: ['Standard', 'Professional'],
      weight: 300,
      dimensions: { length: 22, width: 8, height: 3 }
    }
  ],
  'outdoor-furniture': [
    {
      nameTemplate: '{brand} Patio Chair',
      basePrice: 99,
      priceVariance: 60,
      variants: ['Single', '2-Pack', '4-Pack'],
      weight: 5000,
      dimensions: { length: 60, width: 55, height: 85 }
    },
    {
      nameTemplate: '{brand} Garden Bench',
      basePrice: 149,
      priceVariance: 80,
      variants: ['2-Seater', '3-Seater'],
      weight: 15000,
      dimensions: { length: 120, width: 55, height: 90 }
    }
  ],
  planters: [
    {
      nameTemplate: '{brand} Ceramic Planter',
      basePrice: 25,
      priceVariance: 18,
      variants: ['Small', 'Medium', 'Large'],
      weight: 1500,
      dimensions: { length: 20, width: 20, height: 20 }
    },
    {
      nameTemplate: '{brand} Hanging Planter',
      basePrice: 19,
      priceVariance: 12,
      variants: ['Single', '3-Pack'],
      weight: 600,
      dimensions: { length: 18, width: 18, height: 15 }
    }
  ],
  'dog-supplies': [
    {
      nameTemplate: '{brand} Dog Food',
      basePrice: 45,
      priceVariance: 25,
      variants: ['2kg', '5kg', '10kg'],
      weight: 5000,
      dimensions: { length: 35, width: 20, height: 12 }
    },
    {
      nameTemplate: '{brand} Dog Toy',
      basePrice: 12,
      priceVariance: 8,
      variants: ['Small', 'Medium', 'Large'],
      weight: 150,
      dimensions: { length: 15, width: 10, height: 8 }
    },
    {
      nameTemplate: '{brand} Dog Bed',
      basePrice: 49,
      priceVariance: 30,
      variants: ['Small', 'Medium', 'Large', 'XL'],
      weight: 2000,
      dimensions: { length: 80, width: 60, height: 15 }
    }
  ],
  'cat-supplies': [
    {
      nameTemplate: '{brand} Cat Food',
      basePrice: 35,
      priceVariance: 20,
      variants: ['1kg', '3kg', '7kg'],
      weight: 3000,
      dimensions: { length: 30, width: 18, height: 10 }
    },
    {
      nameTemplate: '{brand} Cat Toy Set',
      basePrice: 15,
      priceVariance: 10,
      variants: ['5-Pack', '10-Pack'],
      weight: 200,
      dimensions: { length: 20, width: 15, height: 10 }
    },
    {
      nameTemplate: '{brand} Cat Tree',
      basePrice: 79,
      priceVariance: 50,
      variants: ['Small', 'Medium', 'Large'],
      weight: 8000,
      dimensions: { length: 50, width: 50, height: 120 }
    }
  ],
  'fish-aquarium': [
    {
      nameTemplate: '{brand} Fish Tank',
      basePrice: 59,
      priceVariance: 40,
      variants: ['10 Gallon', '20 Gallon', '40 Gallon'],
      weight: 8000,
      dimensions: { length: 50, width: 30, height: 35 }
    },
    {
      nameTemplate: '{brand} Aquarium Filter',
      basePrice: 25,
      priceVariance: 18,
      variants: ['Small', 'Medium', 'Large'],
      weight: 500,
      dimensions: { length: 15, width: 10, height: 20 }
    }
  ],
  'bird-supplies': [
    {
      nameTemplate: '{brand} Bird Cage',
      basePrice: 49,
      priceVariance: 35,
      variants: ['Small', 'Medium', 'Large'],
      weight: 3000,
      dimensions: { length: 40, width: 30, height: 50 }
    },
    {
      nameTemplate: '{brand} Bird Food',
      basePrice: 12,
      priceVariance: 8,
      variants: ['500g', '1kg', '2kg'],
      weight: 1000,
      dimensions: { length: 20, width: 12, height: 8 }
    }
  ]
}

// Brand mapping by category
const CATEGORY_BRAND_MAP: Record<string, string[]> = {
  smartphones: ['Apple', 'Samsung', 'Xiaomi', 'Sony'],
  laptops: ['Apple', 'Dell', 'HP', 'Lenovo', 'Asus'],
  tablets: ['Apple', 'Samsung', 'Lenovo'],
  audio: ['Sony', 'Bose', 'Samsung', 'Apple'],
  'tvs-monitors': ['Samsung', 'LG', 'Sony', 'Dell', 'Asus'],
  cameras: ['Sony', 'Samsung'],
  gaming: ['Sony', 'Asus'],
  'mens-clothing': [
    'Nike',
    'Adidas',
    'Puma',
    'Zara',
    'H&M',
    'Uniqlo',
    'Levis',
    'Calvin Klein'
  ],
  'womens-clothing': ['Zara', 'H&M', 'Uniqlo', 'Calvin Klein'],
  shoes: ['Nike', 'Adidas', 'Puma', 'New Balance', 'Reebok'],
  bags: ['Nike', 'Adidas', 'Uniqlo'],
  watches: ['Apple', 'Samsung', 'Sony'],
  jewelry: ['Calvin Klein'],
  furniture: ['IKEA', 'Ashley Furniture', 'Pottery Barn'],
  bedding: ['IKEA', 'Pottery Barn'],
  decor: ['IKEA', 'Pottery Barn'],
  lighting: ['IKEA'],
  storage: ['IKEA'],
  'exercise-equipment': ['Nike', 'Adidas', 'Under Armour'],
  sportswear: ['Nike', 'Adidas', 'Puma', 'Under Armour', 'Reebok'],
  running: ['Nike', 'Adidas', 'New Balance', 'Under Armour'],
  cycling: ['Nike', 'Adidas'],
  camping: ['Nike'],
  skincare: ['LOreal', 'The Ordinary', 'Cetaphil'],
  makeup: ['LOreal', 'Maybelline'],
  'hair-care': ['LOreal'],
  fragrances: ['Calvin Klein', 'LOreal'],
  cookware: ['KitchenAid', 'Cuisinart', 'Tefal'],
  'small-appliances': ['KitchenAid', 'Cuisinart', 'Tefal'],
  dinnerware: ['IKEA'],
  'food-storage': ['Tefal'],
  fiction: ['Penguin Books'],
  'non-fiction': ['Penguin Books'],
  notebooks: ['Moleskine'],
  'office-supplies': ['Moleskine'],
  'building-toys': ['LEGO'],
  'action-figures': ['Hasbro', 'Mattel'],
  'board-games': ['Hasbro'],
  dolls: ['Mattel', 'Hasbro'],
  'outdoor-toys': ['Hasbro', 'Mattel'],
  plants: ['Gardena'],
  'garden-tools': ['Fiskars', 'Gardena'],
  'outdoor-furniture': ['IKEA'],
  planters: ['Gardena'],
  'dog-supplies': ['Royal Canin', 'Pedigree'],
  'cat-supplies': ['Royal Canin'],
  'fish-aquarium': ['Gardena'],
  'bird-supplies': ['Gardena']
}

// Seller specializations (which categories each seller focuses on)
const SELLER_CATEGORIES: string[][] = [
  [
    'smartphones',
    'laptops',
    'tablets',
    'audio',
    'tvs-monitors',
    'cameras',
    'gaming'
  ], // TechWorld
  ['mens-clothing', 'womens-clothing', 'shoes', 'bags', 'watches', 'jewelry'], // Fashion Forward
  ['furniture', 'bedding', 'decor', 'lighting', 'storage'], // Home & Living
  ['exercise-equipment', 'sportswear', 'running', 'cycling', 'camping'], // Sports Galaxy
  ['skincare', 'makeup', 'hair-care', 'fragrances'], // Beauty Essentials
  ['cookware', 'small-appliances', 'dinnerware', 'food-storage'], // Gourmet Kitchen
  ['fiction', 'non-fiction', 'notebooks', 'office-supplies'], // Book Haven
  ['building-toys', 'action-figures', 'board-games', 'dolls', 'outdoor-toys'], // Toy Kingdom
  ['plants', 'garden-tools', 'outdoor-furniture', 'planters'], // Garden Paradise
  ['dog-supplies', 'cat-supplies', 'fish-aquarium', 'bird-supplies'] // Pet Supplies Plus
]

async function main() {
  console.log('🌱 Starting database seeding with 500+ products...\n')

  // Clear existing data
  console.log('🧹 Clearing existing data...')
  await prisma.shopProductVariant.deleteMany()
  await prisma.review.deleteMany()
  await prisma.wishlist.deleteMany()
  await prisma.cartItem.deleteMany()
  await prisma.cart.deleteMany()
  await prisma.orderItem.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.order.deleteMany()
  await prisma.productVariantOptionValue.deleteMany()
  await prisma.productSpecification.deleteMany()
  await prisma.productVariant.deleteMany()
  await prisma.product.deleteMany()
  await prisma.category.deleteMany()
  await prisma.brand.deleteMany()
  await prisma.couponProduct.deleteMany()
  await prisma.couponUser.deleteMany()
  await prisma.coupon.deleteMany()
  await prisma.address.deleteMany()
  await prisma.shop.deleteMany()
  await prisma.buyer.deleteMany()
  await prisma.seller.deleteMany()
  await prisma.notification.deleteMany()
  // Note: Not deleting users since they come from Clerk
  console.log('✅ Existing data cleared\n')

  // Seed Brands
  console.log('🏷️  Seeding brands...')
  const brands: Record<string, { id: number }> = {}
  for (const brandData of BRANDS_DATA) {
    const brand = await prisma.brand.create({ data: brandData })
    brands[brand.name] = brand
  }
  console.log(`✅ Created ${Object.keys(brands).length} brands\n`)

  // Seed Categories (parent + children)
  console.log('📦 Seeding categories...')
  const categories: Record<string, { id: number; parentId: number | null }> = {}

  for (const parentCat of CATEGORIES_DATA) {
    const parent = await prisma.category.create({
      data: {
        name: parentCat.name,
        slug: parentCat.slug,
        description: parentCat.description,
        isLeaf: false,
        thumbnailUrl: `https://picsum.photos/seed/${parentCat.slug}/300/300`
      }
    })
    categories[parentCat.slug] = { id: parent.id, parentId: null }

    if (parentCat.children) {
      for (const childCat of parentCat.children) {
        const child = await prisma.category.create({
          data: {
            name: childCat.name,
            slug: childCat.slug,
            description: childCat.description,
            isLeaf: true,
            parentId: parent.id,
            thumbnailUrl: `https://picsum.photos/seed/${childCat.slug}/300/300`
          }
        })
        categories[childCat.slug] = { id: child.id, parentId: parent.id }
      }
    }
  }
  console.log(`✅ Created ${Object.keys(categories).length} categories\n`)

  // Create Sellers with Users and Shops
  console.log('👔 Creating sellers...')
  const sellers: Array<{ id: string; userId: string; shopId: number }> = []

  for (let i = 0; i < SELLERS_DATA.length; i++) {
    const sellerData = SELLERS_DATA[i]
    const timestamp = Date.now() + i

    // Create User
    const user = await prisma.user.create({
      data: {
        clerkId: `seller_${sellerData.socialPrefix}_${timestamp}`,
        email: `${sellerData.socialPrefix}@nexcart.store`,
        name: sellerData.name,
        phone: `+1555${String(i).padStart(7, '0')}`,
        role: Role.SELLER
      }
    })

    // Create Seller
    const seller = await prisma.seller.create({
      data: {
        userId: user.id,
        name: sellerData.name,
        description: sellerData.description,
        facebookLink: `https://facebook.com/${sellerData.socialPrefix}`,
        instagramLink: `https://instagram.com/${sellerData.socialPrefix}`,
        twitterLink: `https://twitter.com/${sellerData.socialPrefix}`,
        score: randomInt(80, 100)
      }
    })

    // Create Shop for Seller
    const shop = await prisma.shop.create({
      data: {
        sellerId: seller.id,
        phone: user.phone || `+1555${String(i).padStart(7, '0')}`,
        status: ShopStatus.ACTIVE
      }
    })

    // Create Address for Shop
    await prisma.address.create({
      data: {
        shopId: shop.id,
        address: `${100 + i} Commerce Street, Suite ${i + 1}`,
        provinceId: randomInt(1, 63),
        districtId: randomInt(1, 700),
        wardCode: String(randomInt(10000, 99999)),
        isDefault: true
      }
    })

    sellers.push({ id: seller.id, userId: user.id, shopId: shop.id })
  }
  console.log(`✅ Created ${sellers.length} sellers with shops\n`)

  // Seed Products
  console.log('📱 Seeding products...')
  let productCount = 0
  let variantCount = 0
  const productIndex: Record<string, number> = {} // Track product names to ensure uniqueness

  // Generate products for each seller
  for (let sellerIdx = 0; sellerIdx < sellers.length; sellerIdx++) {
    const seller = sellers[sellerIdx]
    const sellerCategories = SELLER_CATEGORIES[sellerIdx]

    // Each seller gets ~50 products
    const productsPerSeller = 50

    for (let p = 0; p < productsPerSeller; p++) {
      // Pick a random category this seller specializes in
      const categorySlug = randomPick(sellerCategories)
      const category = categories[categorySlug]

      if (!category || !PRODUCT_TEMPLATES[categorySlug]) continue

      // Pick a random product template
      const templates = PRODUCT_TEMPLATES[categorySlug]
      const template = randomPick(templates)

      // Pick a brand for this category
      const categoryBrands = CATEGORY_BRAND_MAP[categorySlug] || ['Generic']
      const brandName = randomPick(categoryBrands)
      const brand = brands[brandName]

      if (!brand) continue

      // Generate unique product name
      const baseName = template.nameTemplate.replace('{brand}', brandName)
      if (!productIndex[baseName]) {
        productIndex[baseName] = 0
      }
      productIndex[baseName]++

      const productName =
        productIndex[baseName] > 1
          ? `${baseName} v${productIndex[baseName]}`
          : baseName

      const slug = slugify(productName) + '-' + randomInt(1000, 9999)
      const sku = `${categorySlug.toUpperCase().slice(0, 4)}-${sellerIdx}-${p}-${randomInt(100, 999)}`

      const basePrice =
        template.basePrice +
        randomInt(-template.priceVariance, template.priceVariance)

      // Create Product
      const product = await prisma.product.create({
        data: {
          name: productName,
          slug,
          sku,
          description: `High-quality ${productName} from ${brandName}. Perfect for everyday use with premium materials and excellent craftsmanship.`,
          thumbnailUrl: `https://picsum.photos/seed/${slug}/400/400`,
          rating: randomRating(),
          sold: randomInt(10, 5000),
          categoryId: category.id,
          brandId: brand.id,
          sellerId: seller.id
        }
      })
      productCount++

      // Create Product Variants
      for (let v = 0; v < template.variants.length; v++) {
        const variantName = template.variants[v]
        const priceModifier = v * randomInt(10, 50) // Higher variants cost more
        const variantPrice = Math.round((basePrice + priceModifier) * 100) // Convert to cents
        const discount = randomInt(0, 20)

        const variant = await prisma.productVariant.create({
          data: {
            sku: `${sku}-V${v + 1}`,
            name: `${productName} - ${variantName}`,
            price: variantPrice,
            discount,
            weight: template.weight,
            length: template.dimensions.length,
            width: template.dimensions.width,
            height: template.dimensions.height,
            imageUrl: `https://picsum.photos/seed/${slug}-v${v}/400/400`,
            productId: product.id
          }
        })
        variantCount++

        // Add variant to shop inventory
        await prisma.shopProductVariant.create({
          data: {
            shopId: seller.shopId,
            productVariantId: variant.id,
            stockQuantity: randomInt(10, 500),
            soldQuantity: randomInt(0, 100)
          }
        })
      }
    }
  }

  console.log(
    `✅ Created ${productCount} products with ${variantCount} variants\n`
  )

  // Create some test buyers
  console.log('👥 Creating test buyers...')
  const buyerUsers: Array<{ id: string; email: string }> = []
  for (let i = 0; i < 5; i++) {
    const timestamp = Date.now() + i
    const user = await prisma.user.create({
      data: {
        clerkId: `buyer_test_${timestamp}`,
        email: `buyer${i + 1}@test.com`,
        name: `Test Buyer ${i + 1}`,
        phone: `+1666${String(i).padStart(7, '0')}`,
        role: Role.BUYER
      }
    })

    const buyer = await prisma.buyer.create({
      data: {
        userId: user.id,
        name: user.name
      }
    })

    // Create address for buyer
    await prisma.address.create({
      data: {
        buyerId: buyer.id,
        address: `${200 + i} Buyer Lane, Apt ${i + 1}`,
        provinceId: randomInt(1, 63),
        districtId: randomInt(1, 700),
        wardCode: String(randomInt(10000, 99999)),
        isDefault: true
      }
    })

    // Create cart for buyer
    await prisma.cart.create({
      data: {
        buyerId: buyer.id
      }
    })

    buyerUsers.push(user)
  }
  console.log(`✅ Created ${buyerUsers.length} test buyers\n`)

  // Summary
  console.log('🎉 Database seeding completed successfully!')
  console.log('\n📊 Summary:')
  console.log(`   - Brands: ${Object.keys(brands).length}`)
  console.log(`   - Categories: ${Object.keys(categories).length}`)
  console.log(`   - Sellers: ${sellers.length}`)
  console.log(`   - Products: ${productCount}`)
  console.log(`   - Product Variants: ${variantCount}`)
  console.log(`   - Test Buyers: ${buyerUsers.length}`)
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
