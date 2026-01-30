import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useActiveEvents } from "@/hooks/useEvents";
import { useProducts } from "@/hooks/useProducts";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Users, Gift, ChevronRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import AdultLoginPromptModal from "@/components/AdultLoginPromptModal";
import AdultVerificationModal from "@/components/AdultVerificationModal";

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

const EventSection = () => {
  const { data: events, isLoading } = useActiveEvents();
  const { data: products } = useProducts();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [showAdultModal, setShowAdultModal] = useState(false);

  // 기획전에 성인 상품이 포함되어 있는지 확인
  const hasAdultProducts = (event: any) => {
    if (!products || !event.product_ids) return event.is_adult || false;
    const productIds = Array.isArray(event.product_ids) ? event.product_ids : [];
    const linkedProducts = products.filter(p => productIds.includes(p.id));
    return linkedProducts.some(p => p.is_adult) || event.is_adult;
  };

  const handleEventClick = (event: any, isAdult: boolean) => {
    // 성인 기획전인 경우 인증 체크
    if (isAdult) {
      if (!user) {
        setShowLoginPrompt(true);
        return;
      }
      if (!isAdultVerified()) {
        setShowAdultModal(true);
        return;
      }
    }

    if (event.link_url) {
      if (event.link_url.startsWith("http")) {
        window.open(event.link_url, "_blank");
      } else {
        navigate(event.link_url);
      }
    } else {
      navigate("/events");
    }
  };

  if (isLoading) {
    return (
      <section className="py-5 px-5">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-bold text-foreground">기획전</h3>
          </div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="w-full h-28 rounded-2xl" />
          ))}
        </div>
      </section>
    );
  }

  if (!events || events.length === 0) {
    return null;
  }

  // 공동구매(group_buy) 제외 후 최신순 정렬, 3개만 노출
  const sortedEvents = [...events]
    .filter((e: any) => e.event_type !== 'group_buy')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 3);

  return (
    <section className="py-5 px-5">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-bold text-foreground">기획전</h3>
        </div>
        <Link 
          to="/events" 
          className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          더보기
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 이미지 배경 카드 리스트 */}
      <div className="space-y-3">
      {sortedEvents.map((event) => {
          const expired = isExpired(event.end_date);
          const isGroupBuy = false;
          const isAdult = hasAdultProducts(event);
          const shouldBlur = isAdult && (!user || !isAdultVerified());

          return (
            <div
              key={event.id}
              onClick={() => handleEventClick(event, isAdult)}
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
                    <Gift className="w-12 h-12 text-primary/30" />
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

              {/* 공구 마감일 - 우측 상단 (성인 뱃지 아래) */}
              {isGroupBuy && event.end_date && !expired && (
                <div className={`absolute ${isAdult ? 'top-11' : 'top-3'} right-3 z-[5]`}>
                  <span className="inline-flex items-center px-2 py-1 bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium rounded-full">
                    ~{new Date(event.end_date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}까지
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

                {/* 기획전 마감일 표시 (공구는 우측 상단에 표시) */}
                {!isGroupBuy && event.end_date && !expired && (
                  <p className="text-[10px] text-white/70 mt-1 truncate">
                    ~{new Date(event.end_date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}까지
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 하단 더보기 버튼 */}
      <Link
        to="/events"
        className="flex items-center justify-center gap-1 w-full h-12 mt-4 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-xl transition-colors hover:bg-muted/50"
      >
        전체 기획전 보기
        <ChevronRight className="w-4 h-4" />
      </Link>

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
        }}
      />
    </section>
  );
};

export default EventSection;