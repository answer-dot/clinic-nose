import { Order, ORDER_STATUS_LABELS, OrderStatus } from "@/hooks/useOrders";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface ExportableOrder {
  order_number: string;
  created_at: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  delivery_message: string | null;
  payment_method: string;
  status: string;
  tracking_number: string | null;
}

export const exportOrdersToCSV = (orders: Order[], filename?: string) => {
  // CSV header
  const headers = [
    "주문번호",
    "주문일시",
    "상품명",
    "수량",
    "단가",
    "결제금액",
    "주문자명",
    "연락처",
    "배송지주소",
    "배송메시지",
    "결제방법",
    "주문상태",
    "송장번호",
  ];

  // Convert orders to CSV rows
  const rows = orders.map((order) => [
    order.order_number,
    format(new Date(order.created_at), "yyyy-MM-dd HH:mm:ss", { locale: ko }),
    order.product_name || "",
    (order.quantity || 0).toString(),
    (order.unit_price || 0).toLocaleString(),
    (order.total_amount || 0).toLocaleString(),
    order.customer_name || "",
    order.customer_phone || "",
    `"${(order.customer_address || "").replace(/"/g, '""')}"`, // Escape quotes in address
    order.delivery_message ? `"${order.delivery_message.replace(/"/g, '""')}"` : "",
    getPaymentMethodLabel(order.payment_method || ""),
    ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status,
    order.tracking_number || "",
  ]);

  // Combine headers and rows
  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  // Add UTF-8 BOM for Korean characters in Excel
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });

  // Generate filename with date
  const date = format(new Date(), "yyyyMMdd_HHmmss");
  const finalFilename = filename || `주문내역_${date}.csv`;

  // Download file
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", finalFilename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const getPaymentMethodLabel = (method: string): string => {
  const labels: Record<string, string> = {
    card: "카드결제",
    bank: "무통장입금",
    kakao: "카카오페이",
    naver: "네이버페이",
    toss: "토스페이",
  };
  return labels[method] || method;
};

// 상품 CSV 내보내기
interface ExportableProduct {
  id: string;
  name: string;
  category?: string | null;
  brand?: string | null;
  cost_price?: number | null;
  original_price?: number | null;
  sale_price?: number | null;
  discount?: number | null;
  stock?: number | null;
  is_active?: boolean | null;
  created_at?: string;
}

export const exportProductsToCSV = (products: ExportableProduct[], filename?: string) => {
  const headers = [
    "상품ID",
    "상품명",
    "카테고리",
    "브랜드",
    "사입가",
    "정가",
    "판매가",
    "할인율(%)",
    "재고",
    "상태",
    "등록일",
  ];

  const rows = products.map((product) => [
    product.id,
    `"${(product.name || "").replace(/"/g, '""')}"`,
    product.category || "",
    product.brand || "",
    product.cost_price?.toString() || "",
    product.original_price?.toString() || "",
    product.sale_price?.toString() || "",
    product.discount?.toString() || "",
    product.stock?.toString() || "0",
    product.is_active ? "판매중" : "숨김",
    product.created_at ? format(new Date(product.created_at), "yyyy-MM-dd", { locale: ko }) : "",
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });

  const date = format(new Date(), "yyyyMMdd_HHmmss");
  const finalFilename = filename || `상품목록_${date}.csv`;

  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", finalFilename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
