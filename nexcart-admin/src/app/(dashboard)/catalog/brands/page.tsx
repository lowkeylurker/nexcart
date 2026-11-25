"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

interface BrandRow {
  id: number;
  name: string;
  slug: string;
}

interface BrandFormValues {
  name: string;
  slug: string;
}

export default function BrandsPage() {
  const { message } = App.useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BrandRow | null>(null);
  const [form] = Form.useForm<BrandFormValues>();

  const { data: brands = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-brands-list"],
    queryFn: async () => {
      const res = await api.get<BrandRow[]>("/brands");
      return res.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: BrandFormValues) => {
      if (editing) {
        await api.put(`/brands/${editing.id}`, values);
      } else {
        await api.post("/brands", values);
      }
    },
    onSuccess: () => {
      message.success(editing ? "Đã cập nhật thương hiệu" : "Đã tạo thương hiệu");
      setModalOpen(false);
      setEditing(null);
      form.resetFields();
      refetch();
    },
    onError: () => {
      message.error("Lưu thương hiệu thất bại (kiểm tra trùng slug)");
    },
  });

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/brands/${id}`);
      message.success("Đã xóa thương hiệu");
      refetch();
    } catch {
      message.error("Xóa thương hiệu thất bại");
    }
  };

  const columns: ColumnsType<BrandRow> = [
    {
      title: "ID",
      dataIndex: "id",
      width: 70,
    },
    {
      title: "Brand Name",
      dataIndex: "name",
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      title: "Slug",
      dataIndex: "slug",
      render: (slug: string) => (
        <Tag style={{ fontFamily: "var(--font-jetbrains-mono)" }}>{slug}</Tag>
      ),
    },
    {
      title: "Actions",
      width: 120,
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditing(record);
              form.setFieldsValue({ name: record.name, slug: record.slug });
              setModalOpen(true);
            }}
          />
          <Popconfirm
            title="Xóa thương hiệu?"
            onConfirm={() => handleDelete(record.id)}
            okButtonProps={{ danger: true }}
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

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
          Brands
        </Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditing(null);
            form.resetFields();
            setModalOpen(true);
          }}
        >
          Add Brand
        </Button>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={brands}
          rowKey="id"
          loading={isLoading}
          pagination={false}
        />
      </Card>

      <Modal
        title={editing ? "Edit Brand" : "Add Brand"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => saveMutation.mutate(v)}
        >
          <Form.Item name="name" label="Brand Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="Slug" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
