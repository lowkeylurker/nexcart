'use client';

import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Table,
  Card,
  Input,
  Select,
  Button,
  Space,
  Typography,
  Image,
  Tag,
  Popconfirm,
  message,
  Row,
  Col,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import type { FilterValue, SorterResult } from 'antd/es/table/interface';
import { api } from '@/lib/api';

const { Title, Text } = Typography;

// Types
interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';
  images: { url: string }[];
  category: { id: string; name: string } | null;
  shop: { id: string; name: string } | null;
  createdAt: string;
}

interface Category {
  id: string;
  name: string;
}

interface ProductsResponse {
  data: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface CategoriesResponse {
  data: Category[];
}

interface TableParams {
  pagination: TablePaginationConfig;
  sortField?: string;
  sortOrder?: string;
  filters?: Record<string, FilterValue | null>;
}

// Status colors
const statusColors: Record<Product['status'], string> = {
  ACTIVE: 'green',
  DRAFT: 'orange',
  ARCHIVED: 'default',
};

export default function ProductsPage() {
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
  const [tableParams, setTableParams] = useState<TableParams>({
    pagination: {
      current: 1,
      pageSize: 10,
    },
  });

  // Fetch products
  const {
    data: productsData,
    isLoading: productsLoading,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: [
      'products',
      tableParams.pagination.current,
      tableParams.pagination.pageSize,
      searchText,
      selectedCategory,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', String(tableParams.pagination.current || 1));
      params.append('limit', String(tableParams.pagination.pageSize || 10));
      
      if (searchText) {
        params.append('search', searchText);
      }
      
      if (selectedCategory) {
        params.append('categoryId', selectedCategory);
      }
      
      const response = await api.get<ProductsResponse>(`/catalog/products?${params.toString()}`);
      return response.data;
    },
  });

  // Fetch categories for filter
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await api.get<CategoriesResponse>('/categories');
      return response.data;
    },
  });

  // Handle table change (pagination, filters, sorting)
  const handleTableChange = useCallback(
    (
      pagination: TablePaginationConfig,
      filters: Record<string, FilterValue | null>,
      sorter: SorterResult<Product> | SorterResult<Product>[]
    ) => {
      const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter;
      setTableParams({
        pagination,
        filters,
        sortField: singleSorter?.field as string | undefined,
        sortOrder: singleSorter?.order as string | undefined,
      });
    },
    []
  );

  // Handle search
  const handleSearch = useCallback((value: string) => {
    setSearchText(value);
    setTableParams((prev) => ({
      ...prev,
      pagination: { ...prev.pagination, current: 1 },
    }));
  }, []);

  // Handle category filter
  const handleCategoryChange = useCallback((value: string | undefined) => {
    setSelectedCategory(value);
    setTableParams((prev) => ({
      ...prev,
      pagination: { ...prev.pagination, current: 1 },
    }));
  }, []);

  // Handle delete
  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/products/${id}`);
        message.success('Product deleted successfully');
        refetchProducts();
      } catch {
        message.error('Failed to delete product');
      }
    },
    [refetchProducts]
  );

  // Table columns
  const columns: ColumnsType<Product> = [
    {
      title: 'Image',
      dataIndex: 'images',
      key: 'images',
      width: 80,
      render: (images: Product['images']) => (
        <Image
          src={images?.[0]?.url || '/placeholder.png'}
          alt="Product"
          width={50}
          height={50}
          style={{ objectFit: 'cover', borderRadius: 4 }}
          fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYzMPBHMDBsayhILEqEO4DxG0txmrERhM29nYGBddr//5/DGRjYNRkY/l7////39v///y4Dmn+LgesAQNDLLzNKkAAAAOZlWElmTU0AKgAAAAgAAAAAAAAA0lOTAAABbmlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iWE1QIENvcmUgNi4wLjAiPgogICA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPgogICAgICA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIi8+CiAgIDwvcmRmOlJERj4KPC94OnhtcG1ldGE+Chle4QcAAAA0SURBVHgB7cEBDQAAAMKg909tDjegAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAEEAAQNLWgAAAABJRU5ErkJggg=="
        />
      ),
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
      render: (name: string, record: Product) => (
        <div>
          <Text strong>{name}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.slug}
          </Text>
        </div>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      sorter: true,
      width: 150,
      render: (price: number, record: Product) => (
        <div>
          <Text strong>${price.toFixed(2)}</Text>
          {record.compareAtPrice && record.compareAtPrice > price && (
            <>
              <br />
              <Text delete type="secondary" style={{ fontSize: 12 }}>
                ${record.compareAtPrice.toFixed(2)}
              </Text>
            </>
          )}
        </div>
      ),
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      sorter: true,
      width: 100,
      render: (stock: number) => (
        <Text type={stock <= 10 ? 'danger' : stock <= 50 ? 'warning' : undefined}>
          {stock}
        </Text>
      ),
    },
    {
      title: 'Shop',
      dataIndex: 'shop',
      key: 'shop',
      width: 150,
      render: (shop: Product['shop']) => shop?.name || '-',
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      width: 150,
      render: (category: Product['category']) =>
        category ? <Tag>{category.name}</Tag> : '-',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: Product['status']) => (
        <Tag color={statusColors[status]}>{status}</Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record: Product) => (
        <Space size="small">
          <Tooltip title="Edit">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                // TODO: Navigate to edit page
                message.info(`Edit product: ${record.id}`);
              }}
            />
          </Tooltip>
          <Popconfirm
            title="Delete Product"
            description="Are you sure you want to delete this product?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
            okButtonProps={{ danger: true }}
          >
            <Tooltip title="Delete">
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
              />
            </Tooltip>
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
            Products
          </Title>
        </Col>
        <Col>
          <Button type="primary" icon={<PlusOutlined />}>
            Add Product
          </Button>
        </Col>
      </Row>

      <Card style={{ marginBottom: 24 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Input.Search
              placeholder="Search products..."
              allowClear
              onSearch={handleSearch}
              prefix={<SearchOutlined />}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Filter by category"
              allowClear
              style={{ width: '100%' }}
              value={selectedCategory}
              onChange={handleCategoryChange}
              options={categoriesData?.data?.map((cat) => ({
                label: cat.name,
                value: cat.id,
              }))}
            />
          </Col>
          <Col>
            <Tooltip title="Refresh">
              <Button
                icon={<ReloadOutlined />}
                onClick={() => refetchProducts()}
              />
            </Tooltip>
          </Col>
        </Row>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={productsData?.data || []}
          rowKey="id"
          loading={productsLoading}
          pagination={{
            ...tableParams.pagination,
            total: productsData?.meta?.total || 0,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} products`,
          }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
        />
      </Card>
    </div>
  );
}
