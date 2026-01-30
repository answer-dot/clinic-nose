import { useNavigate, useLocation } from "react-router-dom";
import { CheckCircle2, Package, Home, Search, AlertCircle, Copy, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { sendOrderNotifications, OrderNotificationData } from "@/hooks/useOrderNotificationService";
import BankAccountInfo from "@/components/BankAccountInfo";

interface OrderSuccessState {
  orderNumber: string;
  totalPrice: number;
  shippingFee?: number;
  productPrice?: number;
  productName: string;
  customerPhone?: string;
  customerName?: string;
  shippingAddress?: string;
  customsCode?: string;
}

/**
 * 주문 완료 페이지
 * 
 * ⚠️ 중요: 결제 완료 ≠ 성인인증 완료
 * 
 * 이 페이지에서는 성인인증 상태를 절대 변경하지 않습니다.
 * - sessionStorage의 adult_* 키를 설정하지 않음
 * - 결제와 성인인증은 완전히 독립적인 프로세스
 * - 성인인증은 별도의 연령/본인 확인 절차(생년월일, PASS 등)를 통해서만 가능
 */
const OrderSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { clearCart } = useCart();
  const state = location.state as OrderSuccessState | null;

  useEffect(() => {
    // 주문 완료 시 장바구니 비우기
    // ⚠️ 주의: 여기서 성인인증 상태(adult_verified, adult_age_verified 등)를 
    // 절대 변경하지 않습니다. 결제와 성인인증은 완전히 별개입니다.
    if (state?.orderNumber) {
      clearCart();
      
      // 외부 알림 시스템으로 주문 정보 전송 (확장 가능한 구조)
      const notificationData: OrderNotificationData = {
        orderNumber: state.orderNumber,
        customerName: state.customerName || '고객',
        customerPhone: state.customerPhone || '',
        productName: state.productName,
        totalPrice: state.totalPrice,
        shippingAddress: state.shippingAddress,
        customsCode: state.customsCode,
        createdAt: new Date().toISOString(),
      };
      
      // 비동기로 알림 전송 (실패해도 UI에 영향 없음)
      sendOrderNotifications(notificationData).catch(error => {
        console.error('[OrderSuccess] 알림 전송 실패:', error);
      });
    }

  }, [state?.orderNumber, clearCart]);

  const handleCopyOrderNumber = () => {
    if (state?.orderNumber) {
      navigator.clipboard.writeText(state.orderNumber);
      toast.success("주문번호가 복사되었습니다.");
    }
  };

  if (!state) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <p className="text-muted-foreground mb-4">주문 정보가 없습니다.</p>
        <Button onClick={() => navigate("/")}>홈으로 돌아가기</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Success Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        {/* Success Icon - 단순화된 체크 아이콘 */}
        <div className="mb-6">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>
        </div>

        {/* Success Message */}
        <h1 className="text-2xl font-bold mb-2">주문이 성공적으로 접수되었습니다!</h1>
        <p className="text-muted-foreground mb-6">
          주문해 주셔서 감사합니다
        </p>

        {/* Order Number - 정갈한 스타일 */}
        <div className="w-full max-w-sm bg-muted/50 rounded-xl p-5 mb-4">
          <p className="text-xs text-muted-foreground mb-1">주문번호</p>
          <div className="flex items-center justify-center gap-2">
            <p className="font-mono font-bold text-xl text-foreground">{state.orderNumber}</p>
            <button 
              onClick={handleCopyOrderNumber}
              className="p-1.5 hover:bg-muted rounded transition-colors"
              title="주문번호 복사"
            >
              <Copy className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* 비회원 안내 문구 */}
        <Alert className="w-full max-w-sm mb-6 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-xs text-amber-700 dark:text-amber-400">
            <strong>비회원 주문 안내:</strong> 주문조회는 <strong>주문번호</strong>와 <strong>휴대폰 번호</strong>가 필요합니다. 
            꼭 메모해두세요!
          </AlertDescription>
        </Alert>

        {/* Order Info Card */}
        <div className="w-full max-w-sm bg-card rounded-xl border border-border p-5 mb-6 text-left">
          <div className="flex items-center gap-3 mb-4 pb-4 border-b border-border">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">주문 상품</p>
              <p className="font-medium text-sm truncate max-w-[200px]">{state.productName}</p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            {state.productPrice !== undefined && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">상품 금액</span>
                <span className="text-foreground">
                  {state.productPrice.toLocaleString()}원
                </span>
              </div>
            )}
            {state.shippingFee !== undefined && (
              <div className="flex justify-between">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Truck className="w-3 h-3" />
                  배송비
                </span>
                {state.shippingFee === 0 ? (
                  <span className="text-foreground font-medium">무료</span>
                ) : (
                  <span className="text-foreground">{state.shippingFee.toLocaleString()}원</span>
                )}
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-border">
              <span className="text-muted-foreground font-medium">총 결제 금액</span>
              <span className="font-bold text-foreground">
                {state.totalPrice.toLocaleString()}원
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">주문 상태</span>
              <span className="text-foreground font-medium">결제 완료</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">배송 상태</span>
              <span className="text-foreground font-medium">상품 준비중</span>
            </div>
          </div>
        </div>

        {/* 무통장 입금 계좌 정보 */}
        <div className="w-full max-w-sm mb-6">
          <BankAccountInfo showTitle={true} showNotice={true} />
        </div>

        {/* Delivery Info */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Package className="w-4 h-4" />
          <span>배송 준비 중입니다. 빠르게 보내드릴게요!</span>
        </div>
      </div>

      {/* Bottom Buttons */}
      <div className="p-4 space-y-3 border-t border-border">
        <Button
          onClick={() => navigate("/")}
          className="w-full h-12 text-base font-bold"
        >
          <Home className="w-5 h-5 mr-2" />
          쇼핑 계속하기
        </Button>
        <Button
          variant="outline"
          onClick={() => navigate("/orders")}
          className="w-full h-12 text-base"
        >
          <Search className="w-5 h-5 mr-2" />
          주문내역 확인하기
        </Button>
      </div>
    </div>
  );
};

export default OrderSuccess;
