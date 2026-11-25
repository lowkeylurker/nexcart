"use client";

import { useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Row,
  Spin,
  Tag,
  Typography,
} from "antd";
import { SaveOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

interface StoreProfileResponse {
  id: number;
  name: string;
  description: string | null;
  logoUrl: string | null;
  phone: string;
  status: string;
  address: {
    id: number;
    address: string;
    provinceId: number;
    districtId: number;
    wardCode: string;
  } | null;
  stats: {
    productCount: number;
  };
}

interface StoreFormValues {
  name: string;
  description?: string;
  logoUrl?: string;
  phone: string;
  address: string;
  provinceId: number;
  districtId: number;
  wardCode: string;
}

export default function SettingsPage() {
  const { message } = App.useApp();
  const [form] = Form.useForm<StoreFormValues>();

  const { data: store, isLoading, refetch } = useQuery({
    queryKey: ["admin-store-profile"],
    queryFn: async () => {
      const res = await api.get<StoreProfileResponse>("/store");
      return res.data;
    },
  });

  useEffect(() => {
    if (store) {
      form.setFieldsValue({
        name: store.name,
        description: store.description || "",
        logoUrl: store.logoUrl || "",
        phone: store.phone,
        address: store.address?.address || "",
        provinceId: store.address?.provinceId ?? 202,
        districtId: store.address?.districtId ?? 1444,
        wardCode: store.address?.wardCode ?? "20314",
      });
    }
  }, [store, form]);

  const updateMutation = useMutation({
    mutationFn: async (values: StoreFormValues) => {
      await api.put("/store", values);
    },
    onSuccess: () => {
      message.success("Đã cập nhật thông tin cửa hàng");
      refetch();
    },
    onError: () => {
      message.error("Lưu cài đặt cửa hàng thất bại");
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
    <div style={{ maxWidth: 820 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Store Settings (Single-Shop)
          </Title>
          <Text type="secondary">
            Thông tin cửa hàng chính thức & địa chỉ kho gửi GHN/GHTK
          </Text>
        </div>
        {store && (
          <Tag color="green">
            {store.status} · {store.stats?.productCount ?? 0} sản phẩm
          </Tag>
        )}
      </div>

      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => updateMutation.mutate(v)}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="name" label="Store Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="phone" label="Hotline" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="description" label="Store Description">
                <Input.TextArea rows={3} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="logoUrl" label="Logo URL">
                <Input />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                name="address"
                label="Warehouse Street Address"
                rules={[{ required: true }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="provinceId"
                label="GHN Province ID"
                rules={[{ required: true }]}
              >
                <InputNumber style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="districtId"
                label="GHN District ID"
                rules={[{ required: true }]}
              >
                <InputNumber style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="wardCode"
                label="GHN Ward Code"
                rules={[{ required: true }]}
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Button
            type="primary"
            htmlType="submit"
            icon={<SaveOutlined />}
            loading={updateMutation.isPending}
          >
            Save Store Profile
          </Button>
        </Form>
      </Card>
    </div>
  );
}
