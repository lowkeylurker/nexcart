'use client'

import { useQuery } from '@tanstack/react-query'
import { DollarSign, Package, ShoppingCart, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'

// Mock data for analytics
const revenueData7d = [
  { date: '25/01', revenue: 4500000 },
  { date: '26/01', revenue: 3200000 },
  { date: '27/01', revenue: 5800000 },
  { date: '28/01', revenue: 4100000 },
  { date: '29/01', revenue: 6200000 },
  { date: '30/01', revenue: 5500000 },
  { date: '31/01', revenue: 7100000 }
]

const revenueData30d = [
  { date: '01/01', revenue: 12500000 },
  { date: '05/01', revenue: 18200000 },
  { date: '10/01', revenue: 15800000 },
  { date: '15/01', revenue: 22100000 },
  { date: '20/01', revenue: 19200000 },
  { date: '25/01', revenue: 24500000 },
  { date: '30/01', revenue: 28100000 }
]

const topProducts = [
  { id: 1, name: 'iPhone 15 Pro Max', sold: 156, revenue: 5616000000 },
  { id: 2, name: 'Samsung Galaxy S24', sold: 124, revenue: 3472000000 },
  { id: 3, name: 'MacBook Pro M3', sold: 89, revenue: 4450000000 },
  { id: 4, name: 'iPad Pro 12.9', sold: 78, revenue: 2340000000 },
  { id: 5, name: 'AirPods Pro 2', sold: 245, revenue: 1470000000 }
]

const orderStatusData = [
  { name: 'Đang xử lý', value: 45, color: '#f59e0b' },
  { name: 'Đang giao', value: 32, color: '#3b82f6' },
  { name: 'Hoàn thành', value: 156, color: '#22c55e' },
  { name: 'Đã hủy', value: 12, color: '#ef4444' }
]

// Summary Card Component
function SummaryCard({
  title,
  value,
  icon: Icon,
  trend,
  trendValue
}: {
  title: string
  value: string
  icon: React.ElementType
  trend?: 'up' | 'down'
  trendValue?: string
}) {
  return (
    <Card className='border-border/40 shadow-sm'>
      <CardContent className='p-6'>
        <div className='flex items-center justify-between'>
          <div className='space-y-1'>
            <p className='text-muted-foreground text-sm'>{title}</p>
            <p className='text-2xl font-bold'>{value}</p>
            {trend && trendValue && (
              <p
                className={`text-xs ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}
              >
                {trend === 'up' ? '↑' : '↓'} {trendValue} so với tháng trước
              </p>
            )}
          </div>
          <div className='bg-primary/10 rounded-full p-3'>
            <Icon className='text-primary h-6 w-6' />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Revenue Chart Component
function RevenueChart({
  period,
  onPeriodChange
}: {
  period: '7d' | '30d'
  onPeriodChange: (period: '7d' | '30d') => void
}) {
  const data = period === '7d' ? revenueData7d : revenueData30d

  return (
    <Card className='border-border/40 shadow-sm'>
      <CardHeader className='flex flex-row items-center justify-between'>
        <CardTitle>Doanh thu</CardTitle>
        <Select
          value={period}
          onValueChange={(v) => onPeriodChange(v as '7d' | '30d')}
        >
          <SelectTrigger className='w-32'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='7d'>7 ngày</SelectItem>
            <SelectItem value='30d'>30 ngày</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width='100%' height={300}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id='colorRevenue' x1='0' y1='0' x2='0' y2='1'>
                <stop
                  offset='5%'
                  stopColor='hsl(var(--primary))'
                  stopOpacity={0.3}
                />
                <stop
                  offset='95%'
                  stopColor='hsl(var(--primary))'
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
            <XAxis
              dataKey='date'
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`}
            />
            <Tooltip
              formatter={(value: number) => value.toLocaleString('vi-VN') + 'đ'}
              labelStyle={{ color: 'hsl(var(--foreground))' }}
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px'
              }}
            />
            <Area
              type='monotone'
              dataKey='revenue'
              stroke='hsl(var(--primary))'
              strokeWidth={2}
              fill='url(#colorRevenue)'
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

// Top Products Component
function TopProductsChart() {
  return (
    <Card className='border-border/40 shadow-sm'>
      <CardHeader>
        <CardTitle>Sản phẩm bán chạy</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className='text-right'>Đã bán</TableHead>
              <TableHead className='text-right'>Doanh thu</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topProducts.map((product, index) => (
              <TableRow key={product.id}>
                <TableCell>
                  <div className='flex items-center gap-2'>
                    <span className='bg-primary/10 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium'>
                      {index + 1}
                    </span>
                    <span className='font-medium'>{product.name}</span>
                  </div>
                </TableCell>
                <TableCell className='text-right'>{product.sold}</TableCell>
                <TableCell className='text-right'>
                  {(product.revenue / 1000000).toFixed(0)}M
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// Order Status Distribution Component
function OrderStatusChart() {
  return (
    <Card className='border-border/40 shadow-sm'>
      <CardHeader>
        <CardTitle>Trạng thái đơn hàng</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width='100%' height={250}>
          <PieChart>
            <Pie
              data={orderStatusData}
              cx='50%'
              cy='50%'
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey='value'
            >
              {orderStatusData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [value, name]}
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px'
              }}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

// Main Analytics Page
export default function SellerAnalyticsPage() {
  const [revenuePeriod, setRevenuePeriod] = useState<'7d' | '30d'>('7d')

  // Mock loading state
  const { isLoading } = useQuery({
    queryKey: ['seller-analytics'],
    queryFn: async () => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        totalSales: 36400000,
        totalOrders: 245,
        conversionRate: 3.2,
        avgOrderValue: 148571
      }
    }
  })

  if (isLoading) {
    return (
      <div className='space-y-6 p-6'>
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className='h-32 w-full' />
          ))}
        </div>
        <div className='grid gap-6 md:grid-cols-2'>
          <Skeleton className='h-96 w-full' />
          <Skeleton className='h-96 w-full' />
        </div>
      </div>
    )
  }

  return (
    <div className='space-y-6 p-6'>
      {/* Page Header */}
      <div>
        <h1 className='text-2xl font-semibold tracking-tight'>
          Thống kê & Phân tích
        </h1>
        <p className='text-muted-foreground'>
          Tổng quan về hiệu suất kinh doanh của bạn
        </p>
      </div>

      {/* Summary Cards */}
      <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
        <SummaryCard
          title='Tổng doanh thu'
          value='36,400,000đ'
          icon={DollarSign}
          trend='up'
          trendValue='12%'
        />
        <SummaryCard
          title='Tổng đơn hàng'
          value='245'
          icon={ShoppingCart}
          trend='up'
          trendValue='8%'
        />
        <SummaryCard
          title='Tỷ lệ chuyển đổi'
          value='3.2%'
          icon={TrendingUp}
          trend='down'
          trendValue='0.5%'
        />
        <SummaryCard title='Giá trị TB/đơn' value='148,571đ' icon={Package} />
      </div>

      {/* Charts Row */}
      <div className='grid gap-6 lg:grid-cols-2'>
        <RevenueChart
          period={revenuePeriod}
          onPeriodChange={setRevenuePeriod}
        />
        <OrderStatusChart />
      </div>

      {/* Top Products */}
      <TopProductsChart />
    </div>
  )
}
