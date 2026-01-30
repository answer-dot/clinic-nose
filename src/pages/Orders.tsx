import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Package, Search, Phone, Hash, ChevronRight, Shield, MessageSquare, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useGuestOrderLookup, useMyOrders, ORDER_STATUS_LABELS, type OrderStatus } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DeliveryStatusTracker from "@/components/DeliveryStatusTracker";
import BankAccountInfo from "@/components/BankAccountInfo";
import OrderReviewModal from "@/components/OrderReviewModal";
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";

// 주문별 리뷰 작성 여부 확인 훅
const useOrderReviews = (orderIds: string[]) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ["order-reviews", orderIds, user?.id],
    queryFn: async () => {
      if (!user || orderIds.length === 0) return {};
      
      const { data, error } = await supabase
        .from("reviews")
        .select("order_id")
        .eq("user_id", user.id)
        .in("order_id", orderIds);
      
      if (error) throw error;
      
      // order_id를 key로 하는 맵 반환
      const reviewedMap: Record<string, boolean> = {};
      data?.forEach(r => {
        if (r.order_id) reviewedMap[r.order_id] = true;
      });
      return reviewedMap;
    },
    enabled: !!user && orderIds.length > 0,
  });
};

// 상품 존재 여부 확인 훅
const useValidProductIds = (productIds: string[]) => {
  return useQuery({
    queryKey: ["valid-product-ids", productIds],
    queryFn: async () => {
      if (productIds.length === 0) return new Set<string>();
      
      const { data, error } = await supabase
        .from("products")
        .select("id")
        .in("id", productIds);
      
      if (error) throw error;
      
      return new Set(data?.map(p => p.id) || []);
    },
    enabled: productIds.length > 0,
  });
};

const Orders = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: myOrders, isLoading: isLoadingMyOrders } = useMyOrders();
  const guestOrderLookup = useGuestOrderLookup();
  
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [foundOrder, setFoundOrder] = useState<any>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [reviewModalOrder, setReviewModalOrder] = useState<any>(null);
  
  // 리뷰 가능한 주문의 product_id 목록 (배송 완료 상태만!)
  const reviewEligibleProductIds = (myOrders || [])
    .filter((o: any) => ["delivered", "completed"].includes(o.status) && o.product_id)
    .map((o: any) => o.product_id)
    .filter((id: string, index: number, self: string[]) => self.indexOf(id) === index); // 중복 제거
  
  // 실제 존재하는 product_id 확인
  const { data: validProductIds } = useValidProductIds(reviewEligibleProductIds);
  
  // 리뷰 가능한 주문 ID 목록 (배송 완료 상태만!)
  const reviewEligibleOrderIds = (myOrders || [])
    .filter((o: any) => ["delivered", "completed"].includes(o.status) && o.product_id)
    .map((o: any) => o.id);
  
  const { data: reviewedOrders } = useOrderReviews(reviewEligibleOrderIds);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!orderNumber.trim() || !phone.trim()) {
      toast.error("주문번호와 휴대폰 번호를 모두 입력해주세요");
      return;
    }

    try {
      const order = await guestOrderLookup.mutateAsync({ 
        orderNumber: orderNumber.trim(), 
        phone: phone.trim() 
      });
      setFoundOrder(order);
      toast.success("주문 정보를 찾았습니다");
    } catch (error: any) {
      toast.error(error.message || "주문을 찾을 수 없습니다");
      setFoundOrder(null);
    }
  };

  const resetSearch = () => {
    setOrderNumber("");
    setPhone("");
    setFoundOrder(null);
  };

  // 통관부호 표시 (DB 컬럼 또는 배송메시지에서 추출)
  const getCustomsCode = (order: any): string | null => {
    // 먼저 DB 컬럼 확인
    if (order.customs_code) {
      return order.customs_code;
    }
    // 레거시: 배송 메시지에서 추출
    if (order.delivery_message) {
      const match = order.delivery_message.match(/\[통관부호:\s*(P\d{12})\]/);
      return match ? match[1] : null;
    }
    return null;
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
      case "preparing":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300";
      case "overseas_shipping":
      case "customs":
      case "domestic_shipping":
        return "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300";
      case "delivered":
        return "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300";
      case "cancelled":
        return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
      case "pending":
      default:
        return "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300";
    }
  };

  // 리뷰 작성 가능 여부 확인 (배송 완료 상태 + 상품 존재 확인)
  const canWriteReview = (order: any): boolean => {
    if (!order.product_id) return false;
    if (!validProductIds?.has(order.product_id)) return false;
    // 🚨 핵심: 배송 완료(delivered) 또는 완료(completed) 상태만 리뷰 가능!
    return ["delivered", "completed"].includes(order.status);
  };

  // 리뷰 작성 완료 여부 확인
  const hasReviewed = (orderId: string): boolean => {
    return reviewedOrders?.[orderId] === true;
  };

  // 배송 전 상태 문구 반환
  const getPreDeliveryStatusText = (status: string): string => {
    switch (status) {
      case "pending": return "결제 대기 중";
      case "paid": return "결제 완료 - 배송 준비 중";
      case "preparing": return "배송 준비 중";
      case "overseas_shipping": return "해외 배송 중";
      case "customs": return "통관 진행 중";
      case "domestic_shipping": return "국내 배송 중";
      case "shipped": return "배송 중";
      default: return "배송 준비 중";
    }
  };

  const OrderCard = ({ order, onClick, showReviewButton = false }: { order: any; onClick?: () => void; showReviewButton?: boolean }) => {
    const customsCode = getCustomsCode(order);
    // total_amount 사용 (DB 컬럼명과 일치)
    const totalPrice = order.total_amount ?? order.total_price ?? 0;
    const canReview = canWriteReview(order);
    const reviewed = hasReviewed(order.id);
    
    // 🚨 배송 완료 전 상태인지 확인
    const isPreDelivery = !["delivered", "completed", "cancelled", "refunded"].includes(order.status);
    
    const handleReviewClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      
      // 🚨 프론트엔드 추가 방어: 배송 완료 전이면 작성 불가
      if (isPreDelivery) {
        toast.error("배송 완료 후에 정성스러운 후기를 남겨주세요!");
        return;
      }
      
      if (reviewed) {
        // 작성한 후기 보기 - 상품 상세로 이동
        if (order.product_id) {
          navigate(`/product/${order.product_id}#reviews`);
        }
      } else {
        // 후기 작성 모달 열기
        setReviewModalOrder({
          id: order.id,
          order_number: order.order_number,
          product_id: order.product_id,
          product_name: order.product_name,
          product_image: order.product_image,
          is_adult_product: order.is_adult_product || false,
        });
      }
    };
    
    return (
      <div 
        className="bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/50 transition-colors"
        onClick={onClick}
      >
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm text-muted-foreground">
              {order.order_number || "주문번호 없음"}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeStyle(order.status)}`}>
              {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status || "상태 없음"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {order.created_at 
              ? format(new Date(order.created_at), "yyyy년 M월 d일 HH:mm", { locale: ko })
              : "날짜 정보 없음"
            }
          </p>
        </div>

        <div className="p-4">
          <div className="flex gap-3">
            {order.product_image ? (
              <img 
                src={order.product_image} 
                alt={order.product_name || "상품"}
                className="w-20 h-20 object-cover rounded-lg border border-border"
              />
            ) : (
              <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center border border-border">
                <Package className="w-8 h-8 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-sm line-clamp-2-ellipsis leading-relaxed">
                {order.product_name || "상품명 없음"}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">수량: {order.quantity ?? 1}개</p>
              <p className="text-base font-bold text-primary mt-1">
                {totalPrice.toLocaleString()}원
              </p>
              {customsCode && (
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  통관: {customsCode}
                </p>
              )}
            </div>
            {onClick && <ChevronRight className="w-5 h-5 text-muted-foreground self-center flex-shrink-0" />}
          </div>
          
          {/* 후기 작성 버튼 영역 */}
          {showReviewButton && order.product_id && validProductIds?.has(order.product_id) && (
            <div className="mt-4 pt-3 border-t border-border">
              {canReview ? (
                reviewed ? (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full gap-2 text-muted-foreground"
                    onClick={handleReviewClick}
                  >
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    작성한 후기 보기
                  </Button>
                ) : (
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="w-full gap-2"
                    onClick={handleReviewClick}
                  >
                    <MessageSquare className="w-4 h-4" />
                    후기 작성하기
                  </Button>
                )
              ) : isPreDelivery ? (
                // 🚨 배송 완료 전: 비활성화된 버튼으로 상태 표시
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full gap-2 text-muted-foreground cursor-not-allowed opacity-60"
                  disabled
                >
                  <Package className="w-4 h-4" />
                  {getPreDeliveryStatusText(order.status)}
                </Button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    );
  };

  const OrderDetail = ({ order, onBack }: { order: any; onBack: () => void }) => {
    const customsCode = getCustomsCode(order);
    const isPending = order.status === "pending" || order.status === "paid";
    const canReview = canWriteReview(order);
    const reviewed = hasReviewed(order.id);
    
    const handleReviewClick = () => {
      if (reviewed) {
        if (order.product_id) {
          navigate(`/product/${order.product_id}#reviews`);
        }
      } else {
        setReviewModalOrder({
          id: order.id,
          order_number: order.order_number,
          product_id: order.product_id,
          product_name: order.product_name,
          product_image: order.product_image,
          is_adult_product: order.is_adult_product || false,
        });
      }
    };
    
    return (
      <div className="space-y-6">
        <Button variant="outline" onClick={onBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          목록으로
        </Button>

        <OrderCard order={order} />
        
        {/* 후기 작성 버튼 - 상세에서도 표시 */}
        {canReview && (
          <div className="bg-card border border-border rounded-xl p-4">
            {reviewed ? (
              <Button 
                variant="outline" 
                className="w-full gap-2"
                onClick={handleReviewClick}
              >
                <CheckCircle className="w-4 h-4 text-green-500" />
                작성한 후기 보기
              </Button>
            ) : (
              <Button 
                className="w-full gap-2"
                onClick={handleReviewClick}
              >
                <MessageSquare className="w-4 h-4" />
                후기 작성하기
              </Button>
            )}
          </div>
        )}

        {/* 무통장 입금 계좌 정보 - 결제 대기 또는 결제 완료 상태일 때만 표시 */}
        {isPending && (
          <BankAccountInfo showTitle={true} showNotice={true} variant="default" />
        )}

        {/* 배송 정보 */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h4 className="font-medium text-sm">배송 정보</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">받는 분</span>
              <span>{order.customer_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">연락처</span>
              <span>{order.customer_phone}</span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-muted-foreground">배송지</span>
              <span className="text-right max-w-[200px]">{order.customer_address}</span>
            </div>
            {order.delivery_message && (
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground">배송 메시지</span>
                <span className="text-right max-w-[200px]">{order.delivery_message}</span>
              </div>
            )}
          </div>
        </div>

        {/* 통관 정보 */}
        {customsCode && (
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <h4 className="font-medium text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              통관 정보
            </h4>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">개인통관고유부호</span>
              <span className="font-mono">{customsCode}</span>
            </div>
          </div>
        )}

        <DeliveryStatusTracker 
          currentStatus={order.status as OrderStatus}
          trackingNumber={order.tracking_number}
        />
      </div>
    );
  };

  // 비회원 주문 조회 UI
  const GuestOrderLookup = () => (
    <div className="space-y-6">
      {!foundOrder ? (
        <>
          <div className="text-center py-6">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">비회원 주문 조회</h2>
            <p className="text-sm text-muted-foreground">
              주문 시 입력한 주문번호와 휴대폰 번호로<br />
              주문 내역을 확인하실 수 있습니다.
            </p>
          </div>

          <form onSubmit={handleSearch} className="space-y-4 bg-card border border-border rounded-xl p-4">
            <div className="space-y-2">
              <Label htmlFor="orderNumber" className="flex items-center gap-2">
                <Hash className="w-4 h-4" />
                주문번호
              </Label>
              <Input
                id="orderNumber"
                placeholder="예: ORD-20250121-12345"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                className="font-mono"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                휴대폰 번호
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="예: 010-1234-5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <Button 
              type="submit" 
              className="w-full gap-2"
              disabled={guestOrderLookup.isPending}
            >
              {guestOrderLookup.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                  조회 중...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  주문 조회
                </>
              )}
            </Button>
          </form>

          <div className="bg-muted/50 rounded-xl p-4 space-y-2 text-sm">
            <p className="font-medium text-foreground">📌 안내사항</p>
            <ul className="list-disc list-inside text-muted-foreground space-y-1 text-xs">
              <li>주문번호는 주문 완료 후 발송된 문자 또는 이메일에서 확인 가능합니다.</li>
              <li>휴대폰 번호는 주문 시 입력한 번호와 동일해야 합니다.</li>
              <li>정보가 일치하지 않으면 주문 조회가 불가합니다.</li>
            </ul>
          </div>
        </>
      ) : (
        <OrderDetail order={foundOrder} onBack={resetSearch} />
      )}
    </div>
  );

  // 회원 주문 목록 UI
  const MemberOrderList = () => {
    if (selectedOrder) {
      return <OrderDetail order={selectedOrder} onBack={() => setSelectedOrder(null)} />;
    }

    if (isLoadingMyOrders) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }

    if (!myOrders || myOrders.length === 0) {
      return (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-2">주문 내역이 없습니다</h2>
          <p className="text-sm text-muted-foreground mb-4">
            아직 주문하신 상품이 없어요.<br />
            마음에 드는 상품을 찾아보세요!
          </p>
          <Button onClick={() => navigate("/")}>쇼핑하러 가기</Button>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          총 {myOrders.length}건의 주문
        </p>
        {myOrders.map((order) => (
          <OrderCard 
            key={order.id} 
            order={order} 
            onClick={() => setSelectedOrder(order)}
            showReviewButton={true}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">주문 내역</h1>
        </div>
      </header>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        {user ? (
          <Tabs defaultValue="my-orders" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="my-orders">내 주문</TabsTrigger>
              <TabsTrigger value="guest-lookup">비회원 조회</TabsTrigger>
            </TabsList>
            <TabsContent value="my-orders">
              <MemberOrderList />
            </TabsContent>
            <TabsContent value="guest-lookup">
              <GuestOrderLookup />
            </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-6">
            <GuestOrderLookup />
            
            <div className="text-center border-t border-border pt-6">
              <p className="text-sm text-muted-foreground mb-3">
                회원이시라면 로그인 후 더 편리하게 조회하세요
              </p>
              <Button variant="outline" onClick={() => navigate("/auth")}>
                로그인하기
              </Button>
            </div>
          </div>
        )}
      </main>
      
      {/* 후기 작성 모달 */}
      {reviewModalOrder && (
        <OrderReviewModal
          isOpen={!!reviewModalOrder}
          onClose={() => setReviewModalOrder(null)}
          order={reviewModalOrder}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["order-reviews"] });
            queryClient.invalidateQueries({ queryKey: ["my-orders"] });
          }}
        />
      )}
    </div>
  );
};

export default Orders;