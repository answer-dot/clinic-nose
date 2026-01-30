import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  Clock, 
  Copy, 
  Check,
  AlertCircle,
  Zap,
  MapPin,
  ChevronRight
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { 
  useOrders, 
  useOrderStats, 
  useUpdateOrderStatus,
  ORDER_STATUS_LABELS, 
  type Order, 
  type OrderStatus 
} from "@/hooks/useOrders";
import { useQueryClient } from "@tanstack/react-query";

const AdminDashboard = () => {
  const queryClient = useQueryClient();
  const { data: orders, isLoading: ordersLoading } = useOrders();
  const { data: stats, isLoading: statsLoading } = useOrderStats();
  const updateStatus = useUpdateOrderStatus();
  const isMobile = useIsMobile();
  
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  // Supabase Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders'
        },
        (payload) => {
          console.log('Realtime order update:', payload);
          
          // Invalidate queries to refresh data
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["order-stats"] });
          
          // Show toast for new orders
          if (payload.eventType === 'INSERT') {
            const newOrder = payload.new as Order;
            toast.success(`새 주문이 들어왔습니다!`, {
              description: `${newOrder.customer_name}님 - ${newOrder.product_name}`,
            });
          }
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Copy customs code to clipboard
  const handleCopyCustomsCode = async (code: string, orderId: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(orderId);
      toast.success("통관고유부호가 복사되었습니다");
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast.error("복사에 실패했습니다");
    }
  };

  // Handle status change
  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await updateStatus.mutateAsync({ orderId, status: newStatus });
      toast.success("주문 상태가 변경되었습니다");
    } catch (error: any) {
      toast.error("상태 변경 실패: " + error.message);
    }
  };

  // Get status badge style
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "paid":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "preparing":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
      case "overseas_shipping":
        return "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400";
      case "customs":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
      case "domestic_shipping":
        return "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400";
      case "delivered":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  // Stats cards data
  const statsCards = [
    { 
      title: "오늘 주문", 
      value: statsLoading ? "..." : (stats?.todayCount || 0).toString(), 
      icon: ShoppingCart, 
      color: "text-green-500",
      bgColor: "bg-green-50 dark:bg-green-900/20"
    },
    { 
      title: "처리 대기", 
      value: statsLoading ? "..." : (stats?.pendingCount || 0).toString(), 
      icon: Clock, 
      color: "text-orange-500",
      bgColor: "bg-orange-50 dark:bg-orange-900/20"
    },
    { 
      title: "상품 준비중", 
      value: statsLoading ? "..." : (stats?.preparingCount || 0).toString(), 
      icon: Package, 
      color: "text-purple-500",
      bgColor: "bg-purple-50 dark:bg-purple-900/20"
    },
    { 
      title: "이번 달 매출", 
      value: statsLoading ? "..." : `₩${(stats?.monthlyRevenue || 0).toLocaleString()}`, 
      icon: TrendingUp, 
      color: "text-blue-500",
      bgColor: "bg-blue-50 dark:bg-blue-900/20"
    },
  ];

  // Get recent orders (last 20)
  const recentOrders = orders?.slice(0, 20) || [];

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Header with Realtime Status */}
      <div className="flex items-center justify-between">
        <div className="space-y-3">
          <h1 className="text-xl md:text-2xl font-bold">대시보드</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">JP직구 관리자 대시보드입니다.</p>
        </div>
        <Badge 
          variant={realtimeConnected ? "default" : "secondary"} 
          className={`gap-1.5 ${realtimeConnected ? "bg-green-500 hover:bg-green-600" : ""}`}
        >
          <Zap className="w-3 h-3" />
          {realtimeConnected ? "실시간 연결됨" : "연결 중..."}
        </Badge>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {statsCards.map((stat) => (
          <Card key={stat.title} className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 pt-4">
              <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`p-1.5 md:p-2 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`w-4 h-4 md:w-5 md:h-5 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-xl md:text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Orders */}
      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">최근 주문</CardTitle>
            <Badge variant="outline" className="text-xs">
              최근 {recentOrders.length}건
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {ordersLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : recentOrders.length > 0 ? (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="text-xs font-semibold whitespace-nowrap">주문번호</TableHead>
                      <TableHead className="text-xs font-semibold whitespace-nowrap">주문일시</TableHead>
                      <TableHead className="text-xs font-semibold whitespace-nowrap">주문자명</TableHead>
                      <TableHead className="text-xs font-semibold whitespace-nowrap">상품명</TableHead>
                      <TableHead className="text-xs font-semibold text-right whitespace-nowrap">결제금액</TableHead>
                      <TableHead className="text-xs font-semibold whitespace-nowrap">통관고유부호</TableHead>
                      <TableHead className="text-xs font-semibold whitespace-nowrap min-w-[140px]">주문상태</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentOrders.map((order) => (
                      <TableRow key={order.id} className="hover:bg-muted/20">
                        <TableCell className="font-mono text-xs py-3 whitespace-nowrap">
                          {order.order_number}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground py-3 whitespace-nowrap">
                          {format(new Date(order.created_at), "MM.dd HH:mm", { locale: ko })}
                        </TableCell>
                        <TableCell className="text-sm py-3 whitespace-nowrap">
                          {order.customer_name}
                        </TableCell>
                        <TableCell className="py-3">
                          <div className="max-w-[180px] truncate text-sm" title={order.product_name}>
                            {order.product_name}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            수량: {order.quantity}개
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-bold text-sm py-3 whitespace-nowrap">
                          ₩{(order.total_amount || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="py-3">
                          {order.customs_code ? (
                            <div className="flex items-center gap-1.5">
                              <code className="bg-muted px-2 py-1 rounded text-xs font-mono">
                                {order.customs_code}
                              </code>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => handleCopyCustomsCode(order.customs_code!, order.id)}
                              >
                                {copiedId === order.id ? (
                                  <Check className="w-3 h-3 text-green-500" />
                                ) : (
                                  <Copy className="w-3 h-3 text-muted-foreground" />
                                )}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" />
                              미입력
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-3">
                          <Select
                            value={order.status}
                            onValueChange={(value) => handleStatusChange(order.id, value as OrderStatus)}
                          >
                            <SelectTrigger className="w-[130px] h-8 text-xs">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${getStatusBadgeClass(order.status)}`}>
                                {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
                              </span>
                            </SelectTrigger>
                            <SelectContent className="bg-background border-border z-50">
                              {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                                <SelectItem key={value} value={value}>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${getStatusBadgeClass(value)}`}>
                                    {label}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Accordion Card View */}
              <div className="md:hidden">
                <Accordion type="single" collapsible className="w-full">
                  {recentOrders.map((order) => (
                    <AccordionItem key={order.id} value={order.id} className="border-b border-border/60">
                      <AccordionTrigger className="hover:no-underline py-3 px-4">
                        <div className="flex items-center justify-between w-full pr-2">
                          <div className="flex flex-col items-start gap-1 text-left">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(order.created_at), "MM.dd HH:mm", { locale: ko })}
                              </span>
                              <span className="text-sm font-medium">{order.customer_name}</span>
                            </div>
                          </div>
                          <span className={`px-2 py-1 rounded text-[10px] font-medium shrink-0 ${getStatusBadgeClass(order.status)}`}>
                            {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <div className="space-y-3 bg-muted/30 rounded-lg p-3">
                          {/* Order Number */}
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-muted-foreground">주문번호</span>
                            <code className="text-xs font-mono bg-background px-2 py-1 rounded">
                              {order.order_number}
                            </code>
                          </div>

                          {/* Product Info */}
                          <div className="flex justify-between items-start">
                            <span className="text-xs text-muted-foreground">상품</span>
                            <div className="text-right">
                              <p className="text-sm font-medium max-w-[180px] text-right">
                                {order.product_name}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                수량: {order.quantity}개
                              </p>
                            </div>
                          </div>

                          {/* Price */}
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-muted-foreground">결제금액</span>
                            <span className="text-sm font-bold text-primary">
                              ₩{(order.total_amount || 0).toLocaleString()}
                            </span>
                          </div>

                          {/* Customs Code */}
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-muted-foreground">통관고유부호</span>
                            {order.customs_code ? (
                              <div className="flex items-center gap-1.5">
                                <code className="bg-background px-2 py-1 rounded text-xs font-mono">
                                  {order.customs_code}
                                </code>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopyCustomsCode(order.customs_code!, order.id);
                                  }}
                                >
                                  {copiedId === order.id ? (
                                    <Check className="w-3 h-3 text-green-500" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-muted-foreground" />
                                  )}
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                미입력
                              </span>
                            )}
                          </div>

                          {/* Address */}
                          <div className="flex justify-between items-start">
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              배송지
                            </span>
                            <p className="text-xs text-right max-w-[180px] break-words">
                              {order.customer_address}
                            </p>
                          </div>

                          {/* Status Selector */}
                          <div className="pt-2 border-t border-border/60">
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-medium">상태 변경</span>
                              <Select
                                value={order.status}
                                onValueChange={(value) => handleStatusChange(order.id, value as OrderStatus)}
                              >
                                <SelectTrigger className="w-[130px] h-8 text-xs">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${getStatusBadgeClass(order.status)}`}>
                                    {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
                                  </span>
                                </SelectTrigger>
                                <SelectContent className="bg-background border-border z-50">
                                  {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                                    <SelectItem key={value} value={value}>
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${getStatusBadgeClass(value)}`}>
                                        {label}
                                      </span>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">아직 주문이 없습니다.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
