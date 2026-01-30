import { Check, Package, Plane, FileCheck, Truck, Home } from "lucide-react";
import { ORDER_STATUS_LABELS, DELIVERY_STEPS, type OrderStatus } from "@/hooks/useOrders";
import { cn } from "@/lib/utils";

interface DeliveryStatusTrackerProps {
  currentStatus: OrderStatus;
  trackingNumber?: string | null;
}

const STEP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  paid: Check,
  preparing: Package,
  overseas_shipping: Plane,
  customs: FileCheck,
  domestic_shipping: Truck,
  delivered: Home,
};

// 택배사 조회 URL 생성
const getTrackingUrl = (trackingNumber: string) => {
  // CJ대한통운 기본 설정 (국내 배송 시)
  // 실제로는 택배사별로 다른 URL을 사용할 수 있음
  return `https://trace.cjlogistics.com/next/tracking.html?wblNo=${trackingNumber}`;
};

const DeliveryStatusTracker = ({ currentStatus, trackingNumber }: DeliveryStatusTrackerProps) => {
  // 취소/대기 상태는 배송 추적에서 제외
  if (currentStatus === "cancelled" || currentStatus === "pending") {
    return (
      <div className="bg-muted/50 rounded-lg p-4 text-center">
        <p className="text-muted-foreground">
          {currentStatus === "cancelled" ? "주문이 취소되었습니다" : "결제 대기 중입니다"}
        </p>
      </div>
    );
  }

  const currentStepIndex = DELIVERY_STEPS.indexOf(currentStatus);

  return (
    <div className="space-y-4">
      {/* 배송 단계 표시 */}
      <div className="bg-background border border-border rounded-xl p-4 md:p-6">
        <h3 className="font-semibold text-sm mb-4">배송 현황</h3>
        
        {/* 데스크톱: 가로 표시 */}
        <div className="hidden md:flex items-center justify-between relative">
          {/* 연결선 */}
          <div className="absolute top-5 left-0 right-0 h-0.5 bg-muted" />
          <div 
            className="absolute top-5 left-0 h-0.5 bg-primary transition-all duration-500"
            style={{ 
              width: `${(currentStepIndex / (DELIVERY_STEPS.length - 1)) * 100}%` 
            }}
          />
          
          {DELIVERY_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[step];
            const isCompleted = index <= currentStepIndex;
            const isCurrent = index === currentStepIndex;
            
            return (
              <div key={step} className="flex flex-col items-center relative z-10">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                  isCompleted 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted text-muted-foreground",
                  isCurrent && "ring-4 ring-primary/20"
                )}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className={cn(
                  "text-xs mt-2 whitespace-nowrap",
                  isCompleted ? "text-foreground font-medium" : "text-muted-foreground"
                )}>
                  {ORDER_STATUS_LABELS[step]}
                </span>
              </div>
            );
          })}
        </div>

        {/* 모바일: 세로 표시 */}
        <div className="md:hidden space-y-3">
          {DELIVERY_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[step];
            const isCompleted = index <= currentStepIndex;
            const isCurrent = index === currentStepIndex;
            
            return (
              <div key={step} className="flex items-center gap-3">
                <div className="relative">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center transition-all",
                    isCompleted 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground",
                    isCurrent && "ring-2 ring-primary/30"
                  )}>
                    <Icon className="w-4 h-4" />
                  </div>
                  {/* 연결선 */}
                  {index < DELIVERY_STEPS.length - 1 && (
                    <div className={cn(
                      "absolute top-8 left-1/2 -translate-x-1/2 w-0.5 h-3",
                      index < currentStepIndex ? "bg-primary" : "bg-muted"
                    )} />
                  )}
                </div>
                <span className={cn(
                  "text-sm",
                  isCompleted ? "text-foreground font-medium" : "text-muted-foreground"
                )}>
                  {ORDER_STATUS_LABELS[step]}
                  {isCurrent && <span className="ml-2 text-xs text-primary">(현재)</span>}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 실시간 배송 조회 버튼 */}
      {trackingNumber && (currentStatus === "domestic_shipping" || currentStatus === "delivered") && (
        <a
          href={getTrackingUrl(trackingNumber)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium hover:bg-primary/90 transition-colors"
        >
          <Truck className="w-5 h-5" />
          실시간 배송 조회
        </a>
      )}

      {trackingNumber && (
        <div className="flex items-center justify-between bg-muted/50 rounded-lg p-3">
          <span className="text-sm text-muted-foreground">운송장 번호</span>
          <span className="font-mono text-sm font-medium">{trackingNumber}</span>
        </div>
      )}
    </div>
  );
};

export default DeliveryStatusTracker;