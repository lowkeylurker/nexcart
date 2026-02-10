'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Form, Input, Button, Card, Typography, Alert, Space, message, Spin } from 'antd';
import { UserOutlined, LockOutlined, ShoppingOutlined } from '@ant-design/icons';
import { setCookie } from 'cookies-next';
import { api } from '@/lib/api';

const { Title, Text } = Typography;

interface LoginFormValues {
  email: string;
  password: string;
}

interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  
  const error = searchParams.get('error');
  const redirect = searchParams.get('redirect') || '/';

  const getErrorMessage = (errorCode: string | null) => {
    switch (errorCode) {
      case 'unauthorized':
        return 'You do not have admin privileges to access this portal.';
      case 'expired':
        return 'Your session has expired. Please login again.';
      default:
        return null;
    }
  };

  const onFinish = async (values: LoginFormValues) => {
    setLoading(true);
    
    try {
      const response = await api.post<LoginResponse>('/auth/login', {
        email: values.email,
        password: values.password,
      });
      
      const { accessToken, user } = response.data;
      
      // Verify user has ADMIN role
      if (user.role !== 'ADMIN') {
        message.error('You do not have admin privileges to access this portal.');
        setLoading(false);
        return;
      }
      
      // Set the token in a cookie (expires in 7 days)
      setCookie('admin_token', accessToken, {
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      });
      
      message.success('Login successful! Redirecting...');
      
      // Redirect to the original destination or dashboard
      router.push(redirect);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      const errorMessage = axiosError.response?.data?.message || 'Invalid credentials. Please try again.';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Space
      direction="vertical"
      size="large"
      style={{ width: '100%', textAlign: 'center' }}
    >
      <div>
        <div
          style={{
            width: 64,
            height: 64,
            background: 'linear-gradient(135deg, #464b9f 0%, #854c9d 100%)',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <ShoppingOutlined style={{ color: '#fff', fontSize: 32 }} />
        </div>
        <Title level={2} style={{ margin: 0 }}>
          NexCart Admin
        </Title>
        <Text type="secondary">
          Sign in to access the management portal
        </Text>
      </div>

      {error && (
        <Alert
          message={getErrorMessage(error)}
          type="error"
          showIcon
          closable
        />
      )}

      <Form
        form={form}
        name="login"
        onFinish={onFinish}
        layout="vertical"
        size="large"
        requiredMark={false}
      >
        <Form.Item
          name="email"
          rules={[
            { required: true, message: 'Please enter your email' },
            { type: 'email', message: 'Please enter a valid email' },
          ]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder="Email address"
            autoComplete="email"
          />
        </Form.Item>

        <Form.Item
          name="password"
          rules={[
            { required: true, message: 'Please enter your password' },
            { min: 6, message: 'Password must be at least 6 characters' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="Password"
            autoComplete="current-password"
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            style={{ height: 44 }}
          >
            Sign In
          </Button>
        </Form.Item>
      </Form>

      <Text type="secondary" style={{ fontSize: 12 }}>
        © {new Date().getFullYear()} NexCart. All rights reserved.
      </Text>
    </Space>
  );
}

function LoginLoading() {
  return (
    <div style={{ textAlign: 'center', padding: 40 }}>
      <Spin size="large" />
      <div style={{ marginTop: 16 }}>
        <Text type="secondary">Loading...</Text>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #464b9f 0%, #854c9d 100%)',
        padding: 24,
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 420,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
        }}
      >
        <Suspense fallback={<LoginLoading />}>
          <LoginForm />
        </Suspense>
      </Card>
    </div>
  );
}
