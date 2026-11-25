"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import {
  Layout,
  Menu,
  Dropdown,
  Avatar,
  Space,
  Button,
  Spin,
  Result,
  theme,
} from "antd";
import type { MenuProps } from "antd";
import {
  DashboardOutlined,
  ShoppingOutlined,
  AppstoreOutlined,
  TagsOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  MessageOutlined,
  UserOutlined,
  TeamOutlined,
  SettingOutlined,
  SafetyCertificateOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import { api, registerClerkTokenGetter } from "@/lib/api";

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>["items"][number];

function getItem(
  label: React.ReactNode,
  key: string,
  icon?: React.ReactNode,
  children?: MenuItem[],
): MenuItem {
  return {
    key,
    icon,
    children,
    label,
  } as MenuItem;
}

const menuItems: MenuItem[] = [
  getItem("Dashboard", "/", <DashboardOutlined />),
  getItem("Catalog", "/catalog", <AppstoreOutlined />, [
    getItem("Products", "/catalog/products", <ShoppingOutlined />),
    getItem("Categories", "/catalog/categories", <TagsOutlined />),
    getItem("Brands", "/catalog/brands", <ShopOutlined />),
  ]),
  getItem("Orders", "/orders", <ShoppingCartOutlined />),
  getItem("Chat", "/chat", <MessageOutlined />),
  getItem("Users", "/users", <TeamOutlined />, [
    getItem("Customers", "/users/customers", <UserOutlined />),
  ]),
  getItem("System", "/system", <SettingOutlined />, [
    getItem("Settings", "/system/settings", <SettingOutlined />),
    getItem("Staff", "/system/staff", <SafetyCertificateOutlined />),
  ]),
];

function getOpenKeys(pathname: string): string[] {
  const keys: string[] = [];
  const parts = pathname.split("/").filter(Boolean);
  let currentPath = "";
  for (const part of parts) {
    currentPath += `/${part}`;
    keys.push(currentPath);
  }
  return keys;
}

interface ProfileResponse {
  user?: {
    id: string;
    email: string;
    name: string;
    avatar: string | null;
    role?: string;
  };
}

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const { signOut } = useClerk();
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  useEffect(() => {
    registerClerkTokenGetter(() => getToken());
    return () => registerClerkTokenGetter(null);
  }, [getToken]);

  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileError,
  } = useQuery({
    queryKey: ["admin-profile"],
    queryFn: async () => {
      const res = await api.get<ProfileResponse>("/users/profile");
      return res.data;
    },
    enabled: isLoaded && !!isSignedIn,
    retry: false,
  });

  const handleLogout = async () => {
    await signOut({ redirectUrl: "/login" });
  };

  if (!isLoaded || (isSignedIn && profileLoading)) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#eff2f6",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  const dbRole = profile?.user?.role;
  const isAdmin = dbRole === "ADMIN";

  if (isSignedIn && (profileError || (profile && !isAdmin))) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#eff2f6",
          padding: 24,
        }}
      >
        <Result
          status="403"
          title="Không có quyền quản trị (ADMIN)"
          subTitle="Tài khoản Clerk hiện tại chưa có quyền ADMIN trong hệ thống NexCart Backend."
          extra={
            <Button type="primary" onClick={handleLogout}>
              Đăng xuất
            </Button>
          }
        />
      </div>
    );
  }

  const userMenuItems: MenuProps["items"] = [
    {
      key: "settings",
      icon: <SettingOutlined />,
      label: "Store Settings",
      onClick: () => router.push("/system/settings"),
    },
    { type: "divider" },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Logout",
      danger: true,
      onClick: handleLogout,
    },
  ];

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    router.push(key);
  };

  const openKeys = getOpenKeys(pathname);
  const selectedKeys = [pathname];
  const displayName =
    profile?.user?.name ||
    clerkUser?.fullName ||
    clerkUser?.primaryEmailAddress?.emailAddress ||
    "Admin";

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={256}
        style={{
          overflow: "auto",
          height: "100vh",
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
        }}
      >
        <div
          style={{
            height: 64,
            margin: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
          }}
        >
          <Link
            href="/"
            style={{ display: "flex", alignItems: "center", gap: 12 }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                backgroundColor: "#c8f526",
                borderRadius: 4,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ShoppingOutlined style={{ color: "#0c1738", fontSize: 18 }} />
            </div>
            {!collapsed && (
              <span
                style={{
                  color: "#f8f9fb",
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "-0.01em",
                }}
              >
                NexCart Badminton
              </span>
            )}
          </Link>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout
        style={{
          marginLeft: collapsed ? 80 : 256,
          transition: "margin-left 0.2s",
        }}
      >
        <Header
          style={{
            padding: "0 24px",
            background: colorBgContainer,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 1,
            borderBottom: "1px solid #d5d9e2",
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, width: 64, height: 64 }}
          />
          <Space size="middle">
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: "pointer" }}>
                <Avatar
                  src={profile?.user?.avatar || clerkUser?.imageUrl}
                  style={{ backgroundColor: "#0c1738", color: "#c8f526" }}
                  icon={<UserOutlined />}
                />
                <span style={{ fontWeight: 500 }}>{displayName}</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content
          style={{
            margin: 24,
            padding: 24,
            minHeight: 280,
            background: colorBgContainer,
            borderRadius: borderRadiusLG,
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
