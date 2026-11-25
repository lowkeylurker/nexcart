"use client";

import { useState, useCallback } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Table,
  Card,
  Input,
  InputNumber,
  Select,
  Button,
  Space,
  Typography,
  Image,
  Tag,
  Popconfirm,
  Modal,
  Drawer,
  Form,
  App,
  Row,
  Col,
  Tooltip,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

interface ProductVariantSummary {
  id: number;
  sku: string;
  name: string;
  price: number;
  discount: number;
  stock: number;
}

interface ProductItem {
  id: number;
  sku: string;
  name: string;
  slug: string;
  price: number;
  thumbnailUrl: string;
  status: string;
  rating: number;
  sold: number;
  categoryId: number;
  brandId: number;
  categoryName?: string;
  brandName?: string;
  variantCount: number;
  stock: number;
  variants: ProductVariantSummary[];
}

interface ProductsResponse {
  products: ProductItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface CategoryItem {
  id: number;
  name: string;
}

interface BrandItem {
  id: number;
  name: string;
}

interface CreateFormValues {
  name: string;
  slug: string;
  sku: string;
  description: string;
  thumbnailUrl: string;
  categoryId: number;
  brandId: number;
  price: number;
  variantSku: string;
  variantName: string;
  discount: number;
  weight: number;
  initialStock: number;
}

interface EditFormValues {
  name: string;
  slug: string;
  thumbnailUrl: string;
  categoryId: number;
  brandId: number;
  defaultVariantPrice?: number;
  defaultVariantDiscount?: number;
}

interface AdjustStockValues {
  sku: string;
  delta: number;
  reason: string;
}

export default function ProductsPage() {
  const { message } = App.useApp();
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [stockProduct, setStockProduct] = useState<ProductItem | null>(null);

  const [createForm] = Form.useForm<CreateFormValues>();
  const [editForm] = Form.useForm<EditFormValues>();
  const [stockForm] = Form.useForm<AdjustStockValues>();

  const {
    data: productsData,
    isLoading: productsLoading,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: [
      "admin-products",
      pagination.current,
      pagination.pageSize,
      searchText,
      selectedCategory,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("page", String(pagination.current || 1));
      params.append("limit", String(pagination.pageSize || 10));
      if (searchText) params.append("search", searchText);
      if (selectedCategory) params.append("categoryId", String(selectedCategory));
      const res = await api.get<ProductsResponse>(
        `/catalog/products?${params.toString()}`,
      );
      return res.data;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const res = await api.get<CategoryItem[]>("/categories");
      return res.data;
    },
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["admin-brands"],
    queryFn: async () => {
      const res = await api.get<BrandItem[]>("/brands");
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: CreateFormValues) => {
      await api.post("/catalog/products", {
        name: values.name,
        slug: values.slug,
        sku: values.sku,
        description: values.description,
        price: values.price,
        thumbnailUrl: values.thumbnailUrl,
        images: [values.thumbnailUrl],
        categoryId: values.categoryId,
        brandId: values.brandId,
        variants: [
          {
            sku: values.variantSku,
            name: values.variantName,
            priceOverride: values.price,
            discount: values.discount ?? 0,
            imageUrl: values.thumbnailUrl,
            weight: values.weight ?? 83,
            length: 68,
            width: 24,
            height: 4,
            initialStock: values.initialStock ?? 0,
          },
        ],
      });
    },
    onSuccess: () => {
      message.success("Tạo sản phẩm thành công");
      setCreateOpen(false);
      createForm.resetFields();
      refetchProducts();
    },
    onError: () => {
      message.error("Không thể tạo sản phẩm (kiểm tra trùng slug/SKU)");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: EditFormValues) => {
      if (!editingProduct) return;
      await api.put(`/catalog/products/${editingProduct.id}`, values);
    },
    onSuccess: () => {
      message.success("Cập nhật sản phẩm thành công");
      setEditingProduct(null);
      refetchProducts();
    },
    onError: () => {
      message.error("Cập nhật sản phẩm thất bại");
    },
  });

  const adjustStockMutation = useMutation({
    mutationFn: async (values: AdjustStockValues) => {
      await api.put(`/inventory/${encodeURIComponent(values.sku)}/adjust`, {
        delta: values.delta,
        reason: values.reason,
      });
    },
    onSuccess: () => {
      message.success("Điều chỉnh tồn kho thành công");
      stockForm.resetFields();
      setStockProduct(null);
      refetchProducts();
    },
    onError: () => {
      message.error("Không thể điều chỉnh tồn kho (kiểm tra số giữ chỗ)");
    },
  });

  const handlePublish = useCallback(
    async (id: number) => {
      try {
        await api.post(`/catalog/products/${id}/publish`);
        message.success("Sản phẩm hợp lệ và đã sẵn sàng hiển thị");
        refetchProducts();
      } catch {
        message.error("Không thể publish sản phẩm");
      }
    },
    [message, refetchProducts],
  );

  const handleDelete = useCallback(
    async (id: number) => {
      try {
        await api.delete(`/catalog/products/${id}`);
        message.success("Đã xóa sản phẩm");
        refetchProducts();
      } catch {
        message.error("Xóa sản phẩm thất bại");
      }
    },
    [message, refetchProducts],
  );

  const openEditModal = (record: ProductItem) => {
    setEditingProduct(record);
    const firstVar = record.variants?.[0];
    editForm.setFieldsValue({
      name: record.name,
      slug: record.slug,
      thumbnailUrl: record.thumbnailUrl,
      categoryId: record.categoryId,
      brandId: record.brandId,
      defaultVariantPrice: firstVar?.price ?? record.price,
      defaultVariantDiscount: firstVar?.discount ?? 0,
    });
  };

  const openStockDrawer = (record: ProductItem) => {
    setStockProduct(record);
    stockForm.setFieldsValue({
      sku: record.variants?.[0]?.sku || "",
      delta: 5,
      reason: "Nhập thêm hàng vào kho",
    });
  };

  const columns: ColumnsType<ProductItem> = [
    {
      title: "Image",
      dataIndex: "thumbnailUrl",
      key: "thumbnailUrl",
      width: 72,
      render: (url: string) => (
        <Image
          src={url || "/images/hero-racket.jpg"}
          alt="Product"
          width={48}
          height={48}
          style={{ objectFit: "cover", borderRadius: 4 }}
        />
      ),
    },
    {
      title: "Product",
      dataIndex: "name",
      key: "name",
      render: (name: string, record) => (
        <div>
          <Text strong>{name}</Text>
          <br />
          <Text
            type="secondary"
            style={{ fontSize: 12, fontFamily: "var(--font-jetbrains-mono)" }}
          >
            {record.sku} · {record.variantCount} variant(s)
          </Text>
        </div>
      ),
    },
    {
      title: "Category / Brand",
      key: "taxonomies",
      width: 180,
      render: (_, record) => (
        <Space size={4} wrap>
          <Tag>{record.categoryName || "-"}</Tag>
          <Tag color="blue">{record.brandName || "-"}</Tag>
        </Space>
      ),
    },
    {
      title: "Min Price",
      dataIndex: "price",
      key: "price",
      width: 140,
      render: (price: number) => (
        <Text strong style={{ fontFamily: "var(--font-jetbrains-mono)" }}>
          {Number(price || 0).toLocaleString("vi-VN")}đ
        </Text>
      ),
    },
    {
      title: "Stock",
      dataIndex: "stock",
      key: "stock",
      width: 90,
      render: (stock: number) => (
        <Tag
          color={stock <= 5 ? "red" : stock <= 15 ? "orange" : "green"}
          style={{ fontFamily: "var(--font-jetbrains-mono)" }}
        >
          {stock}
        </Tag>
      ),
    },
    {
      title: "Sold",
      dataIndex: "sold",
      key: "sold",
      width: 80,
      render: (sold: number) => (
        <Text style={{ fontFamily: "var(--font-jetbrains-mono)" }}>{sold}</Text>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 160,
      fixed: "right",
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Edit Product">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
            />
          </Tooltip>
          <Tooltip title="Adjust SKU Stock">
            <Button
              type="text"
              size="small"
              icon={<InboxOutlined />}
              onClick={() => openStockDrawer(record)}
            />
          </Tooltip>
          <Tooltip title="Validate & Publish">
            <Button
              type="text"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handlePublish(record.id)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete Product"
            description="Xóa mềm sản phẩm này khỏi danh mục?"
            onConfirm={() => handleDelete(record.id)}
            okText="Xóa"
            cancelText="Hủy"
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
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>
            Products & Inventory
          </Title>
        </Col>
        <Col>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setCreateOpen(true)}
          >
            Add Product
          </Button>
        </Col>
      </Row>

      <Card style={{ marginBottom: 20 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Input.Search
              placeholder="Tìm theo tên hoặc SKU..."
              allowClear
              onSearch={(val) => {
                setSearchText(val);
                setPagination((prev) => ({ ...prev, current: 1 }));
              }}
              prefix={<SearchOutlined />}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Lọc theo danh mục"
              allowClear
              style={{ width: "100%" }}
              value={selectedCategory}
              onChange={(val) => {
                setSelectedCategory(val);
                setPagination((prev) => ({ ...prev, current: 1 }));
              }}
              options={categories.map((cat) => ({
                label: cat.name,
                value: cat.id,
              }))}
            />
          </Col>
          <Col>
            <Button icon={<ReloadOutlined />} onClick={() => refetchProducts()} />
          </Col>
        </Row>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={productsData?.products ?? []}
          rowKey="id"
          loading={productsLoading}
          pagination={{
            ...pagination,
            total: productsData?.total ?? 0,
            showSizeChanger: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} / ${total}`,
          }}
          onChange={(p) => setPagination(p)}
          scroll={{ x: 1000 }}
        />
      </Card>

      {/* Create Product Modal */}
      <Modal
        title="Add Badminton Product"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={createMutation.isPending}
        width={680}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={(v) => createMutation.mutate(v)}
          initialValues={{
            thumbnailUrl: "/images/hero-racket.jpg",
            discount: 0,
            weight: 83,
            initialStock: 10,
          }}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="name" label="Product Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="slug" label="Slug" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="sku" label="Product Code / SKU" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="thumbnailUrl" label="Image URL" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="categoryId" label="Category" rules={[{ required: true }]}>
                <Select
                  options={categories.map((c) => ({ label: c.name, value: c.id }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="brandId" label="Brand" rules={[{ required: true }]}>
                <Select options={brands.map((b) => ({ label: b.name, value: b.id }))} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="description" label="Description" rules={[{ required: true }]}>
                <Input.TextArea rows={2} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="variantSku" label="First Variant SKU" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="variantName" label="Variant Spec (e.g. 4U-G5)" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="price" label="Price (VND)" rules={[{ required: true }]}>
                <InputNumber style={{ width: "100%" }} min={0} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="discount" label="Discount (%)">
                <InputNumber style={{ width: "100%" }} min={0} max={100} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="weight" label="Weight (gram)" rules={[{ required: true }]}>
                <InputNumber style={{ width: "100%" }} min={1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="initialStock" label="Initial Stock" rules={[{ required: true }]}>
                <InputNumber style={{ width: "100%" }} min={0} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Edit Product Modal */}
      <Modal
        title={`Edit Product: ${editingProduct?.name ?? ""}`}
        open={!!editingProduct}
        onCancel={() => setEditingProduct(null)}
        onOk={() => editForm.submit()}
        confirmLoading={updateMutation.isPending}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={(v) => updateMutation.mutate(v)}
        >
          <Form.Item name="name" label="Product Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="Slug" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="thumbnailUrl" label="Thumbnail URL" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="categoryId" label="Category" rules={[{ required: true }]}>
                <Select
                  options={categories.map((c) => ({ label: c.name, value: c.id }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="brandId" label="Brand" rules={[{ required: true }]}>
                <Select options={brands.map((b) => ({ label: b.name, value: b.id }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="defaultVariantPrice" label="Primary Variant Price (VND)">
                <InputNumber style={{ width: "100%" }} min={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="defaultVariantDiscount" label="Discount (%)">
                <InputNumber style={{ width: "100%" }} min={0} max={100} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Inventory Stock Adjust Drawer */}
      <Drawer
        title={`Adjust Stock — ${stockProduct?.name ?? ""}`}
        open={!!stockProduct}
        onClose={() => setStockProduct(null)}
        size="default"
      >
        <Form
          form={stockForm}
          layout="vertical"
          onFinish={(v) => adjustStockMutation.mutate(v)}
        >
          <Form.Item name="sku" label="Select Variant SKU" rules={[{ required: true }]}>
            <Select
              options={(stockProduct?.variants ?? []).map((v) => ({
                label: `${v.sku} (${v.name}) — Stock: ${v.stock}`,
                value: v.sku,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="delta"
            label="Delta (+ thêm kho / - xuất kho)"
            rules={[{ required: true }]}
          >
            <InputNumber style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="reason" label="Reason" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={adjustStockMutation.isPending}
            block
          >
            Apply Stock Adjustment
          </Button>
        </Form>
      </Drawer>
    </div>
  );
}
