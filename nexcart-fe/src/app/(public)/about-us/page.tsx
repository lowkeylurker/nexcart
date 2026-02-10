'use client'

import {
  Award,
  Clock,
  Heart,
  Headphones,
  Package,
  ShieldCheck,
  Star,
  Truck,
  Users
} from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'

import { Container } from '@/components/ui/container'

// Stats Counter Animation
function AnimatedCounter({
  end,
  duration = 2000,
  suffix = ''
}: {
  end: number
  duration?: number
  suffix?: string
}) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let startTime: number
    let animationFrame: number

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime
      const progress = Math.min((currentTime - startTime) / duration, 1)

      setCount(Math.floor(progress * end))

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }

    animationFrame = requestAnimationFrame(animate)

    return () => cancelAnimationFrame(animationFrame)
  }, [end, duration])

  return (
    <span>
      {count.toLocaleString()}
      {suffix}
    </span>
  )
}

const TEAM_MEMBERS = [
  {
    name: 'Nguyễn Văn A',
    role: 'CEO & Founder',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    description: 'Người sáng lập với 10+ năm kinh nghiệm trong lĩnh vực TMĐT'
  },
  {
    name: 'Trần Thị B',
    role: 'CTO',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
    description: 'Chuyên gia công nghệ với background từ Silicon Valley'
  },
  {
    name: 'Lê Văn C',
    role: 'Head of Operations',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=George',
    description: 'Quản lý vận hành với kinh nghiệm từ các tập đoàn lớn'
  },
  {
    name: 'Phạm Thị D',
    role: 'Head of Marketing',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria',
    description: 'Chuyên gia marketing với hàng triệu chiến dịch thành công'
  }
]

export default function AboutUsPage() {
  return (
    <>
      {/* Hero Section */}
      <section className='from-primary/90 via-primary relative overflow-hidden bg-gradient-to-br to-violet-600 py-24 text-white'>
        <div className='absolute inset-0 bg-[url("/grid.svg")] opacity-10' />
        <Container className='relative z-10'>
          <div className='mx-auto max-w-3xl text-center'>
            <h1 className='mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl'>
              Về NexCart
            </h1>
            <p className='text-lg text-white/90 md:text-xl'>
              Nền tảng thương mại điện tử hàng đầu Việt Nam, kết nối hàng triệu
              người mua và người bán trên một sàn giao dịch đáng tin cậy.
            </p>
          </div>
        </Container>
        {/* Decorative elements */}
        <div className='absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-white/10 blur-3xl' />
        <div className='absolute -top-24 -right-24 h-48 w-48 rounded-full bg-white/10 blur-3xl' />
      </section>

      {/* Story Section */}
      <section className='py-20'>
        <Container>
          <div className='grid items-center gap-12 lg:grid-cols-2'>
            <div>
              <span className='bg-primary/10 text-primary mb-4 inline-block rounded-full px-4 py-1 text-sm font-medium'>
                Câu chuyện của chúng tôi
              </span>
              <h2 className='mb-6 text-3xl font-bold tracking-tight text-gray-900 md:text-4xl dark:text-white'>
                Từ ý tưởng đến nền tảng TMĐT hàng đầu
              </h2>
              <div className='space-y-4 text-gray-600 dark:text-gray-300'>
                <p>
                  NexCart được thành lập vào năm 2024 với tầm nhìn tạo ra một
                  sàn thương mại điện tử công bằng, minh bạch và thuận tiện cho
                  mọi người Việt Nam.
                </p>
                <p>
                  Chúng tôi tin rằng mọi người đều xứng đáng được tiếp cận với
                  các sản phẩm chất lượng với giá cả hợp lý. Đồng thời, mọi
                  người bán hàng đều nên có cơ hội phát triển kinh doanh của
                  mình trên môi trường số.
                </p>
                <p>
                  Với đội ngũ kỹ sư tài năng và đam mê, chúng tôi không ngừng
                  cải tiến công nghệ để mang lại trải nghiệm mua sắm tốt nhất
                  cho khách hàng.
                </p>
              </div>
            </div>
            <div className='relative'>
              <div className='from-primary/20 aspect-video overflow-hidden rounded-2xl bg-gradient-to-br to-violet-500/20'>
                <div className='flex h-full items-center justify-center'>
                  <div className='text-center'>
                    <Package className='text-primary mx-auto mb-4 h-16 w-16' />
                    <p className='text-lg font-medium text-gray-700 dark:text-gray-300'>
                      Hình ảnh văn phòng NexCart
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Mission Section */}
      <section className='bg-gray-100 py-20 dark:bg-gray-900'>
        <Container>
          <div className='mb-12 text-center'>
            <h2 className='mb-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white'>
              Sứ mệnh của chúng tôi
            </h2>
            <p className='mx-auto max-w-2xl text-gray-600 dark:text-gray-300'>
              Tạo ra hệ sinh thái thương mại điện tử toàn diện, nơi mọi giao
              dịch đều an toàn, minh bạch và thuận tiện
            </p>
          </div>

          <div className='grid gap-8 md:grid-cols-3'>
            {/* Quality */}
            <div className='rounded-2xl bg-white p-8 shadow-sm transition-shadow hover:shadow-md dark:bg-gray-800'>
              <div className='mb-4 inline-flex rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-900/30'>
                <ShieldCheck className='h-8 w-8' />
              </div>
              <h3 className='mb-3 text-xl font-semibold text-gray-900 dark:text-white'>
                Chất lượng đảm bảo
              </h3>
              <p className='text-gray-600 dark:text-gray-300'>
                Mọi sản phẩm trên NexCart đều được kiểm duyệt kỹ lưỡng. Chúng
                tôi cam kết hoàn tiền 100% nếu hàng không đúng mô tả.
              </p>
            </div>

            {/* Fast Shipping */}
            <div className='rounded-2xl bg-white p-8 shadow-sm transition-shadow hover:shadow-md dark:bg-gray-800'>
              <div className='mb-4 inline-flex rounded-xl bg-green-100 p-3 text-green-600 dark:bg-green-900/30'>
                <Truck className='h-8 w-8' />
              </div>
              <h3 className='mb-3 text-xl font-semibold text-gray-900 dark:text-white'>
                Giao hàng nhanh chóng
              </h3>
              <p className='text-gray-600 dark:text-gray-300'>
                Mạng lưới logistics phủ khắp 63 tỉnh thành. Giao hàng nội thành
                trong 24h, toàn quốc trong 3-5 ngày.
              </p>
            </div>

            {/* 24/7 Support */}
            <div className='rounded-2xl bg-white p-8 shadow-sm transition-shadow hover:shadow-md dark:bg-gray-800'>
              <div className='mb-4 inline-flex rounded-xl bg-orange-100 p-3 text-orange-600 dark:bg-orange-900/30'>
                <Headphones className='h-8 w-8' />
              </div>
              <h3 className='mb-3 text-xl font-semibold text-gray-900 dark:text-white'>
                Hỗ trợ 24/7
              </h3>
              <p className='text-gray-600 dark:text-gray-300'>
                Đội ngũ chăm sóc khách hàng luôn sẵn sàng hỗ trợ bạn mọi lúc mọi
                nơi qua chat, email và hotline.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Stats Section */}
      <section className='py-20'>
        <Container>
          <div className='grid gap-8 md:grid-cols-4'>
            <div className='text-center'>
              <div className='text-primary mb-2 text-4xl font-bold md:text-5xl'>
                <AnimatedCounter end={10000} suffix='+' />
              </div>
              <p className='text-gray-600 dark:text-gray-300'>
                Người dùng đăng ký
              </p>
            </div>
            <div className='text-center'>
              <div className='text-primary mb-2 text-4xl font-bold md:text-5xl'>
                <AnimatedCounter end={500} suffix='+' />
              </div>
              <p className='text-gray-600 dark:text-gray-300'>
                Cửa hàng đang hoạt động
              </p>
            </div>
            <div className='text-center'>
              <div className='text-primary mb-2 text-4xl font-bold md:text-5xl'>
                <AnimatedCounter end={50000} suffix='+' />
              </div>
              <p className='text-gray-600 dark:text-gray-300'>Sản phẩm</p>
            </div>
            <div className='text-center'>
              <div className='text-primary mb-2 text-4xl font-bold md:text-5xl'>
                <AnimatedCounter end={99} suffix='%' />
              </div>
              <p className='text-gray-600 dark:text-gray-300'>
                Khách hàng hài lòng
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Team Section */}
      <section className='bg-gray-100 py-20 dark:bg-gray-900'>
        <Container>
          <div className='mb-12 text-center'>
            <h2 className='mb-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white'>
              Đội ngũ lãnh đạo
            </h2>
            <p className='mx-auto max-w-2xl text-gray-600 dark:text-gray-300'>
              Những người đứng sau thành công của NexCart
            </p>
          </div>

          <div className='grid gap-8 md:grid-cols-2 lg:grid-cols-4'>
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className='group rounded-2xl bg-white p-6 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-md dark:bg-gray-800'
              >
                <div className='mx-auto mb-4 h-24 w-24 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700'>
                  <Image
                    src={member.avatar}
                    alt={member.name}
                    width={96}
                    height={96}
                    className='h-full w-full object-cover'
                  />
                </div>
                <h3 className='mb-1 text-lg font-semibold text-gray-900 dark:text-white'>
                  {member.name}
                </h3>
                <p className='text-primary mb-2 text-sm font-medium'>
                  {member.role}
                </p>
                <p className='text-sm text-gray-500 dark:text-gray-400'>
                  {member.description}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Values Section */}
      <section className='py-20'>
        <Container>
          <div className='mb-12 text-center'>
            <h2 className='mb-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white'>
              Giá trị cốt lõi
            </h2>
          </div>

          <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-4'>
            <div className='flex items-start gap-4'>
              <div className='rounded-lg bg-red-100 p-2 text-red-600 dark:bg-red-900/30'>
                <Heart className='h-6 w-6' />
              </div>
              <div>
                <h3 className='font-semibold text-gray-900 dark:text-white'>
                  Khách hàng là trên hết
                </h3>
                <p className='text-sm text-gray-600 dark:text-gray-300'>
                  Mọi quyết định đều hướng đến lợi ích của khách hàng
                </p>
              </div>
            </div>
            <div className='flex items-start gap-4'>
              <div className='rounded-lg bg-yellow-100 p-2 text-yellow-600 dark:bg-yellow-900/30'>
                <Star className='h-6 w-6' />
              </div>
              <div>
                <h3 className='font-semibold text-gray-900 dark:text-white'>
                  Chất lượng
                </h3>
                <p className='text-sm text-gray-600 dark:text-gray-300'>
                  Không thỏa hiệp với chất lượng sản phẩm và dịch vụ
                </p>
              </div>
            </div>
            <div className='flex items-start gap-4'>
              <div className='rounded-lg bg-blue-100 p-2 text-blue-600 dark:bg-blue-900/30'>
                <Users className='h-6 w-6' />
              </div>
              <div>
                <h3 className='font-semibold text-gray-900 dark:text-white'>
                  Hợp tác
                </h3>
                <p className='text-sm text-gray-600 dark:text-gray-300'>
                  Cùng nhau phát triển với đối tác và cộng đồng
                </p>
              </div>
            </div>
            <div className='flex items-start gap-4'>
              <div className='rounded-lg bg-purple-100 p-2 text-purple-600 dark:bg-purple-900/30'>
                <Award className='h-6 w-6' />
              </div>
              <div>
                <h3 className='font-semibold text-gray-900 dark:text-white'>
                  Đổi mới
                </h3>
                <p className='text-sm text-gray-600 dark:text-gray-300'>
                  Không ngừng cải tiến và áp dụng công nghệ mới
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
