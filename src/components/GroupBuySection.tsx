import { Link, useNavigate } from "react-router-dom";
import { useDragScroll } from "@/hooks/use-drag-scroll";
import { useGroupBuyProducts } from "@/hooks/useProducts";
import { Users, Flame, Clock, Lock } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import AdultVerificationModal from "./AdultVerificationModal";
import AdultLoginPromptModal from "./AdultLoginPromptModal";

// 성인 인증 확인 함수
const isAdultVerified = (): boolean => {
  return sessionStorage.getItem("adult_age_verified") === "true" ||
         sessionStorage.getItem("adult_verified") === "true" || 
         sessionStorage.getItem("adult_category_verified") === "true" ||
         sessionStorage.getItem("adult_identity_verified") === "true";
};

// 할인율 계산 (DB 기반)
const calculateDiscount = (originalPrice: number, salePrice: number): number => {
  if (!originalPrice || originalPrice <= salePrice) return 0;
  return Math.round((1 - salePrice / originalPrice) * 100);
};

// 카운트다운 타이머 컴포넌트
const CountdownTimer = ({ endDate }: { endDate: Date }) => {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const difference = endDate.getTime() - now.getTime();

      if (difference <= 0) {
        setTimeLeft("마감");
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        setTimeLeft(`${days}일 ${hours}시간`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}시간 ${minutes}분`);
      } else {
        setTimeLeft(`${minutes}분`);
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 60000);

    return () => clearInterval(timer);
  }, [endDate]);

  return (
    <span className="text-[11px] text-muted-foreground font-normal">
      {timeLeft}
    </span>
  );
};

interface GroupBuyCardProps {
  id: string;
  image: string;
  name: string;
  originalPrice: number;
  groupBuyPrice: number;
  participants: number;
  targetParticipants: number;
  endDate?: string | null;
  isAdult?: boolean;
  onAdultClick?: () => void;
  onLoginClick?: () => void;
  shouldBlur?: boolean;
  isLoggedIn?: boolean;
}

const GroupBuyCard = ({
  id,
  image,
  name,
  originalPrice,
  groupBuyPrice,
  participants,
  targetParticipants,
  endDate,
  isAdult = false,
  onAdultClick,
  onLoginClick,
  shouldBlur = false,
  isLoggedIn = false,
}: GroupBuyCardProps) => {
  const discount = calculateDiscount(originalPrice, groupBuyPrice);
  // 🔒 퍼센트 계산: 100% 상한 제한
  const progress = Math.min((participants / targetParticipants) * 100, 100);
  const hasEndDate = endDate && new Date(endDate) > new Date();

  const handleClick = (e: React.MouseEvent) => {
    if (shouldBlur) {
      e.preventDefault();
      // 비로그인 → 로그인 유도, 로그인됨 → 성인 인증
      if (!isLoggedIn && onLoginClick) {
        onLoginClick();
      } else if (onAdultClick) {
        onAdultClick();
      }
    }
  };

  return (
    <Link to={`/group-buy/${id}`} className="block group" onClick={handleClick}>
      <div className="bg-transparent">
        {/* 이미지 - 상단 둥글게 */}
        <div className="relative aspect-square bg-muted rounded-2xl overflow-hidden">
          <img
            src={image}
            alt={name}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${shouldBlur ? 'blur-lg' : ''}`}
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
              <span className="inline-flex items-center justify-center w-7 h-7 bg-red-600 text-white text-xs font-bold rounded-full shadow-lg ring-2 ring-white/50">
                19
              </span>
            </div>
          )}
          
          {/* 할인 배지 */}
          {discount > 0 && !isAdult && (
            <div className="absolute top-2 left-2 bg-red-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded">
              {discount}%
            </div>
          )}
        </div>

        {/* 정보 영역 */}
        <div className="pt-2.5 px-0.5">
          {/* 제목 */}
          <h4 className="text-sm font-medium text-foreground line-clamp-2 mb-1 leading-tight">{name}</h4>
          
          {/* 가격 */}
          <div className="flex items-baseline gap-1.5 mb-2">
            {discount > 0 && (
              <span className="text-sm font-bold text-red-500">{discount}%</span>
            )}
            <span className="text-sm font-bold text-foreground">
              {groupBuyPrice.toLocaleString()}원
            </span>
          </div>

          {/* 참여율 바 */}
          <div className="mb-1.5">
            <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>

          {/* 참여 현황 & 타이머 */}
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">
              <span className="text-foreground font-medium">{Math.round(progress)}%</span> 달성
            </span>
            {hasEndDate && (
              <CountdownTimer endDate={new Date(endDate)} />
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

const GroupBuySection = () => {
  const { containerRef, handleMouseDown } = useDragScroll();
  const { data: products } = useGroupBuyProducts();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showAdultModal, setShowAdultModal] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);

  // 공동구매 상품 데이터 변환 - 마감된 상품 제외
  const displayProducts = useMemo(() => {
    if (!products || products.length === 0) {
      return [];
    }

    // 진행 중인 공구만 필터링 (마감되지 않은 상품)
    const activeProducts = products.filter((product) => {
      const endDate = (product as any).group_buy_end_date;
      // 종료일이 없거나 아직 종료되지 않은 상품만 표시
      if (!endDate) return true;
      return new Date(endDate) > new Date();
    });

    return activeProducts.slice(0, 4).map((product) => {
      const groupBuyPrice = (product as any).group_buy_price || product.sale_price || 0;
      const targetParticipants = (product as any).group_buy_target || 50;
      const participants = (product as any).group_buy_current_participants || 0;
      const originalPrice = product.original_price || Math.round(groupBuyPrice * 1.25);

      return {
        id: product.id,
        image: product.image_url || "/placeholder.svg",
        name: product.name,
        originalPrice,
        groupBuyPrice,
        participants,
        targetParticipants,
        endDate: (product as any).group_buy_end_date,
        isAdult: product.is_adult || false,
      };
    });
  }, [products]);

  const handleAdultClick = (productId: string) => {
    setPendingProductId(productId);
    setShowAdultModal(true);
  };

  const handleLoginClick = (productId: string) => {
    setPendingProductId(productId);
    setShowLoginPrompt(true);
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

  if (displayProducts.length === 0) {
    return null;
  }

  return (
    <>
      <section className="py-5">
        <div className="flex items-center gap-2 mb-6 px-[20px]">
          <Users className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-bold text-foreground">공동구매</h3>
          <Flame className="w-4 h-4 text-orange-500" />
          <Link 
            to="/group-buy" 
            className="text-xs text-muted-foreground ml-auto hover:text-foreground transition-colors"
          >
            더보기 →
          </Link>
        </div>

        {/* Horizontal Scroll Container */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          className="flex gap-3 overflow-x-auto pb-2 pl-[20px] pr-0 scrollbar-hide mx-0 select-none"
        >
          {displayProducts.map((product) => (
            <div key={product.id} className="flex-shrink-0 w-[160px]">
              <GroupBuyCard
                id={product.id}
                image={product.image}
                name={product.name}
                originalPrice={product.originalPrice}
                groupBuyPrice={product.groupBuyPrice}
                participants={product.participants}
                targetParticipants={product.targetParticipants}
                endDate={product.endDate}
                isAdult={product.isAdult}
                shouldBlur={product.isAdult && (!user || !isAdultVerified())}
                isLoggedIn={!!user}
                onAdultClick={() => handleAdultClick(product.id)}
                onLoginClick={() => handleLoginClick(product.id)}
              />
            </div>
          ))}
        </div>
      </section>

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

export default GroupBuySection;