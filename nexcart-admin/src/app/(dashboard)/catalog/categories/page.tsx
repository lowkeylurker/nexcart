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

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  isLeaf: boolean;
  parentId: number | null;
}

interface CategoryFormValues {
  name: string;
  slug: string;
  description?: string;
}

export default function CategoriesPage() {
  const { message } = App.useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [form] = Form.useForm<CategoryFormValues>();

  const { data: categories = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-categories-list"],
    queryFn: async () => {
      const res = await api.get<CategoryRow[]>("/categories");
      return res.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: CategoryFormValues) => {
      if (editing) {
        await api.put(`/categories/${editing.id}`, values);
      } else {
        await api.post("/categories", values);
      }
    },
    onSuccess: () => {
      message.success(editing ? "Đã cập nhật danh mục" : "Đã tạo danh mục");
      setModalOpen(false);
      setEditing(null);
      form.resetFields();
      refetch();
    },
    onError: () => {
      message.error("Lưu danh mục thất bại (kiểm tra trùng slug)");
    },
  });

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/categories/${id}`);
      message.success("Đã xóa danh mục");
      refetch();
    } catch {
      message.error("Xóa danh mục thất bại");
    }
  };

  const columns: ColumnsType<CategoryRow> = [
    {
      title: "ID",
      dataIndex: "id",
      width: 70,
    },
    {
      title: "Name",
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
      title: "Description",
      dataIndex: "description",
      render: (desc: string | null) => desc || "-",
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
              form.setFieldsValue({
                name: record.name,
                slug: record.slug,
                description: record.description || "",
              });
              setModalOpen(true);
            }}
          />
          <Popconfirm
            title="Xóa danh mục?"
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
          Categories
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
          Add Category
        </Button>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={categories}
          rowKey="id"
          loading={isLoading}
          pagination={false}
        />
      </Card>

      <Modal
        title={editing ? "Edit Category" : "Add Category"}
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
          <Form.Item name="name" label="Category Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="Slug" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
