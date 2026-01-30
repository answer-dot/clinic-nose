import { useState } from "react";
import { useActiveEvents } from "@/hooks/useEvents";
import { useProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/button";
import { Calendar, ArrowRight, Sparkles, Gift, Camera, ArrowLeft, Users, Package } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { useNavigate } from "react-router-dom";
import ProductCard from "@/components/ProductCard";
import { useAuth } from "@/contexts/AuthContext";
import AdultLoginPromptModal from "@/components/AdultLoginPromptModal";
import AdultVerificationModal from "@/components/AdultVerificationModal";

// 예시 이벤트 데이터 (DB에 데이터가 없을 경우 표시)
const sampleEvents = [
  {
    id: "1",
    title: "닷사이 23 입고 기념 기획전",
    description: "일본 최고의 사케, 닷사이 23을 특별 가격에 만나보세요. 한정 수량으로 진행됩니다.",
    image_url: "/placeholder.svg",
    start_date: "2024-01-15",
    end_date: "2024-02-15",
    icon: Sparkles,
    event_type: "event",
  },
  {
    id: "2",
    title: "주말 한정 위스키 타임 세트",
    description: "금요일부터 일요일까지! 프리미엄 위스키와 안주 페어링 세트를 특별가에 제공합니다.",
    image_url: "/placeholder.svg",
    start_date: "2024-01-20",
    end_date: "2024-01-28",
    icon: Gift,
    event_type: "event",
  },
  {
    id: "3",
    title: "베스트 포토 리뷰어 선정 기획전",
    description: "멋진 포토 리뷰를 남겨주세요! 매월 베스트 리뷰어에게 5만 포인트를 드립니다.",
    image_url: "/placeholder.svg",
    start_date: "2024-01-01",
    end_date: "2024-12-31",
    icon: Camera,
    event_type: "event",
  },
];

// 마감 여부 확인
const isExpired = (endDate: string | null | undefined) => {
  if (!endDate) return false;
  return new Date(endDate) < new Date();
};

// 성인 인증 여부 확인
const isAdultVerified = () => {
  return (
    sessionStorage.getItem("adult_age_verified") === "true" ||
    sessionStorage.getItem("adult_identity_verified") === "true" ||
    sessionStorage.getItem("adult_verified") === "true"
  );
};

interface EventDetailProps {
  event: any;
  onClose: () => void;
  linkedProducts: any[];
}

// 예시 상세 이미지 (입점주 가이드용)
const sampleDetailImages = [
  "https://images.unsplash.com/photo-1516997121675-4c2d1684aa3e?w=800&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800&h=1200&fit=crop",
];

function EventDetail({ event, onClose, linkedProducts }: EventDetailProps) {
  const navigate = useNavigate();
  
  // 상세 이미지가 없으면 샘플 이미지 표시 (입점주 가이드용)
  const detailImages = event.detail_images && event.detail_images.length > 0 
    ? event.detail_images 
    : sampleDetailImages;
  const isUsingExampleImages = !event.detail_images || event.detail_images.length === 0;

  const handleLinkClick = () => {
    if (event.link_url) {
      if (event.link_url.startsWith("http")) {
        window.open(event.link_url, "_blank");
      } else {
        navigate(event.link_url);
      }
    }
  };


  return (
    <div className="min-h-full bg-background">
      {/* Header - 상위 타이틀은 '기획전'으로 통일, 중앙 정렬 */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-center relative h-14">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onClose} 
            className="absolute left-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-bold text-lg">기획전</h1>
        </div>
      </div>

      {/* Banner Image - 헤더와의 여백 추가 */}
      {event.image_url && (
        <div className="mt-4 mx-4">
          <div className="aspect-video bg-muted rounded-xl overflow-hidden">
            <img
              src={event.image_url}
              alt={event.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Info */}
      <div className="p-4 space-y-3 border-b border-border">
        <h2 className="font-bold text-xl">{event.title}</h2>
        {event.subtitle && (
          <p className="text-primary font-medium">{event.subtitle}</p>
        )}
        {event.description && (
          <p className="text-sm text-muted-foreground">{event.description}</p>
        )}
        {event.start_date && event.end_date && (
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {format(new Date(event.start_date), "yyyy.M.d", { locale: ko })} ~ {format(new Date(event.end_date), "yyyy.M.d", { locale: ko })}
          </p>
        )}
        {event.link_url && (
          <Button onClick={handleLinkClick} className="w-full mt-4">
            상품 보러가기
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        )}
      </div>

      {/* Example Images Guide Banner (shown only when using example images) */}
      {isUsingExampleImages && (
        <div className="mx-4 mt-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
          <p className="text-xs text-primary font-medium text-center">
            📸 아래는 예시 이미지입니다. 관리자 페이지에서 실제 기획전 상세 이미지를 등록해주세요.
          </p>
        </div>
      )}

      {/* Detail Images - 세로로 긴 상세 이미지 */}
      <div className="space-y-0">
        {detailImages.map((url: string, index: number) => (
          <img
            key={index}
            src={url}
            alt={`상세 이미지 ${index + 1}`}
            className="w-full"
          />
        ))}
      </div>

      {/* 연결된 상품 섹션 - 상세 이미지 하단 */}
      {linkedProducts.length > 0 && (
        <div className="p-4 space-y-4 border-t border-border">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            기획전 상품 ({linkedProducts.length}개)
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {linkedProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.image_url || "/placeholder.svg"}
                name={product.name}
                description={product.description || ""}
                originalPrice={product.original_price || undefined}
                salePrice={product.sale_price || product.price}
                discount={product.discount_rate || undefined}
                brand={product.brand || undefined}
                isAdult={product.is_adult || false}
              />
            ))}
          </div>
        </div>
      )}

      {/* 유의사항 섹션 */}
      <div className="p-4 space-y-4 border-t border-border bg-muted/30">
        <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
          <Gift className="w-4 h-4 text-primary" />
          기획전 유의사항
        </h3>
        <ul className="space-y-2 text-xs text-muted-foreground leading-relaxed">
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            본 기획전은 재고 소진 시 조기 종료될 수 있습니다.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            기획전 상품은 다른 할인/쿠폰과 중복 적용이 불가합니다.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            기획전 기간 내 주문 건에 한하여 혜택이 적용됩니다.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            부정한 방법으로 참여 시 당첨이 취소될 수 있습니다.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            문의사항은 카카오톡 채널 또는 고객센터로 연락해주세요.
          </li>
        </ul>
      </div>

      {/* Bottom padding */}
      <div className="h-24" />
    </div>
  );
}

const Events = () => {
  const { data: events, isLoading } = useActiveEvents();
  const { data: products } = useProducts();
  const { user } = useAuth();
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const navigate = useNavigate();
  
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [showAdultModal, setShowAdultModal] = useState(false);
  const [pendingEvent, setPendingEvent] = useState<any>(null);

  // DB 이벤트 중 기획전(event 타입)만 필터링 - 공동구매(group_buy)는 완전히 제외
  const displayEvents = events && events.length > 0 
    ? events.filter((e: any) => e.event_type !== 'group_buy')
    : null;

  // 기획전에 성인 상품이 포함되어 있는지 확인
  const hasAdultProducts = (event: any) => {
    if (!products || !event.product_ids) return event.is_adult || false;
    const productIds = Array.isArray(event.product_ids) ? event.product_ids : [];
    const linkedProducts = products.filter(p => productIds.includes(p.id));
    return linkedProducts.some(p => p.is_adult) || event.is_adult;
  };

  const formatDateRange = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return `${format(startDate, "M월 d일", { locale: ko })} ~ ${format(endDate, "M월 d일", { locale: ko })}`;
  };

  const handleEventClick = (event: any) => {
    const isAdult = hasAdultProducts(event);
    
    // 성인 기획전인 경우 인증 체크
    if (isAdult) {
      if (!user) {
        setPendingEvent(event);
        setShowLoginPrompt(true);
        return;
      }
      if (!isAdultVerified()) {
        setPendingEvent(event);
        setShowAdultModal(true);
        return;
      }
    }

    proceedToEvent(event);
  };

  const proceedToEvent = (event: any) => {
    // 외부 링크가 있고 상세 이미지가 없으면 바로 이동
    if (event.link_url && (!event.detail_images || event.detail_images.length === 0)) {
      if (event.link_url.startsWith("http")) {
        window.open(event.link_url, "_blank");
      } else {
        navigate(event.link_url);
      }
    } else {
      // 상세 페이지 표시
      setSelectedEvent(event);
    }
  };

  // 선택된 이벤트에 연결된 상품들
  const getLinkedProducts = (event: any) => {
    if (!products || !event.product_ids) return [];
    const productIds = Array.isArray(event.product_ids) ? event.product_ids : [];
    return products.filter(product => productIds.includes(product.id));
  };

  if (selectedEvent) {
    return (
      <EventDetail 
        event={selectedEvent} 
        onClose={() => setSelectedEvent(null)} 
        linkedProducts={getLinkedProducts(selectedEvent)}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-full bg-background">
        <div className="p-4 space-y-3">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background pb-20">
      {/* 헤더 - 배너 없이 깔끔하게 */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-center relative h-14">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate(-1)}
            className="absolute left-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-bold text-lg">기획전</h1>
        </div>
      </div>

      {/* 기획전 리스트 - 1그리드 (기획전 페이지 전용) - 메인 페이지와 동일한 디자인 */}
      <div className="p-4">
        <div className="flex flex-col gap-3">
          {displayEvents ? (
            // DB에서 가져온 이벤트
            displayEvents.map((event) => {
              const eventType = (event as any).event_type || "event";
              const isGroupBuy = eventType === "group_buy" || eventType === "announcement";
              const expired = isExpired(event.end_date);
              const isAdult = hasAdultProducts(event);
              const shouldBlur = isAdult && (!user || !isAdultVerified());
              
              return (
                <div 
                  key={event.id} 
                  onClick={() => handleEventClick(event)}
                  className="relative w-full h-28 rounded-2xl overflow-hidden cursor-pointer group shadow-md hover:shadow-lg transition-shadow"
                >
                  {/* 배경 이미지 - 카드 전체 꽉 채움 */}
                  {event.image_url ? (
                    <img
                      src={event.image_url}
                      alt={event.title}
                      className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                        shouldBlur ? 'blur-xl' : ''
                      }`}
                      draggable={false}
                    />
                  ) : (
                    <div className={`absolute inset-0 w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ${
                      shouldBlur ? 'blur-xl' : ''
                    }`}>
                      {isGroupBuy ? (
                        <Users className="w-12 h-12 text-primary/30" />
                      ) : (
                        <Sparkles className="w-12 h-12 text-primary/30" />
                      )}
                    </div>
                  )}

                  {/* 검정색 반투명 그라데이션 오버레이 */}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent" />

                  {/* 성인 [19] 뱃지 - 우측 상단 */}
                  {isAdult && (
                    <div className="absolute top-2 right-2 z-[15]">
                      <span className="inline-flex items-center justify-center w-7 h-7 bg-red-600 text-white text-[11px] font-black rounded-full shadow-lg">
                        19
                      </span>
                    </div>
                  )}

                  {/* 블러 시 안내 오버레이 */}
                  {shouldBlur && (
                    <div className="absolute inset-0 z-[12] flex items-center justify-center bg-black/30">
                      <div className="text-center text-white">
                        <span className="inline-flex items-center justify-center w-10 h-10 bg-red-600 text-white text-sm font-black rounded-full mb-2">
                          19
                        </span>
                        <p className="text-xs font-medium">
                          {!user ? "로그인 후 이용 가능" : "성인 인증 필요"}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 기간 라벨 - 우측 상단 (성인 뱃지 아래) */}
                  {event.end_date && !expired && (
                    <div className={`absolute ${isAdult ? 'top-11' : 'top-3'} right-3 z-[5]`}>
                      <span className="inline-flex items-center px-2 py-1 bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium rounded-full">
                        ~{format(new Date(event.end_date), "M월 d일", { locale: ko })}까지
                      </span>
                    </div>
                  )}

                  {/* 마감 오버레이 */}
                  {expired && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
                      <span className="text-white font-bold text-lg">마감</span>
                    </div>
                  )}

                  {/* 텍스트 오버레이 - 흰색 글씨 */}
                  <div className="absolute inset-0 p-4 flex flex-col justify-center z-[5]">
                    {/* 뱃지 */}
                    <div className="mb-1.5 flex-shrink-0 flex items-center gap-1.5">
                      {isGroupBuy ? (
                        expired ? (
                          <span className="inline-flex items-center px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full">
                            마감
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-green-500 text-white text-[10px] font-bold rounded-full">
                            <Users className="w-2.5 h-2.5" /> 공구
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full">
                          기획전
                        </span>
                      )}
                      {/* 성인 인증 필요 텍스트 */}
                      {isAdult && (
                        <span className="text-[10px] text-red-400 font-medium">
                          (성인 인증 필요)
                        </span>
                      )}
                    </div>

                    {/* 제목 */}
                    <h4 className="font-bold text-sm text-white truncate drop-shadow-md pr-2">
                      {event.title}
                    </h4>

                    {/* 설명 */}
                    {event.subtitle && (
                      <p className="text-xs text-white/80 mt-0.5 truncate drop-shadow-sm pr-2">
                        {event.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            // 샘플 이벤트 표시
            sampleEvents.map((event) => {
              const IconComponent = event.icon;
              const isGroupBuy = event.event_type === "group_buy";
              
              return (
                <div 
                  key={event.id} 
                  className="relative w-full h-28 rounded-2xl overflow-hidden cursor-pointer group shadow-md hover:shadow-lg transition-shadow"
                >
                  {/* 배경 그라디언트 */}
                  <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <IconComponent className="w-12 h-12 text-primary/30" />
                  </div>
                  
                  {/* 검정색 반투명 그라데이션 오버레이 */}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent" />
                  
                  {/* 기간 라벨 - 우측 상단 */}
                  {event.end_date && (
                    <div className="absolute top-3 right-3 z-[5]">
                      <span className="inline-flex items-center px-2 py-1 bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium rounded-full">
                        ~{format(new Date(event.end_date), "M월 d일", { locale: ko })}까지
                      </span>
                    </div>
                  )}

                  {/* 텍스트 오버레이 - 흰색 글씨 */}
                  <div className="absolute inset-0 p-4 flex flex-col justify-center z-[5]">
                    {/* 뱃지 */}
                    <div className="mb-1.5 flex-shrink-0">
                      <span className="inline-flex items-center px-2 py-0.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full">
                        기획전
                      </span>
                    </div>

                    {/* 제목 */}
                    <h4 className="font-bold text-sm text-white truncate drop-shadow-md pr-2">
                      {event.title}
                    </h4>

                    {/* 설명 */}
                    {event.description && (
                      <p className="text-xs text-white/80 mt-0.5 truncate drop-shadow-sm pr-2">
                        {event.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 로그인 팝업 */}
      <AdultLoginPromptModal 
        isOpen={showLoginPrompt} 
        onClose={() => setShowLoginPrompt(false)}
        onLogin={() => {
          setShowLoginPrompt(false);
          navigate("/auth");
        }}
      />

      {/* 성인 인증 모달 */}
      <AdultVerificationModal
        isOpen={showAdultModal}
        onClose={() => setShowAdultModal(false)}
        onVerified={() => {
          setShowAdultModal(false);
          if (pendingEvent) {
            proceedToEvent(pendingEvent);
            setPendingEvent(null);
          }
        }}
      />
    </div>
  );
};

export default Events;
