import { useState, useEffect, useMemo } from "react";
import { useGroupBuyProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Home, Clock, Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import AdultVerificationModal from "@/components/AdultVerificationModal";
import AdultLoginPromptModal from "@/components/AdultLoginPromptModal";

// 성인 인증 확인 함수
const isAdultVerified = (): boolean => {
  return sessionStorage.getItem("adult_age_verified") === "true" ||
         sessionStorage.getItem("adult_verified") === "true" || 
         sessionStorage.getItem("adult_category_verified") === "true" ||
         sessionStorage.getItem("adult_identity_verified") === "true";
};

// 할인율 계산 - DB 기반
const calculateDiscount = (originalPrice: number, salePrice: number): number => {
  if (!originalPrice || originalPrice <= salePrice) return 0;
  return Math.round((1 - salePrice / originalPrice) * 100);
};

// 마감 여부 확인
const isExpired = (endDate: string | null | undefined) => {
  if (!endDate) return false;
  return new Date(endDate) < new Date();
};

// 리스트용 카운트다운 타이머
const ListCountdownTimer = ({ endDate }: { endDate: Date }) => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = endDate.getTime() - Date.now();
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, [endDate]);

  if (timeLeft.days === 0 && timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0) {
    return <span className="text-white/80">마감</span>;
  }

  if (timeLeft.days > 0) {
    return <span>{timeLeft.days}일 {timeLeft.hours}시간</span>;
  }
  if (timeLeft.hours > 0) {
    return <span>{timeLeft.hours}시간 {timeLeft.minutes}분</span>;
  }
  return <span>{timeLeft.minutes}:{timeLeft.seconds.toString().padStart(2, '0')}</span>;
};

// 공동구매 카드 컴포넌트
interface GroupBuyCardProps {
  id: string;
  image: string;
  name: string;
  description: string;
  originalPrice: number;
  groupBuyPrice: number;
  participants: number;
  targetParticipants: number;
  discount: number;
  endDate: string | null | undefined;
  isAdult?: boolean;
  shouldBlur?: boolean;
  isLoggedIn?: boolean;
  onClick: () => void;
}

const GroupBuyCard = ({
  id,
  image,
  name,
  description,
  originalPrice,
  groupBuyPrice,
  participants,
  targetParticipants,
  discount,
  endDate,
  isAdult = false,
  shouldBlur = false,
  isLoggedIn = false,
  onClick,
}: GroupBuyCardProps) => {
  // 퍼센트 계산: 100% 상한 제한
  const progress = Math.min((participants / targetParticipants) * 100, 100);
  const hasEndDate = endDate && !isExpired(endDate);
  const isSoldOut = participants >= targetParticipants;

  return (
    <div
      className="w-full cursor-pointer group"
      onClick={onClick}
    >
      {/* 이미지 영역 - 2열 그리드용 축소 */}
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <img
          src={image}
          alt={name}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${shouldBlur ? 'blur-lg' : ''}`}
          onError={(e) => {
            e.currentTarget.src = "/placeholder.svg";
          }}
        />
        
        {/* 성인 상품 블러 오버레이 */}
        {shouldBlur && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-white text-center p-2 z-10">
            <Lock className="w-8 h-8 mb-2" />
            <span className="text-xs font-bold leading-tight">
              성인 인증 필요
            </span>
            <span className="text-[10px] mt-1 opacity-80">
              {!isLoggedIn ? "로그인 후 이용 가능" : "인증 후 이용 가능"}
            </span>
          </div>
        )}
        
        {/* 성인 상품 [19] 뱃지 */}
        {isAdult && (
          <div className="absolute top-2 left-2 z-[15]">
            <span className="inline-flex items-center justify-center w-6 h-6 bg-red-600 text-white text-[10px] font-bold rounded-full shadow-lg ring-2 ring-white/50">
              19
            </span>
          </div>
        )}
        
        {/* 타이머 - 우측 상단 (빨간 배경) */}
        {hasEndDate && (
          <div className="absolute top-2 right-2 bg-red-500 text-white text-[9px] font-medium px-1.5 py-0.5 rounded-full flex items-center gap-0.5 z-[5]">
            <Clock className="w-2.5 h-2.5" />
            <ListCountdownTimer endDate={new Date(endDate)} />
          </div>
        )}
      </div>

      {/* 정보 영역 - 컴팩트하게 */}
      <div className="pt-2 space-y-1">
        {/* 상품명 */}
        <h4 className="text-xs font-bold text-foreground line-clamp-2 leading-snug">
          {name}
        </h4>

        {/* SEO: 성인 상품 안내 문구 */}
        {isAdult && shouldBlur && (
          <p className="text-[10px] text-amber-600 dark:text-amber-400 leading-snug" style={{ wordBreak: 'keep-all' }}>
            성인 인증 후 상세 확인 가능
          </p>
        )}

        {/* 가격 */}
        <div className="flex items-baseline gap-1">
          {discount > 0 && (
            <span className="text-primary font-bold text-xs">{discount}%</span>
          )}
          <span className="text-foreground font-bold text-sm">
            {groupBuyPrice.toLocaleString()}
            <span className="text-xs font-medium">원</span>
          </span>
        </div>

        {/* 달성률 바 */}
        <div className="space-y-0.5">
          <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-muted-foreground">
              <span className="text-foreground font-medium">{Math.round(progress)}%</span> 달성
            </span>
            <span className="text-muted-foreground">
              {participants}/{targetParticipants}명
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const GroupBuyPage = () => {
  const { data: products, isLoading } = useGroupBuyProducts();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showAdultModal, setShowAdultModal] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);

  // 공동구매 아이템 타입 정의
  type GroupBuyItem = {
    id: string;
    image: string;
    name: string;
    description: string;
    originalPrice: number;
    groupBuyPrice: number;
    participants: number;
    targetParticipants: number;
    discount: number;
    endDate: string | null | undefined;
    isAdult: boolean;
  };

  // 공동구매 상품 데이터 변환 - 종료된 공구 필터링
  const { activeItems, expiredItems } = useMemo(() => {
    if (!products || products.length === 0) {
      return { activeItems: [] as GroupBuyItem[], expiredItems: [] as GroupBuyItem[] };
    }

    const active: GroupBuyItem[] = [];
    const expired: GroupBuyItem[] = [];

    products.forEach((product) => {
      const groupBuyPrice = (product as any).group_buy_price || product.sale_price || 0;
      const targetParticipants = (product as any).group_buy_target || 50;
      const participants = (product as any).group_buy_current_participants || 0;
      const originalPrice = product.original_price || Math.round(groupBuyPrice * 1.25);
      const discount = calculateDiscount(originalPrice, groupBuyPrice);
      const endDate = (product as any).group_buy_end_date;

      const item: GroupBuyItem = {
        id: product.id,
        image: product.image_url || "/placeholder.svg",
        name: product.name,
        description: product.description || "",
        originalPrice,
        groupBuyPrice,
        participants,
        targetParticipants,
        discount,
        endDate,
        isAdult: product.is_adult || false,
      };

      // 종료 여부 확인
      if (isExpired(endDate)) {
        expired.push(item);
      } else {
        active.push(item);
      }
    });

    return { activeItems: active, expiredItems: expired };
  }, [products]);

  // 기존 displayItems 참조 유지 (하위 호환)
  const displayItems = activeItems;

  // 상품 클릭 시 동적 라우트로 이동
  const handleItemClick = (item: typeof displayItems[0]) => {
    // 성인 상품 + 비로그인 → 로그인 유도
    if (item.isAdult && !user) {
      setPendingProductId(item.id);
      setShowLoginPrompt(true);
      return;
    }
    // 성인 상품 + 로그인됨 + 미인증 → 성인 인증 모달
    if (item.isAdult && !isAdultVerified()) {
      setPendingProductId(item.id);
      setShowAdultModal(true);
      return;
    }
    // 일반 상품 또는 인증 완료
    navigate(`/group-buy/${item.id}`);
  };

  const handleAdultVerified = () => {
    setShowAdultModal(false);
    if (pendingProductId) {
      navigate(`/group-buy/${pendingProductId}`);
      setPendingProductId(null);
    }
  };

  const handleLoginRedirect = () => {
    setShowLoginPrompt(false);
    navigate("/auth");
  };

  if (isLoading) {
    return (
      <div className="min-h-full bg-background">
        <div className="p-4 space-y-3">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-full bg-background pb-20">
        {/* 헤더 */}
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
            <h1 className="font-bold text-lg">공동구매</h1>
          </div>
        </div>

        {/* 공동구매 상품 리스트 - 2열 그리드 */}
        <div className="p-4">
          <div className="grid grid-cols-2 gap-3">
            {displayItems.length > 0 ? (
              displayItems.map((item) => (
                <GroupBuyCard
                  key={item.id}
                  id={item.id}
                  image={item.image}
                  name={item.name}
                  description={item.description}
                  originalPrice={item.originalPrice}
                  groupBuyPrice={item.groupBuyPrice}
                  participants={item.participants}
                  targetParticipants={item.targetParticipants}
                  discount={item.discount}
                  endDate={item.endDate}
                  isAdult={item.isAdult}
                  shouldBlur={item.isAdult && (!user || !isAdultVerified())}
                  isLoggedIn={!!user}
                  onClick={() => handleItemClick(item)}
                />
              ))
            ) : (
              <div className="col-span-2 flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Users className="w-10 h-10 text-muted-foreground" />
                </div>
                <p className="text-lg font-medium text-foreground mb-2">
                  진행중인 공동구매가 없습니다
                </p>
                <p className="text-sm text-muted-foreground mb-6">
                  곧 새로운 공구가 시작됩니다!
                </p>
                <Button onClick={() => navigate("/")} className="flex items-center gap-2">
                  <Home className="w-4 h-4" />
                  홈으로 돌아가기
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* 마감된 공구는 사용자 화면에서 숨김 - 어드민에서만 관리 */}
      </div>

      <AdultVerificationModal
        isOpen={showAdultModal}
        onClose={() => setShowAdultModal(false)}
        onVerified={handleAdultVerified}
      />
      
      <AdultLoginPromptModal
        isOpen={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
        onLogin={handleLoginRedirect}
      />
    </>
  );
};

export default GroupBuyPage;