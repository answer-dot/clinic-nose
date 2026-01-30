import { useState, useMemo, useEffect } from "react";
import { useOrders, useUpdateOrderStatus, ORDER_STATUS_LABELS, type OrderStatus } from "@/hooks/useOrders";
import { useProducts } from "@/hooks/useProducts";
import { useOrderNotifications } from "@/hooks/useOrderNotifications";
import { exportOrdersToCSV } from "@/utils/exportToCSV";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Package, Truck, ImageIcon, Search, X, Download } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";

const AdminOrders = () => {
  const { data: orders, isLoading } = useOrders();
  const { data: products } = useProducts();
  const updateStatus = useUpdateOrderStatus();
  const { isUnreadOrder, markAllAsRead } = useOrderNotifications();
  
  // Mark orders as read when visiting this page
  useEffect(() => {
    markAllAsRead();
  }, [markAllAsRead]);
  
  const [trackingDialogOpen, setTrackingDialogOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedOrderStatus, setSelectedOrderStatus] = useState<OrderStatus | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // 삭제된 상품 확인을 위한 product_id Set
  const existingProductIds = useMemo(() => {
    if (!products) return new Set<string>();
    return new Set(products.map(p => p.id));
  }, [products]);

  const isProductDeleted = (productId: string | null) => {
    if (!productId) return false;
    return !existingProductIds.has(productId);
  };

  // Filtered orders
  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    
    return orders.filter((order) => {
      // Status filter
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }
      
      // Search filter (customer name or order number)
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = order.customer_name.toLowerCase().includes(query);
        const matchesOrderNumber = order.order_number.toLowerCase().includes(query);
        const matchesProduct = order.product_name.toLowerCase().includes(query);
        if (!matchesName && !matchesOrderNumber && !matchesProduct) {
          return false;
        }
      }
      
      return true;
    });
  }, [orders, searchQuery, statusFilter]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    // 배송 관련 상태 변경 시 송장번호 입력 다이얼로그 표시 (선택사항)
    // 해외 직구: 상태 변경 시 선택한 상태를 유지하고, 송장번호 입력 옵션 제공
    if (newStatus === "overseas_shipping" || newStatus === "customs" || newStatus === "domestic_shipping") {
      setSelectedOrderId(orderId);
      setSelectedOrderStatus(newStatus); // 선택한 상태 저장
      setTrackingNumber("");
      setTrackingDialogOpen(true);
      return;
    }

    try {
      await updateStatus.mutateAsync({ orderId, status: newStatus });
      toast.success("주문 상태가 변경되었습니다");
    } catch (error: any) {
      toast.error("상태 변경 실패: " + error.message);
    }
  };

  // 송장번호만 별도 입력 (상태 변경 없이)
  const handleTrackingOnly = (orderId: string, currentTracking?: string) => {
    setSelectedOrderId(orderId);
    setSelectedOrderStatus(null); // null이면 송장번호만 업데이트
    setTrackingNumber(currentTracking || "");
    setTrackingDialogOpen(true);
  };

  const handleTrackingSubmit = async () => {
    if (!selectedOrderId) return;

    try {
      // 현재 주문 찾기
      const currentOrder = orders?.find(o => o.id === selectedOrderId);
      
      // selectedOrderStatus가 있으면 상태도 함께 변경, 없으면 송장번호만 업데이트
      const newStatus = selectedOrderStatus || (currentOrder?.status as OrderStatus) || "overseas_shipping";
      
      await updateStatus.mutateAsync({
        orderId: selectedOrderId,
        status: newStatus,
        trackingNumber: trackingNumber || undefined,
      });
      
      if (selectedOrderStatus) {
        toast.success(`${ORDER_STATUS_LABELS[selectedOrderStatus]}(으)로 상태가 변경되었습니다`);
      } else {
        toast.success("송장번호가 저장되었습니다");
      }
      
      setTrackingDialogOpen(false);
      setSelectedOrderId(null);
      setSelectedOrderStatus(null);
      setTrackingNumber("");
    } catch (error: any) {
      toast.error("처리 실패: " + error.message);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "paid":
        return "bg-blue-100 text-blue-800";
      case "preparing":
        return "bg-purple-100 text-purple-800";
      case "overseas_shipping":
        return "bg-cyan-100 text-cyan-800";
      case "customs":
        return "bg-orange-100 text-orange-800";
      case "domestic_shipping":
        return "bg-teal-100 text-teal-800";
      case "delivered":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const hasActiveFilters = searchQuery || statusFilter !== "all";

  // CSV 다운로드 핸들러
  const handleExportCSV = () => {
    if (!filteredOrders.length) {
      toast.error("내보낼 주문이 없습니다");
      return;
    }
    exportOrdersToCSV(filteredOrders);
    toast.success(`${filteredOrders.length}건의 주문이 CSV로 저장되었습니다`);
  };

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Page Header with Export Button */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 md:gap-6">
        <div className="space-y-3">
          <h1 className="text-xl md:text-2xl font-bold">주문 관리</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            총 {orders?.length || 0}건의 주문이 있습니다
            {hasActiveFilters && ` (필터 적용: ${filteredOrders.length}건)`}
          </p>
        </div>
        <Button 
          onClick={handleExportCSV} 
          variant="outline" 
          className="gap-2 h-9 md:h-10 text-sm shrink-0"
          disabled={!filteredOrders.length}
        >
          <Download className="w-4 h-4" />
          엑셀 다운로드
        </Button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-background rounded-xl border border-border/60 p-3 md:p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-2 md:gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="주문번호, 고객명, 상품명으로 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 md:h-10 text-sm"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[160px] h-9 md:h-10 text-sm">
              <SelectValue placeholder="상태 필터" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 상태</SelectItem>
              {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters} className="gap-1.5 h-9 md:h-10 text-sm px-3">
              <X className="w-3.5 h-3.5" />
              초기화
            </Button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      {isLoading ? (
        <div className="text-center py-12 md:py-20">
          <div className="w-8 h-8 md:w-10 md:h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3 md:mb-4" />
          <p className="text-muted-foreground text-sm">주문 불러오는 중...</p>
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="bg-background rounded-xl border border-border/60 overflow-hidden shadow-sm">
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-medium">주문번호</TableHead>
                  <TableHead className="text-xs font-medium">상품</TableHead>
                  <TableHead className="text-xs font-medium">고객명</TableHead>
                  <TableHead className="text-right text-xs font-medium">결제금액</TableHead>
                  <TableHead className="text-xs font-medium">주문일시</TableHead>
                  <TableHead className="text-xs font-medium">송장번호</TableHead>
                  <TableHead className="w-[160px] text-xs font-medium">상태</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow 
                    key={order.id} 
                    className={`hover:bg-muted/20 ${isUnreadOrder(order.id) ? "bg-primary/5 border-l-2 border-l-primary" : ""}`}
                  >
                    <TableCell className="font-mono text-xs py-2.5">
                      {order.order_number}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                          {order.product_image ? (
                            <img
                              src={order.product_image}
                              alt={order.product_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon className="w-3.5 h-3.5 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {isProductDeleted(order.product_id) && (
                              <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 text-destructive border-destructive/50 shrink-0">
                                삭제됨
                              </Badge>
                            )}
                            <p className="font-medium text-sm truncate">{order.product_name}</p>
                          </div>
                          <p className="text-[10px] text-muted-foreground">수량: {order.quantity}개</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm py-2.5">{order.customer_name}</TableCell>
                    <TableCell className="text-right font-bold text-sm py-2.5">
                      {(order.total_amount || 0).toLocaleString()}원
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground py-2.5">
                      {format(new Date(order.created_at), "yyyy.MM.dd HH:mm", { locale: ko })}
                    </TableCell>
                    <TableCell className="font-mono text-xs py-2.5">
                      {order.tracking_number ? (
                        <button 
                          onClick={() => handleTrackingOnly(order.id, order.tracking_number || undefined)}
                          className="text-primary hover:underline"
                        >
                          {order.tracking_number}
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleTrackingOnly(order.id)}
                          className="text-muted-foreground hover:text-primary text-xs"
                        >
                          + 입력
                        </button>
                      )}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <Select
                        value={order.status}
                        onValueChange={(value) => handleStatusChange(order.id, value as OrderStatus)}
                      >
                        <SelectTrigger className="w-[140px] h-8">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${getStatusBadgeClass(order.status)}`}>
                            {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${getStatusBadgeClass(value)}`}>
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

          {/* Mobile/Tablet Cards */}
          <div className="lg:hidden divide-y divide-border/50">
            {filteredOrders.map((order) => (
              <div 
                key={order.id} 
                className={`p-3 space-y-2.5 ${isUnreadOrder(order.id) ? "bg-primary/5 border-l-2 border-l-primary" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-12 h-12 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                      {order.product_image ? (
                        <img
                          src={order.product_image}
                          alt={order.product_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-4 h-4 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {isProductDeleted(order.product_id) && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 text-destructive border-destructive/50 shrink-0">
                            삭제됨
                          </Badge>
                        )}
                        <p className="font-medium text-sm truncate">{order.product_name}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {order.customer_name} · 수량 {order.quantity}개
                      </p>
                      <p className="text-sm font-bold text-primary mt-0.5">
                        {(order.total_amount || 0).toLocaleString()}원
                      </p>
                    </div>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap ${getStatusBadgeClass(order.status)}`}>
                    {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span className="font-mono">{order.order_number}</span>
                  <span>{format(new Date(order.created_at), "yyyy.MM.dd HH:mm", { locale: ko })}</span>
                </div>

                {order.tracking_number ? (
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                    <button 
                      onClick={() => handleTrackingOnly(order.id, order.tracking_number || undefined)}
                      className="font-mono text-primary hover:underline"
                    >
                      {order.tracking_number}
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => handleTrackingOnly(order.id)}
                    className="flex items-center gap-1.5 text-[10px] text-muted-foreground hover:text-primary"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>송장번호 입력</span>
                  </button>
                )}

                <Select
                  value={order.status}
                  onValueChange={(value) => handleStatusChange(order.id, value as OrderStatus)}
                >
                  <SelectTrigger className="w-full h-9 text-sm">
                    <SelectValue placeholder="상태 변경" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${getStatusBadgeClass(value)}`}>
                          {label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 md:py-20 bg-background rounded-xl border border-dashed border-border/60">
          <Package className="w-12 h-12 md:w-16 md:h-16 text-muted-foreground mx-auto mb-3 md:mb-4" />
          <p className="text-base md:text-lg font-medium text-muted-foreground">
            {hasActiveFilters ? "검색 결과가 없습니다" : "주문 내역이 없습니다"}
          </p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters} className="mt-3 md:mt-4 gap-1.5 h-9 text-sm">
              <X className="w-3.5 h-3.5" />
              필터 초기화
            </Button>
          )}
        </div>
      )}

      {/* Tracking Number Dialog */}
      <Dialog open={trackingDialogOpen} onOpenChange={setTrackingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedOrderStatus 
                ? `${ORDER_STATUS_LABELS[selectedOrderStatus]}(으)로 변경` 
                : "송장번호 입력/수정"}
            </DialogTitle>
            <DialogDescription>
              {selectedOrderStatus 
                ? `송장번호를 입력하고 상태를 '${ORDER_STATUS_LABELS[selectedOrderStatus]}'(으)로 변경합니다.` 
                : "송장번호를 입력하거나 수정합니다. 현재 상태는 유지됩니다."}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <Input
              placeholder="송장번호를 입력하세요"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
            />
            {selectedOrderStatus && (
              <p className="text-xs text-muted-foreground">
                ※ 해외직구 배송 단계: 해외배송중 → 통관중 → 국내배송중 → 배송완료
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTrackingDialogOpen(false)}>
              취소
            </Button>
            <Button onClick={handleTrackingSubmit} disabled={updateStatus.isPending}>
              {updateStatus.isPending ? "처리 중..." : "확인"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminOrders;
