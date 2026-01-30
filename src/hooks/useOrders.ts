import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useEffect } from "react";
export interface Order {
  id: string;
  product_id: string | null;
  product_name: string | null;
  product_image: string | null;
  quantity: number | null;
  unit_price: number | null;
  total_amount: number;
  customer_name: string | null;
  customer_phone: string | null;
  customer_address: string | null;
  recipient_name: string | null;
  recipient_phone: string | null;
  recipient_address: string | null;
  recipient_address_detail: string | null;
  recipient_postal_code: string | null;
  delivery_message: string | null;
  customs_code: string | null;
  payment_method: string | null;
  payment_status: string | null;
  status: string;
  order_number: string;
  tracking_number: string | null;
  user_id: string;
  items: unknown;
  shipping_fee: number | null;
  shipped_at: string | null;
  delivered_at: string | null;
  is_read: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface OrderInsert {
  product_id?: string;
  product_name?: string;
  product_image?: string;
  quantity?: number;
  unit_price?: number;
  total_amount?: number;
  shipping_fee?: number;
  customer_name?: string;
  customer_phone?: string;
  customer_address?: string;
  recipient_name?: string;
  recipient_phone?: string;
  recipient_address?: string;
  recipient_address_detail?: string;
  recipient_postal_code?: string;
  delivery_message?: string;
  customs_code?: string;
  payment_method?: string;
  user_id: string;
  items?: unknown;
  status?: OrderStatus;
}

export type OrderStatus = 
  | "pending" 
  | "paid" 
  | "preparing" 
  | "overseas_shipping"
  | "customs"
  | "domestic_shipping"
  | "delivered" 
  | "cancelled";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "결제대기",
  paid: "결제완료",
  preparing: "상품준비중",
  overseas_shipping: "해외배송중",
  customs: "통관중",
  domestic_shipping: "국내배송중",
  delivered: "배송완료",
  cancelled: "주문취소",
};

// 배송 추적을 위한 단계 순서
export const DELIVERY_STEPS: OrderStatus[] = [
  "paid",
  "preparing", 
  "overseas_shipping",
  "customs",
  "domestic_shipping",
  "delivered"
];

// 비회원 주문 조회 훅
export const useGuestOrderLookup = () => {
  return useMutation({
    mutationFn: async ({ 
      orderNumber, 
      phone 
    }: { 
      orderNumber: string; 
      phone: string;
    }) => {
      // 전화번호에서 하이픈 제거하고 비교
      const cleanPhone = phone.replace(/-/g, "");
      
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("order_number", orderNumber.toUpperCase().trim())
        .single();

      if (error || !data) {
        throw new Error("주문을 찾을 수 없습니다");
      }

      // 전화번호 검증 (하이픈 제거 후 비교)
      const orderPhone = data.customer_phone.replace(/-/g, "");
      if (orderPhone !== cleanPhone) {
        throw new Error("주문 정보가 일치하지 않습니다");
      }

      return data as Order;
    },
  });
};

// Generate order number
const generateOrderNumber = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(Math.random() * 100000)
    .toString()
    .padStart(5, "0");
  return `ORD-${dateStr}-${random}`;
};

// Fetch all orders (admin) - uses Edge Function to bypass RLS
export const useOrders = () => {
  const queryClient = useQueryClient();

  // Set up real-time subscription for orders - ALWAYS subscribe, check admin in callback
  useEffect(() => {
    console.log("[useOrders] Setting up real-time subscription for orders (incognito/mobile safe)");

    // Create subscription immediately - no admin check here
    // This ensures WebSocket is established even in incognito/fresh sessions
    const channel = supabase
      .channel('admin-orders-realtime-v2')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          // Check admin session only when event arrives
          const adminSessionStr = localStorage.getItem("admin_session");
          if (!adminSessionStr) {
            console.log("[useOrders] Real-time event ignored - no admin session");
            return;
          }
          
          console.log("[useOrders] Real-time update received:", payload.eventType, new Date().toISOString());
          // Immediately invalidate and refetch orders on any change
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["order-stats"] });
        }
      )
      .subscribe((status) => {
        console.log("[useOrders] Subscription status:", status, new Date().toISOString());
      });

    return () => {
      console.log("[useOrders] Cleaning up real-time subscription");
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      // Get admin session from localStorage
      const adminSessionStr = localStorage.getItem("admin_session");
      
      if (!adminSessionStr) {
        console.log("[useOrders] No admin session, returning empty array");
        return [];
      }

      try {
        // Use Edge Function to fetch orders (bypasses RLS)
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-operations`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
              "x-admin-session": adminSessionStr,
            },
            body: JSON.stringify({
              operation: "select",
              table: "orders",
            }),
          }
        );

        const result = await response.json();
        
        if (!response.ok) {
          console.error("[useOrders] Edge function error:", result);
          throw new Error(result.error || "주문 조회에 실패했습니다");
        }

        console.log(`[useOrders] Successfully fetched ${result.data?.length || 0} orders`);
        return result.data as Order[];
      } catch (error) {
        console.error("[useOrders] Error fetching orders:", error);
        throw error;
      }
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// Fetch current user's orders
export const useMyOrders = () => {
  return useQuery({
    queryKey: ["my-orders"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return [];
      }

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Order[];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// Fetch order statistics - uses Edge Function for admin access
export const useOrderStats = () => {
  return useQuery({
    queryKey: ["order-stats"],
    queryFn: async () => {
      // Get admin session from localStorage
      const adminSessionStr = localStorage.getItem("admin_session");
      
      if (!adminSessionStr) {
        return {
          todayCount: 0,
          pendingCount: 0,
          preparingCount: 0,
          todayRevenue: 0,
          monthlyRevenue: 0,
        };
      }

      try {
        // Use Edge Function to fetch orders (bypasses RLS)
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-operations`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
              "x-admin-session": adminSessionStr,
            },
            body: JSON.stringify({
              operation: "select",
              table: "orders",
            }),
          }
        );

        const result = await response.json();
        
        if (!response.ok) {
          throw new Error(result.error || "주문 통계 조회에 실패했습니다");
        }

        const orders = result.data as Order[];
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        // Calculate stats from fetched orders
        const todayOrders = orders.filter(o => new Date(o.created_at) >= todayStart);
        const pendingOrders = orders.filter(o => o.status === "pending");
        const preparingOrders = orders.filter(o => o.status === "preparing");
        
        const todayRevenue = todayOrders
          .filter(o => ["paid", "preparing", "shipping", "delivered"].includes(o.status))
          .reduce((sum, o) => sum + (o.total_amount || 0), 0);
        
        const monthlyRevenue = orders
          .filter(o => new Date(o.created_at) >= monthStart && o.status !== "cancelled")
          .reduce((sum, o) => sum + (o.total_amount || 0), 0);

        return {
          todayCount: todayOrders.length,
          pendingCount: pendingOrders.length,
          preparingCount: preparingOrders.length,
          todayRevenue,
          monthlyRevenue,
        };
      } catch (error) {
        console.error("[useOrderStats] Error:", error);
        return {
          todayCount: 0,
          pendingCount: 0,
          preparingCount: 0,
          todayRevenue: 0,
          monthlyRevenue: 0,
        };
      }
    },
  });
};

// Helper to check if a string is a valid UUID
const isValidUUID = (str: string | undefined): boolean => {
  if (!str) return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
};

// Create order
export const useCreateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (order: OrderInsert) => {
      const orderNumber = generateOrderNumber();
      
      // Get current user if logged in
      const { data: { user } } = await supabase.auth.getUser();
      
      // user_id must be a valid UUID - use logged in user or throw error
      const userId = user?.id || (isValidUUID(order.user_id) ? order.user_id : null);
      
      if (!userId) {
        throw new Error("로그인이 필요합니다. 로그인 후 다시 시도해주세요.");
      }
      
      // Only include product_id if it's a valid UUID (not sample products like 'sample-4')
      const validProductId = isValidUUID(order.product_id) ? order.product_id : null;
      
      const { data, error } = await supabase
        .from("orders")
        .insert([{
          product_id: validProductId,
          product_name: order.product_name,
          product_image: order.product_image,
          quantity: order.quantity,
          unit_price: order.unit_price,
          total_amount: order.total_amount || 0,
          shipping_fee: order.shipping_fee || 0,
          customer_name: order.customer_name,
          customer_phone: order.customer_phone,
          customer_address: order.customer_address,
          recipient_name: order.recipient_name,
          recipient_phone: order.recipient_phone,
          recipient_address: order.recipient_address,
          recipient_address_detail: order.recipient_address_detail,
          recipient_postal_code: order.recipient_postal_code,
          delivery_message: order.delivery_message,
          customs_code: order.customs_code,
          payment_method: order.payment_method,
          order_number: orderNumber,
          user_id: userId,
          items: order.items || [],
          status: order.status || "paid",
        }] as any)
        .select();

      if (error) throw error;
      return data?.[0] as Order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-stats"] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
  });
};

// Update order status - uses Edge Function to bypass RLS
export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      orderId, 
      status, 
      trackingNumber 
    }: { 
      orderId: string; 
      status: OrderStatus; 
      trackingNumber?: string;
    }) => {
      console.log(`[주문 상태 변경] 시작 - orderId: ${orderId}, status: ${status}`);
      
      // Get admin session from localStorage (정확한 키 이름 사용)
      const adminSessionStr = localStorage.getItem("admin_session");
      
      if (!adminSessionStr) {
        console.error("[주문 상태 변경] admin_session 없음");
        throw new Error("관리자 인증이 필요합니다. 다시 로그인해주세요.");
      }
      
      console.log("[주문 상태 변경] admin_session 확인됨");

      // Call edge function to update (bypasses RLS)
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/update-order-status`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            "x-admin-session": adminSessionStr,
          },
          body: JSON.stringify({ orderId, status, trackingNumber }),
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        console.error(`[주문 상태 변경] 실패:`, result);
        throw new Error(result.error || "상태 변경에 실패했습니다");
      }

      console.log(`[주문 상태 변경] 성공:`, result);
      return result.data as Order;
    },
    // Optimistic update for immediate UI feedback
    onMutate: async ({ orderId, status, trackingNumber }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["orders"] });
      await queryClient.cancelQueries({ queryKey: ["my-orders"] });

      // Snapshot previous value
      const previousOrders = queryClient.getQueryData<Order[]>(["orders"]);
      const previousMyOrders = queryClient.getQueryData<Order[]>(["my-orders"]);

      // Optimistically update orders
      if (previousOrders) {
        queryClient.setQueryData<Order[]>(["orders"], (old) =>
          old?.map((order) =>
            order.id === orderId
              ? { ...order, status, tracking_number: trackingNumber ?? order.tracking_number }
              : order
          ) ?? []
        );
      }

      // Optimistically update my-orders
      if (previousMyOrders) {
        queryClient.setQueryData<Order[]>(["my-orders"], (old) =>
          old?.map((order) =>
            order.id === orderId
              ? { ...order, status, tracking_number: trackingNumber ?? order.tracking_number }
              : order
          ) ?? []
        );
      }

      return { previousOrders, previousMyOrders };
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousOrders) {
        queryClient.setQueryData(["orders"], context.previousOrders);
      }
      if (context?.previousMyOrders) {
        queryClient.setQueryData(["my-orders"], context.previousMyOrders);
      }
      console.error("[주문 상태 변경] 롤백:", err);
    },
    onSuccess: () => {
      // Force refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-stats"] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
  });
};
