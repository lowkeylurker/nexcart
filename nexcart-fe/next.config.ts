import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9000',
        pathname: '/**'
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9010',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'minio.*',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'cdn.shopvnb.com',
        port: '',
        pathname: '/uploads/gallery/**',
        search: ''
      },
      {
        protocol: 'https',
        hostname: 'cdn.shopvnb.com',
        port: '',
        pathname: '/uploads/san_pham/**',
        search: ''
      },
      {
        protocol: 'https',
        hostname: 'salt.tikicdn.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'vcdn.tikicdn.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'img.clerk.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'images.clerk.dev',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
        port: '',
        pathname: '/**'
      }
    ]
  },
  experimental: {
    authInterrupts: true
  }
}

export default nextConfig
