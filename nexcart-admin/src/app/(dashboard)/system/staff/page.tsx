"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  App,
  Avatar,
  Button,
  Card,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { SafetyCertificateOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

interface StaffRow {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: "BUYER" | "ADMIN";
  createdAt: string;
}

interface UsersResponse {
  users: StaffRow[];
  total: number;
}

export default function StaffPage() {
  const { message } = App.useApp();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-staff"],
    queryFn: async () => {
      const res = await api.get<UsersResponse>("/users?role=ADMIN&limit=50");
      return res.data;
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (userId: string) => {
      await api.patch(`/users/${userId}/role`, { role: "BUYER" });
    },
    onSuccess: () => {
      message.success("Đã thu hồi quyền ADMIN (chuyển về BUYER)");
      refetch();
    },
    onError: () => {
      message.error("Không thể thay đổi vai trò tài khoản");
    },
  });

  const columns: ColumnsType<StaffRow> = [
    {
      title: "Admin / Staff",
      key: "name",
      render: (_, record) => (
        <Space>
          <Avatar
            src={record.avatar || undefined}
            style={{ backgroundColor: "#0c1738", color: "#c8f526" }}
            icon={<SafetyCertificateOutlined />}
          />
          <div>
            <Text strong>{record.name || "Admin"}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.email}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Role",
      dataIndex: "role",
      width: 110,
      render: (role: string) => <Tag color="blue">{role}</Tag>,
    },
    {
      title: "Added",
      dataIndex: "createdAt",
      width: 140,
      render: (d: string) => new Date(d).toLocaleDateString("vi-VN"),
    },
    {
      title: "Actions",
      width: 160,
      render: (_, record) => (
        <Popconfirm
          title="Thu hồi quyền ADMIN và đưa về BUYER?"
          onConfirm={() => revokeMutation.mutate(record.id)}
          okButtonProps={{ danger: true }}
        >
          <Button size="small" danger>
            Revoke Admin
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>
          Staff & Admin Access
        </Title>
        <Text type="secondary">
          Để thêm nhân sự mới, người dùng đăng nhập qua Clerk rồi bạn cấp quyền từ mục Customers.
        </Text>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={data?.users ?? []}
          rowKey="id"
          loading={isLoading}
          pagination={false}
        />
      </Card>
    </div>
  );
}
