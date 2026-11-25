"use client";

import { useQuery } from "@tanstack/react-query";
import { Row, Col, Card, Statistic, Typography, Table, Tag, Alert, Spin } from "antd";
import {
  WalletOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  ShoppingOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import Link from "next/link";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

interface RecentOrderItem {
  id: number;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  finalPrice: number;
  status: string;
  shippingMethod: string;
  createdAt: string;
}

interface AdminStatsResponse {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  shippingOrders: number;
  completedOrders: number;
  totalCustomers: number;
  totalProducts: number;
  recentOrders: RecentOrderItem[];
}

const statusColors: Record<string, string> = {
  PENDING: "orange",
  CONFIRMED: "blue",
  SHIPPING: "cyan",
  SUCCESS: "green",
  FAIL: "red",
  CANCELLED: "default",
};

const orderColumns: ColumnsType<RecentOrderItem> = [
  {
    title: "Order Code",
    dataIndex: "orderCode",
    key: "orderCode",
    render: (code: string) => (
      <Text strong style={{ fontFamily: "var(--font-jetbrains-mono)" }}>
        {code}
      </Text>
    ),
  },
  {
    title: "Customer",
    dataIndex: "customerName",
    key: "customerName",
    render: (name: string, record) => (
      <div>
        <Text strong>{name}</Text>
        <br />
        <Text type="secondary" style={{ fontSize: 12 }}>
          {record.customerEmail}
        </Text>
      </div>
    ),
  },
  {
    title: "Shipping",
    dataIndex: "shippingMethod",
    key: "shippingMethod",
    render: (method: string) => <Tag>{method}</Tag>,
  },
  {
    title: "Total (VND)",
    dataIndex: "finalPrice",
    key: "finalPrice",
    render: (amount: number) => (
      <Text style={{ fontFamily: "var(--font-jetbrains-mono)" }}>
        {Number(amount || 0).toLocaleString("vi-VN")}đ
      </Text>
    ),
  },
  {
    title: "Status",
    dataIndex: "status",
    key: "status",
    render: (status: string) => (
      <Tag color={statusColors[status] || "default"}>{status}</Tag>
    ),
  },
  {
    title: "Created",
    dataIndex: "createdAt",
    key: "createdAt",
    render: (date: string) => new Date(date).toLocaleDateString("vi-VN"),
  },
];

export default function DashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: async () => {
      const res = await api.get<AdminStatsResponse>("/orders/admin/stats");
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <Title level={3} style={{ margin: 0 }}>
          Store Overview
        </Title>
        <Link href="/orders">Manage Orders →</Link>
      </div>

      {isError && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 24 }}
          title="Không tải được thống kê từ Backend. Kiểm tra kết nối API và quyền ADMIN."
        />
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Revenue (Active & Completed)"
              value={data?.totalRevenue ?? 0}
              suffix="đ"
              prefix={<WalletOutlined style={{ color: "#0c1738" }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Orders (COD)"
              value={data?.totalOrders ?? 0}
              prefix={<ShoppingCartOutlined style={{ color: "#0c1738" }} />}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Pending: {data?.pendingOrders ?? 0} · Shipping:{" "}
              {data?.shippingOrders ?? 0}
            </Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Registered Customers"
              value={data?.totalCustomers ?? 0}
              prefix={<UserOutlined style={{ color: "#0c1738" }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Catalog Products"
              value={data?.totalProducts ?? 0}
              prefix={<ShoppingOutlined style={{ color: "#0c1738" }} />}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Recent COD Orders">
        <Table
          columns={orderColumns}
          dataSource={data?.recentOrders ?? []}
          rowKey="id"
          pagination={false}
          size="middle"
        />
      </Card>
    </div>
  );
}
