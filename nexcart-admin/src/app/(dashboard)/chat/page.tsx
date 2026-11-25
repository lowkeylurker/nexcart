"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  App,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Input,
  Row,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import {
  MessageOutlined,
  ReloadOutlined,
  SendOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

interface ChatParticipantUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
}

interface AdminConversation {
  id: string;
  buyerId: string;
  shopId: number;
  lastMessageAt: string | null;
  lastMessageSnippet: string | null;
  unreadCount: number;
  buyer?: {
    id: string;
    user?: ChatParticipantUser;
  };
  shop?: {
    id: number;
    name: string;
  };
}

interface ConversationsResponse {
  conversations: AdminConversation[];
  total: number;
}

interface ChatMessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: "TEXT" | "IMAGE" | "PRODUCT_CARD";
  isRead: boolean;
  createdAt: string;
  sender?: ChatParticipantUser;
}

interface MessagesResponse {
  messages: ChatMessageItem[];
  total: number;
}

interface ProfileResponse {
  user?: {
    id: string;
  };
}

export default function AdminChatPage() {
  const { message: messageApi } = App.useApp();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["admin-profile"],
    queryFn: async () => {
      const res = await api.get<ProfileResponse>("/users/profile");
      return res.data;
    },
    staleTime: 60_000,
  });

  const {
    data: conversationsData,
    isLoading: loadingConversations,
    refetch: refetchConversations,
  } = useQuery({
    queryKey: ["admin-chat-conversations"],
    queryFn: async () => {
      const res = await api.get<ConversationsResponse>(
        "/chat/conversations?page=1&limit=50",
      );
      return res.data;
    },
    refetchInterval: 5000,
  });

  const conversations = conversationsData?.conversations ?? [];
  const effectiveSelectedId = selectedId ?? conversations[0]?.id ?? null;
  const activeConversation = conversations.find(
    (c) => c.id === effectiveSelectedId,
  );

  const { data: messagesData, isLoading: loadingMessages } = useQuery({
    queryKey: ["admin-chat-messages", effectiveSelectedId],
    queryFn: async () => {
      const res = await api.get<MessagesResponse>(
        `/chat/conversations/${effectiveSelectedId}/messages?page=1&limit=100`,
      );
      return res.data;
    },
    enabled: !!effectiveSelectedId,
    refetchInterval: 4000,
  });

  const messages = messagesData?.messages ?? [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, effectiveSelectedId]);

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!effectiveSelectedId) return;
      const res = await api.post(
        `/chat/conversations/${effectiveSelectedId}/messages`,
        {
          content,
          type: "TEXT",
        },
      );
      return res.data;
    },
    onSuccess: () => {
      setReplyText("");
      queryClient.invalidateQueries({
        queryKey: ["admin-chat-messages", effectiveSelectedId],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin-chat-conversations"],
      });
    },
    onError: () => {
      messageApi.error("Không thể gửi tin nhắn tới khách hàng");
    },
  });

  const handleSend = () => {
    const trimmed = replyText.trim();
    if (!trimmed || !effectiveSelectedId || sendMutation.isPending) return;
    sendMutation.mutate(trimmed);
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Hộp thư khách hàng (Shop Chat)
          </Title>
          <Text type="secondary">
            Tư vấn chọn vợt, thông số kỹ thuật và hỗ trợ đơn hàng trực tiếp.
          </Text>
        </div>
        <Button
          icon={<ReloadOutlined />}
          onClick={() => {
            refetchConversations();
            if (effectiveSelectedId) {
              queryClient.invalidateQueries({
                queryKey: ["admin-chat-messages", effectiveSelectedId],
              });
            }
          }}
        >
          Làm mới
        </Button>
      </div>

      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Card
            title={
              <Space>
                <MessageOutlined />
                <span>Hội thoại ({conversations.length})</span>
              </Space>
            }
            styles={{ body: { padding: 8, maxHeight: "70vh", overflowY: "auto" } }}
          >
            {loadingConversations ? (
              <div style={{ padding: 32, textAlign: "center" }}>
                <Spin />
              </div>
            ) : conversations.length === 0 ? (
              <Empty description="Chưa có cuộc hội thoại nào" />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {conversations.map((conv) => {
                  const buyerUser = conv.buyer?.user;
                  const buyerName =
                    buyerUser?.name || buyerUser?.email || "Khách hàng";
                  const isActive = conv.id === effectiveSelectedId;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => setSelectedId(conv.id)}
                      style={{
                        padding: "10px 12px",
                        borderRadius: 6,
                        cursor: "pointer",
                        backgroundColor: isActive ? "#eff2f6" : "#ffffff",
                        border: isActive
                          ? "1px solid #0c1738"
                          : "1px solid #edf0f5",
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <Badge count={conv.unreadCount} size="small">
                        <Avatar
                          src={buyerUser?.avatar || undefined}
                          icon={<UserOutlined />}
                          style={{
                            backgroundColor: "#0c1738",
                            color: "#c8f526",
                          }}
                        />
                      </Badge>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {buyerName}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "#6b7280",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {conv.lastMessageSnippet || "Bắt đầu trò chuyện"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} md={16}>
          <Card
            title={
              activeConversation ? (
                <Space>
                  <Text strong>
                    {activeConversation.buyer?.user?.name ||
                      activeConversation.buyer?.user?.email ||
                      "Khách hàng"}
                  </Text>
                  <Tag color="blue">
                    {activeConversation.shop?.name || "NexCart Badminton Official"}
                  </Tag>
                </Space>
              ) : (
                "Chi tiết hội thoại"
              )
            }
            styles={{
              body: {
                display: "flex",
                flexDirection: "column",
                height: "70vh",
                padding: 16,
              },
            }}
          >
            {!effectiveSelectedId ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Empty description="Chọn một cuộc hội thoại để xem tin nhắn" />
              </div>
            ) : (
              <>
                <div
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    paddingRight: 8,
                    marginBottom: 12,
                  }}
                >
                  {loadingMessages ? (
                    <div style={{ padding: 32, textAlign: "center" }}>
                      <Spin />
                    </div>
                  ) : messages.length === 0 ? (
                    <Empty description="Chưa có tin nhắn nào" />
                  ) : (
                    messages.map((msg) => {
                      const isShopSender =
                        profile?.user?.id === msg.senderId ||
                        msg.senderId !==
                          activeConversation?.buyer?.user?.id;
                      return (
                        <div
                          key={msg.id}
                          style={{
                            display: "flex",
                            justifyContent: isShopSender
                              ? "flex-end"
                              : "flex-start",
                            marginBottom: 10,
                          }}
                        >
                          <div
                            style={{
                              maxWidth: "75%",
                              padding: "8px 12px",
                              borderRadius: 8,
                              backgroundColor: isShopSender
                                ? "#0c1738"
                                : "#f3f4f6",
                              color: isShopSender ? "#f8f9fb" : "#111827",
                            }}
                          >
                            <div style={{ whiteSpace: "pre-wrap" }}>
                              {msg.type === "PRODUCT_CARD"
                                ? (() => {
                                    try {
                                      const parsed = JSON.parse(msg.content) as {
                                        productName?: string;
                                      };
                                      return `[Sản phẩm] ${parsed.productName || msg.content}`;
                                    } catch {
                                      return msg.content;
                                    }
                                  })()
                                : msg.content}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                opacity: 0.7,
                                marginTop: 4,
                                textAlign: "right",
                              }}
                            >
                              {new Date(msg.createdAt).toLocaleTimeString(
                                "vi-VN",
                                { hour: "2-digit", minute: "2-digit" },
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <Space.Compact style={{ width: "100%" }}>
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onPressEnter={handleSend}
                    placeholder="Nhập tin nhắn trả lời khách hàng..."
                    disabled={sendMutation.isPending}
                  />
                  <Button
                    type="primary"
                    icon={<SendOutlined />}
                    loading={sendMutation.isPending}
                    onClick={handleSend}
                  >
                    Gửi
                  </Button>
                </Space.Compact>
              </>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
