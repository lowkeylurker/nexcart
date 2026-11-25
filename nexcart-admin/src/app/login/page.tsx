"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SignIn, useAuth } from "@clerk/nextjs";
import { Card, Space, Spin, Typography } from "antd";
import { ShoppingOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;

export default function LoginPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace("/");
    }
  }, [isLoaded, isSignedIn, router]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#eff2f6",
        padding: 24,
      }}
    >
      <Card
        style={{
          width: "100%",
          maxWidth: 440,
          borderColor: "#b7bcc7",
        }}
      >
        <Space
          orientation="vertical"
          size="large"
          style={{ width: "100%", textAlign: "center" }}
        >
          <div>
            <div
              style={{
                width: 48,
                height: 48,
                backgroundColor: "#c8f526",
                borderRadius: 4,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 12px",
                border: "1px solid #0c1738",
              }}
            >
              <ShoppingOutlined style={{ color: "#0c1738", fontSize: 24 }} />
            </div>
            <Title level={3} style={{ margin: 0, color: "#0c1738" }}>
              NexCart Badminton Admin
            </Title>
            <Text type="secondary">
              Đăng nhập tài khoản Clerk có quyền ADMIN để quản trị cửa hàng
            </Text>
          </div>

          {!isLoaded ? (
            <div style={{ padding: 32 }}>
              <Spin size="large" />
            </div>
          ) : (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <SignIn routing="hash" fallbackRedirectUrl="/" />
            </div>
          )}
        </Space>
      </Card>
    </div>
  );
}
