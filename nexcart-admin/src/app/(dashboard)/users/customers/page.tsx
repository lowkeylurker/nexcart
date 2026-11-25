"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  App,
  Avatar,
  Button,
  Card,
  Input,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { SearchOutlined, UserOutlined } from "@ant-design/icons";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  avatar: string | null;
  role: "BUYER" | "ADMIN";
  createdAt: string;
  orderCount: number;
}

interface UsersResponse {
  users: UserRow[];
  total: number;
  page: number;
  limit: number;
}

export default function CustomersPage() {
  const { message } = App.useApp();
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 15,
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-customers", pagination.current, pagination.pageSize, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        role: "BUYER",
        page: String(pagination.current || 1),
        limit: String(pagination.pageSize || 15),
      });
      if (search) params.append("search", search);
      const res = await api.get<UsersResponse>(`/users?${params.toString()}`);
      return res.data;
    },
  });

  const promoteMutation = useMutation({
    mutationFn: async (userId: string) => {
      await api.patch(`/users/${userId}/role`, { role: "ADMIN" });
    },
    onSuccess: () => {
      message.success("Đã cấp quyền ADMIN cho tài khoản");
      refetch();
    },
    onError: () => {
      message.error("Không thể cập nhật vai trò");
    },
  });

  const columns: ColumnsType<UserRow> = [
    {
      title: "Customer",
      key: "name",
      render: (_, record) => (
        <Space>
          <Avatar src={record.avatar || undefined} icon={<UserOutlined />} />
          <div>
            <Text strong>{record.name || "Chưa đặt tên"}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.email}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Orders",
      dataIndex: "orderCount",
      width: 90,
      render: (count: number) => (
        <Tag style={{ fontFamily: "var(--font-jetbrains-mono)" }}>{count}</Tag>
      ),
    },
    {
      title: "Joined",
      dataIndex: "createdAt",
      width: 140,
      render: (d: string) => new Date(d).toLocaleDateString("vi-VN"),
    },
    {
      title: "Actions",
      width: 150,
      render: (_, record) => (
        <Popconfirm
          title="Cấp quyền ADMIN cho khách hàng này?"
          onConfirm={() => promoteMutation.mutate(record.id)}
        >
          <Button size="small">Promote to Staff</Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <Title level={3} style={{ marginBottom: 24 }}>
        Customers
      </Title>

      <Card style={{ marginBottom: 20 }}>
        <Input.Search
          placeholder="Tìm theo tên hoặc email khách hàng..."
          allowClear
          style={{ maxWidth: 360 }}
          onSearch={(v) => {
            setSearch(v);
            setPagination((prev) => ({ ...prev, current: 1 }));
          }}
          prefix={<SearchOutlined />}
        />
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={data?.users ?? []}
          rowKey="id"
          loading={isLoading}
          pagination={{
            ...pagination,
            total: data?.total ?? 0,
            showTotal: (t, r) => `${r[0]}-${r[1]} / ${t}`,
          }}
          onChange={(p) => setPagination(p)}
        />
      </Card>
    </div>
  );
}
