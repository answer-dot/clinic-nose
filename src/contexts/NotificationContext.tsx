import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

const LAST_SEEN_KEY = "admin_last_seen_order_time";

export interface NotificationItem {
  id: string;
  type: "order" | "inquiry";
  title: string;
  message: string;
  orderNumber?: string;
  createdAt: Date;
}

interface NotificationContextType {
  unreadCount: number;
  notifications: NotificationItem[];
  markAllAsRead: () => void;
  isUnreadOrder: (orderId: string) => boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Favicon management
const updateFavicon = (count: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const existingFavicon = document.querySelector("link[rel='icon']:not([data-dynamic])") as HTMLLinkElement;
  const faviconUrl = existingFavicon?.href || "/favicon.ico";

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    ctx.drawImage(img, 0, 0, 32, 32);

    if (count > 0) {
      ctx.beginPath();
      ctx.arc(24, 8, 10, 0, 2 * Math.PI);
      ctx.fillStyle = "#ef4444";
      ctx.fill();

      ctx.fillStyle = "white";
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(count > 9 ? "9+" : count.toString(), 24, 9);
    }

    let newFavicon = document.querySelector("link[rel='icon'][data-dynamic]") as HTMLLinkElement;
    if (!newFavicon) {
      newFavicon = document.createElement("link");
      newFavicon.rel = "icon";
      newFavicon.setAttribute("data-dynamic", "true");
      document.head.appendChild(newFavicon);
    }
    newFavicon.href = canvas.toDataURL("image/png");
  };
  img.onerror = () => {
    if (count > 0) {
      ctx.fillStyle = "#6366f1";
      ctx.fillRect(0, 0, 32, 32);
      ctx.beginPath();
      ctx.arc(24, 8, 10, 0, 2 * Math.PI);
      ctx.fillStyle = "#ef4444";
      ctx.fill();
      ctx.fillStyle = "white";
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(count > 9 ? "9+" : count.toString(), 24, 9);

      let newFavicon = document.querySelector("link[rel='icon'][data-dynamic]") as HTMLLinkElement;
      if (!newFavicon) {
        newFavicon = document.createElement("link");
        newFavicon.rel = "icon";
        newFavicon.setAttribute("data-dynamic", "true");
        document.head.appendChild(newFavicon);
      }
      newFavicon.href = canvas.toDataURL("image/png");
    }
  };
  img.src = faviconUrl;
};

const resetFavicon = () => {
  const dynamicFavicon = document.querySelector("link[rel='icon'][data-dynamic]");
  if (dynamicFavicon) {
    dynamicFavicon.remove();
  }
};

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [newOrderIds, setNewOrderIds] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const queryClient = useQueryClient();

  // Update favicon when unread count changes
  useEffect(() => {
    if (unreadCount > 0) {
      updateFavicon(unreadCount);
    } else {
      resetFavicon();
    }
  }, [unreadCount]);

  // Update document title with unread count
  useEffect(() => {
    const originalTitle = "반반 관리자";
    if (unreadCount > 0) {
      document.title = `(${unreadCount}) ${originalTitle}`;
    } else {
      document.title = originalTitle;
    }
  }, [unreadCount]);

  // Get last seen timestamp
  const getLastSeenTime = useCallback(() => {
    const stored = localStorage.getItem(LAST_SEEN_KEY);
    return stored || new Date(0).toISOString();
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(() => {
    localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
    setUnreadCount(0);
    setNewOrderIds(new Set());
    setNotifications([]);
    resetFavicon();
  }, []);

  // Check if an order is unread
  const isUnreadOrder = useCallback((orderId: string) => {
    return newOrderIds.has(orderId);
  }, [newOrderIds]);

  // Show browser notification
  const showBrowserNotification = useCallback((title: string, body: string, onClick?: () => void) => {
    if ("Notification" in window && Notification.permission === "granted") {
      const notification = new Notification(title, {
        body,
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        tag: "new-order-" + Date.now(),
        requireInteraction: true,
      });

      notification.onclick = () => {
        window.focus();
        onClick?.();
        notification.close();
      };
    }
  }, []);

  // Request notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Fetch initial unread count via Edge Function (bypasses RLS for admin)
  useEffect(() => {
    const fetchUnreadItems = async () => {
      const lastSeen = getLastSeenTime();
      const adminSession = localStorage.getItem("admin_session");
      
      // Only fetch if admin is logged in
      if (!adminSession) {
        console.log("[NotificationContext] No admin session, skipping initial fetch");
        return;
      }

      console.log("[NotificationContext] Fetching unread items via Edge Function...");
      
      try {
        // Fetch orders via admin-operations Edge Function (bypasses RLS)
        const ordersResponse = await supabase.functions.invoke("admin-operations", {
          body: { operation: "select", table: "orders" },
          headers: { "x-admin-session": adminSession },
        });
        
        // Fetch inquiries via admin-operations Edge Function (bypasses RLS)
        const inquiriesResponse = await supabase.functions.invoke("admin-operations", {
          body: { operation: "select", table: "inquiries" },
          headers: { "x-admin-session": adminSession },
        });

        const ordersData = ordersResponse.data?.data || [];
        const inquiriesData = inquiriesResponse.data?.data || [];

        // Filter by lastSeen time
        const unreadOrders = ordersData.filter((order: { created_at: string }) => 
          new Date(order.created_at) > new Date(lastSeen)
        ).slice(0, 10);

        const unreadInquiries = inquiriesData.filter((inquiry: { created_at: string }) => 
          new Date(inquiry.created_at) > new Date(lastSeen)
        ).slice(0, 10);

        console.log("[NotificationContext] Fetched orders:", unreadOrders.length, "inquiries:", unreadInquiries.length);

        const orderNotifications: NotificationItem[] = unreadOrders.map((order: { id: string; order_number: string; product_name: string; created_at: string }) => ({
          id: order.id,
          type: "order" as const,
          title: "[신규 주문]",
          message: order.product_name || "상품",
          orderNumber: order.order_number,
          createdAt: new Date(order.created_at),
        }));

        const inquiryNotifications: NotificationItem[] = unreadInquiries.map((inquiry: { id: string; subject: string; name: string; created_at: string }) => ({
          id: inquiry.id,
          type: "inquiry" as const,
          title: "[1:1 문의]",
          message: `${inquiry.name}: ${inquiry.subject}`,
          createdAt: new Date(inquiry.created_at),
        }));

        // Combine and sort by createdAt descending
        const allNotifications = [...orderNotifications, ...inquiryNotifications]
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(0, 10);

        setUnreadCount(unreadOrders.length + unreadInquiries.length);
        setNewOrderIds(new Set(unreadOrders.map((o: { id: string }) => o.id)));
        setNotifications(allNotifications);
        
        console.log("[NotificationContext] ✅ Initial unread count set:", unreadOrders.length + unreadInquiries.length);
      } catch (error) {
        console.error("[NotificationContext] Error fetching unread items:", error);
      }
    };

    fetchUnreadItems();
  }, [getLastSeenTime]);

  // Subscribe to realtime orders AND inquiries - ALWAYS connect WebSocket
  // Works in incognito mode and mobile browsers
  // CRITICAL: This must run immediately and unconditionally
  useEffect(() => {
    console.log("[NotificationContext] 🚀 Setting up Realtime subscription...", new Date().toISOString());
    
    // Generate unique channel name to avoid conflicts in incognito/tabs
    const channelId = `realtime-notifications-${Math.random().toString(36).substring(7)}`;
    
    const channel = supabase
      .channel(channelId, {
        config: {
          broadcast: { self: true },
          presence: { key: 'admin' },
        }
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
        },
        (payload) => {
          console.log("[NotificationContext] 🔔 NEW ORDER RECEIVED:", payload, new Date().toISOString());
          
          const newOrder = payload.new as { 
            id: string; 
            order_number: string; 
            product_name: string;
            created_at: string;
          };
          
          // IMMEDIATE state update - no conditions, no delays
          setUnreadCount(prev => {
            const newCount = prev + 1;
            console.log("[NotificationContext] 📊 Unread count updated:", prev, "->", newCount);
            return newCount;
          });
          
          setNewOrderIds(prev => new Set([...prev, newOrder.id]));
          
          const newNotification: NotificationItem = {
            id: newOrder.id,
            type: "order",
            title: "[신규 주문]",
            message: newOrder.product_name || "상품",
            orderNumber: newOrder.order_number,
            createdAt: new Date(newOrder.created_at),
          };
          
          setNotifications(prev => [newNotification, ...prev].slice(0, 10));
          
          // Browser push notification
          showBrowserNotification(
            "🛒 [신규 주문] 결제 완료!",
            `주문번호: ${newOrder.order_number}\n상품: ${newOrder.product_name}`,
            () => {
              window.location.href = "/admin/orders";
            }
          );

          // Force React Query to refetch
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["order-stats"] });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "inquiries",
        },
        (payload) => {
          console.log("[NotificationContext] 💬 NEW INQUIRY RECEIVED:", payload, new Date().toISOString());
          
          const newInquiry = payload.new as { 
            id: string; 
            subject: string; 
            name: string;
            created_at: string;
          };
          
          // IMMEDIATE state update
          setUnreadCount(prev => {
            const newCount = prev + 1;
            console.log("[NotificationContext] 📊 Inquiry count updated:", prev, "->", newCount);
            return newCount;
          });
          
          const newNotification: NotificationItem = {
            id: newInquiry.id,
            type: "inquiry",
            title: "[1:1 문의]",
            message: `${newInquiry.name}: ${newInquiry.subject}`,
            createdAt: new Date(newInquiry.created_at),
          };
          
          setNotifications(prev => [newNotification, ...prev].slice(0, 10));
          
          showBrowserNotification(
            "💬 [1:1 문의] 새 문의 접수!",
            `${newInquiry.name}님: ${newInquiry.subject}`,
            () => {
              window.location.href = "/admin/inquiries";
            }
          );

          queryClient.invalidateQueries({ queryKey: ["inquiries"] });
        }
      )
      .subscribe((status, err) => {
        console.log("[NotificationContext] 📡 Subscription status:", status, new Date().toISOString());
        
        if (status === "SUBSCRIBED") {
          console.log("[NotificationContext] ✅ REALTIME CONNECTED - Ready for instant updates!");
        } else if (status === "CHANNEL_ERROR") {
          console.error("[NotificationContext] ❌ Channel error:", err);
          // Attempt reconnection after 3 seconds
          setTimeout(() => {
            console.log("[NotificationContext] 🔄 Attempting reconnection...");
            channel.subscribe();
          }, 3000);
        } else if (status === "TIMED_OUT") {
          console.error("[NotificationContext] ⏰ Connection timed out:", err);
        }
      });

    // Cleanup on unmount
    return () => {
      console.log("[NotificationContext] 🧹 Cleaning up subscription...");
      supabase.removeChannel(channel);
    };
  }, [showBrowserNotification, queryClient]);

  return (
    <NotificationContext.Provider value={{
      unreadCount,
      notifications,
      markAllAsRead,
      isUnreadOrder,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}
