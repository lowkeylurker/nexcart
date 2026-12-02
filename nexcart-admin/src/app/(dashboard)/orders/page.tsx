"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Drawer,
  Input,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { EyeOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

type OrderStatusType =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPING"
  | "SUCCESS"
  | "FAIL"
  | "CANCELLED";

interface OrderItemRow {
  id: number;
  quantity: number;
  priceAtPurchase: number;
  productVariant: {
    sku: string;
    name: string;
    product: { id: number; name: string };
  };
}

interface AdminOrderRow {
  id: number;
  orderCode: string;
  status: OrderStatusType;
  allowedTransitions: OrderStatusType[];
  payment: { method: string } | null;
  finalPrice: number;
  shippingFee: number;
  shippingMethod: string;
  note: string | null;
  createdAt: string;
  buyer: {
    name: string | null;
    user: { name: string | null; email: string };
  };
  buyerAddress: {
    address: string;
    wardCode: string;
  };
  orderItems: OrderItemRow[];
}

interface OrdersResponse {
  orders: AdminOrderRow[];
  total: number;
  page: number;
  limit: number;
}

const statusColors: Record<OrderStatusType, string> = {
  PENDING: "orange",
  CONFIRMED: "blue",
  SHIPPING: "cyan",
  SUCCESS: "green",
  FAIL: "red",
  CANCELLED: "default",
};

const ORDER_STATUSES: OrderStatusType[] = [
  "PENDING",
  "CONFIRMED",
  "SHIPPING",
  "SUCCESS",
  "CANCELLED",
  "FAIL",
];

export default function OrdersPage() {
  const { message, modal } = App.useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 15,
  });
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRow | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: [
      "admin-orders",
      pagination.current,
      pagination.pageSize,
      search,
      statusFilter,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("page", String(pagination.current || 1));
      params.append("limit", String(pagination.pageSize || 15));
      if (search) params.append("search", search);
      if (statusFilter) params.append("status", statusFilter);
      const res = await api.get<OrdersResponse>(
        `/orders/admin?${params.toString()}`,
      );
      return res.data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: number;
      status: OrderStatusType;
    }) => {
      await api.patch(`/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      message.success("Đã cập nhật trạng thái đơn hàng");
      refetch();
      setSelectedOrder(null);
    },
    onError: () => {
      message.error("Không thể chuyển trạng thái đơn hàng này");
      refetch();
    },
  });

  const columns: ColumnsType<AdminOrderRow> = [
    {
      title: "Order Code",
      dataIndex: "orderCode",
      render: (code: string) => (
        <Text strong style={{ fontFamily: "var(--font-jetbrains-mono)" }}>
          {code}
        </Text>
      ),
    },
    {
      title: "Customer",
      key: "customer",
      render: (_, record) => (
        <div>
          <Text strong>
            {record.buyer.user.name || record.buyer.name || record.buyer.user.email}
          </Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.buyer.user.email}
          </Text>
        </div>
      ),
    },
    {
      title: "Total (VND)",
      dataIndex: "finalPrice",
      render: (price: number) => (
        <Text strong style={{ fontFamily: "var(--font-jetbrains-mono)" }}>
          {Number(price || 0).toLocaleString("vi-VN")}đ
        </Text>
      ),
    },
    {
      title: "Method",
      dataIndex: "shippingMethod",
      render: (method: string, record) => (
        <Tag>{method}{record.payment ? ` · ${record.payment.method}` : ""}</Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status: OrderStatusType, record) => (
        <Space wrap>
          <Tag color={statusColors[status]}>{status}</Tag>
          {record.allowedTransitions?.length > 0 && (
            <Select<OrderStatusType>
              size="small"
              placeholder="Cập nhật"
              disabled={statusMutation.isPending}
              style={{ width: 120 }}
              onChange={(nextStatus) => {
                const update = { id: record.id, status: nextStatus };
                if (nextStatus === "SUCCESS" && record.payment?.method === "COD") {
                  modal.confirm({
                    title: "Xác nhận đã giao hàng và thu tiền COD",
                    content: `Đã thu ${record.finalPrice.toLocaleString("vi-VN")}đ cho đơn ${record.orderCode}?`,
                    okText: "Đã thu tiền",
                    cancelText: "Quay lại",
                    onOk: () => statusMutation.mutateAsync(update),
                  });
                  return;
                }
                statusMutation.mutate(update);
              }}
              value={null}
              options={record.allowedTransitions.map((nextStatus) => ({
                label: nextStatus,
                value: nextStatus,
              }))}
            />
          )}
        </Space>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString("vi-VN"),
    },
    {
      title: "Detail",
      width: 80,
      render: (_, record) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => setSelectedOrder(record)}
        />
      ),
    },
  ];

  return (
    <div>
      <Title level={3} style={{ marginBottom: 24 }}>
        COD Orders Management
      </Title>

      <Card style={{ marginBottom: 20 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Input.Search
              placeholder="Tìm mã đơn hoặc email khách..."
              allowClear
              onSearch={(v) => {
                setSearch(v);
                setPagination((prev) => ({ ...prev, current: 1 }));
              }}
              prefix={<SearchOutlined />}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Trạng thái"
              allowClear
              style={{ width: "100%" }}
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPagination((prev) => ({ ...prev, current: 1 }));
              }}
              options={ORDER_STATUSES.map((s) => ({ label: s, value: s }))}
            />
          </Col>
          <Col>
            <Button icon={<ReloadOutlined />} onClick={() => refetch()} />
          </Col>
        </Row>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={data?.orders ?? []}
          rowKey="id"
          loading={isLoading}
          pagination={{
            ...pagination,
            total: data?.total ?? 0,
            showTotal: (t, r) => `${r[0]}-${r[1]} / ${t}`,
          }}
          onChange={(p) => setPagination(p)}
          scroll={{ x: 900 }}
        />
      </Card>

      <Drawer
        title={`Order ${selectedOrder?.orderCode ?? ""}`}
        open={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        size="large"
      >
        {selectedOrder && (
          <Space orientation="vertical" size="large" style={{ width: "100%" }}>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Status">
                <Tag color={statusColors[selectedOrder.status]}>
                  {selectedOrder.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Customer">
                {selectedOrder.buyer.user.name || selectedOrder.buyer.name} (
                {selectedOrder.buyer.user.email})
              </Descriptions.Item>
              <Descriptions.Item label="Delivery Address">
                {selectedOrder.buyerAddress.address}
              </Descriptions.Item>
              <Descriptions.Item label="Shipping / Note">
                {selectedOrder.shippingMethod} (Phí:{" "}
                {selectedOrder.shippingFee.toLocaleString("vi-VN")}đ) —{" "}
                {selectedOrder.note || "Không có ghi chú"}
              </Descriptions.Item>
              <Descriptions.Item label="Total Amount">
                <Text strong style={{ fontFamily: "var(--font-jetbrains-mono)" }}>
                  {selectedOrder.finalPrice.toLocaleString("vi-VN")}đ
                </Text>
              </Descriptions.Item>
            </Descriptions>

            <Table
              dataSource={selectedOrder.orderItems}
              rowKey="id"
              pagination={false}
              size="small"
              columns={[
                {
                  title: "Product",
                  render: (_, item) =>
                    `${item.productVariant.product.name} (${item.productVariant.name})`,
                },
                {
                  title: "SKU",
                  render: (_, item) => (
                    <Text style={{ fontFamily: "var(--font-jetbrains-mono)" }}>
                      {item.productVariant.sku}
                    </Text>
                  ),
                },
                { title: "Qty", dataIndex: "quantity", width: 60 },
                {
                  title: "Unit Price",
                  dataIndex: "priceAtPurchase",
                  render: (p: number) => `${p.toLocaleString("vi-VN")}đ`,
                },
              ]}
            />
          </Space>
        )}
      </Drawer>
    </div>
  );
}
