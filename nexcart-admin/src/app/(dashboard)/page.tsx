'use client';

import { Row, Col, Card, Statistic, Typography, Table, Tag, Space } from 'antd';
import {
  DollarOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  ShopOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text } = Typography;

// Mock data for recent orders
interface RecentOrder {
  key: string;
  orderId: string;
  customer: string;
  amount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  date: string;
}

const recentOrders: RecentOrder[] = [
  {
    key: '1',
    orderId: 'ORD-001',
    customer: 'John Doe',
    amount: 299.99,
    status: 'delivered',
    date: '2026-01-31',
  },
  {
    key: '2',
    orderId: 'ORD-002',
    customer: 'Jane Smith',
    amount: 149.50,
    status: 'shipped',
    date: '2026-01-30',
  },
  {
    key: '3',
    orderId: 'ORD-003',
    customer: 'Bob Wilson',
    amount: 89.99,
    status: 'processing',
    date: '2026-01-30',
  },
  {
    key: '4',
    orderId: 'ORD-004',
    customer: 'Alice Brown',
    amount: 459.00,
    status: 'pending',
    date: '2026-01-29',
  },
  {
    key: '5',
    orderId: 'ORD-005',
    customer: 'Charlie Davis',
    amount: 199.99,
    status: 'cancelled',
    date: '2026-01-28',
  },
];

const statusColors: Record<RecentOrder['status'], string> = {
  pending: 'orange',
  processing: 'blue',
  shipped: 'cyan',
  delivered: 'green',
  cancelled: 'red',
};

const orderColumns: ColumnsType<RecentOrder> = [
  {
    title: 'Order ID',
    dataIndex: 'orderId',
    key: 'orderId',
    render: (text) => <Text strong>{text}</Text>,
  },
  {
    title: 'Customer',
    dataIndex: 'customer',
    key: 'customer',
  },
  {
    title: 'Amount',
    dataIndex: 'amount',
    key: 'amount',
    render: (amount) => `$${amount.toFixed(2)}`,
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status: RecentOrder['status']) => (
      <Tag color={statusColors[status]}>{status.toUpperCase()}</Tag>
    ),
  },
  {
    title: 'Date',
    dataIndex: 'date',
    key: 'date',
  },
];

export default function DashboardPage() {
  return (
    <div>
      <Title level={3} style={{ marginBottom: 24 }}>
        Dashboard
      </Title>

      {/* Statistics Cards */}
      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="Total Sales"
              value={125680}
              precision={2}
              prefix={<DollarOutlined style={{ color: '#464b9f' }} />}
              valueStyle={{ color: '#464b9f' }}
              suffix={
                <Space style={{ fontSize: 14 }}>
                  <ArrowUpOutlined style={{ color: '#52c41a' }} />
                  <Text type="success" style={{ fontSize: 14 }}>
                    12.5%
                  </Text>
                </Space>
              }
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="New Orders"
              value={1428}
              prefix={<ShoppingCartOutlined style={{ color: '#854c9d' }} />}
              valueStyle={{ color: '#854c9d' }}
              suffix={
                <Space style={{ fontSize: 14 }}>
                  <ArrowUpOutlined style={{ color: '#52c41a' }} />
                  <Text type="success" style={{ fontSize: 14 }}>
                    8.2%
                  </Text>
                </Space>
              }
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="Total Customers"
              value={8846}
              prefix={<UserOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
              suffix={
                <Space style={{ fontSize: 14 }}>
                  <ArrowUpOutlined style={{ color: '#52c41a' }} />
                  <Text type="success" style={{ fontSize: 14 }}>
                    5.4%
                  </Text>
                </Space>
              }
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic
              title="Active Shops"
              value={342}
              prefix={<ShopOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
              suffix={
                <Space style={{ fontSize: 14 }}>
                  <ArrowDownOutlined style={{ color: '#ff4d4f' }} />
                  <Text type="danger" style={{ fontSize: 14 }}>
                    2.1%
                  </Text>
                </Space>
              }
            />
          </Card>
        </Col>
      </Row>

      {/* Recent Orders Table */}
      <Card title="Recent Orders" style={{ marginBottom: 24 }}>
        <Table
          columns={orderColumns}
          dataSource={recentOrders}
          pagination={false}
          size="middle"
        />
      </Card>
    </div>
  );
}
