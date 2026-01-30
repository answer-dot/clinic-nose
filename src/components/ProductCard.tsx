import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Lock, LogIn } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import AdultVerificationModal from "./AdultVerificationModal";
import AdultLoginPromptModal from "./AdultLoginPromptModal";
import { useAuth } from "@/contexts/AuthContext";

interface ProductCardProps {
  id: string | number;
  image: string;
  name: string;
  description?: string;
  originalPrice?: number;
  salePrice: number;
  discount?: number;
  badge?: string | string[];
  brand?: string;
  isAdult?: boolean;
  // 관리자 모드 - 블러 없이 표시
  isAdminMode?: boolean;
  // 공구 전용 props
  isGroupBuy?: boolean;
  groupBuyPrice?: number;
  participants?: number;
  targetParticipants?: number;
  endDate?: Date;
}

// 공구용 카운트다운 타이머
const CountdownTimer = ({ endDate }: { endDate: Date }) => {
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

  const pad = (num: number) => num.toString().padStart(2, "0");

  return (
    <div className="flex items-center gap-1 text-[10px] text-white font-medium bg-destructive/90 backdrop-blur-sm px-2 py-1 rounded-full">
      <span>
        {timeLeft.days > 0 && `${timeLeft.days}일 `}
        {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
      </span>
    </div>
  );
};

/**
 * 연령 확인 완료 여부 체크 (상품 조회/장바구니용)
 * 
 * 중요: 이것은 결제 성공과 무관합니다.
 * - 결제 성공 ≠ 성인인증 자동 완료
 * - 생년월일 기반 연령 확인 또는 본인인증을 거쳐야 함
 */
const isAdultVerified = (): boolean => {
  return sessionStorage.getItem("adult_age_verified") === "true" ||
         sessionStorage.getItem("adult_verified") === "true" || 
         sessionStorage.getItem("adult_category_verified") === "true" ||
         sessionStorage.getItem("adult_identity_verified") === "true";
};

const ProductCard = ({
  id,
  image,
  name,
  description,
  originalPrice,
  salePrice,
  discount,
  badge,
  brand,
  isAdult = false,
  isAdminMode = false,
  isGroupBuy = false,
  groupBuyPrice,
  participants,
  targetParticipants,
  endDate,
}: ProductCardProps) => {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showAdultModal, setShowAdultModal] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  
  // 성인 상품 블러 조건: 관리자 모드가 아니고, (로그인 안됨 OR 성인 인증 안됨)
  const shouldBlurImage = isAdult && !isAdminMode && (!user || !isAdultVerified());

  const displayPrice = isGroupBuy && groupBuyPrice ? groupBuyPrice : (salePrice ?? 0);
  const displayOriginalPrice = isGroupBuy ? (salePrice ?? 0) : (originalPrice ?? 0);
  const calculatedDiscount = displayOriginalPrice && displayOriginalPrice > displayPrice
    ? Math.round((1 - displayPrice / displayOriginalPrice) * 100)
    : discount || 0;
  // 🔒 퍼센트 계산: 100% 상한 제한
  const progress = participants && targetParticipants
    ? Math.min((participants / targetParticipants) * 100, 100)
    : 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Check adult verification for adult products
    if (isAdult && !isAdultVerified()) {
      setShowAdultModal(true);
      return;
    }
    
    addToCart({
      id,
      name,
      price: displayPrice,
      image,
      isAdult,
    });
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // 관리자 모드에서는 바로 이동
    if (isAdminMode) return;
    
    // 성인 상품 + 비로그인 → 로그인 유도 팝업
    if (isAdult && !user) {
      e.preventDefault();
      setShowLoginPrompt(true);
      return;
    }
    
    // 성인 상품 + 로그인됨 + 미인증 → 성인 인증 모달
    if (isAdult && !isAdultVerified()) {
      e.preventDefault();
      setShowAdultModal(true);
      return;
    }
  };

  const handleAdultVerified = () => {
    setShowAdultModal(false);
    // Navigate to product after verification
    navigate(`/product/${id}`);
  };
  
  const handleLoginRedirect = () => {
    setShowLoginPrompt(false);
    navigate("/auth");
  };

  return (
    <>
      <Link
        to={`/product/${id}`}
        className="group block"
        onClick={handleCardClick}
      >
        {/* 독립된 이미지 영역 - Containerless Design */}
        <div className="relative">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted">
            <img
              src={image || "/placeholder.svg"}
              alt={name}
              className={cn(
                "absolute inset-0 w-full h-full object-cover transition-all duration-300 group-hover:scale-105",
                shouldBlurImage && "blur-lg"
              )}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = "/placeholder.svg";
              }}
            />
            
            {/* 성인 상품 블러 오버레이 (비로그인 또는 미인증) */}
            {shouldBlurImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 text-white text-center p-2 z-10">
                <Lock className="w-6 h-6 mb-1.5 opacity-80" />
                <span className="text-xs font-medium leading-tight opacity-90">
                  19+ 상품
                </span>
              </div>
            )}
            
            {/* 호버 시 그림자 오버레이 */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-[inset_0_0_30px_rgba(0,0,0,0.1)]" />
          </div>
          
          {/* 이미지 호버 시 외부 그림자 */}
          <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10 blur-xl bg-black/20 scale-95" />

          {/* 성인 상품 [19] 뱃지 - 항상 표시 (블러와 관계없이) */}
          {isAdult && (
            <div className="absolute top-2.5 left-2.5 z-[15]">
              <span className="inline-flex items-center justify-center w-7 h-7 bg-red-600 text-white text-xs font-bold rounded-full shadow-lg ring-2 ring-white/50">
                19
              </span>
            </div>
          )}

          {/* 공구 카운트다운 - 우측 상단 */}
          {isGroupBuy && endDate && (
            <div className="absolute top-2.5 right-2.5 z-[5]">
              <CountdownTimer endDate={endDate} />
            </div>
          )}

          {/* 장바구니 버튼 - 우측 하단 (이미지 내부) */}
          {!shouldBlurImage && (
            <button
              onClick={handleAddToCart}
              className="absolute bottom-3 right-3 w-10 h-10 bg-white/95 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg hover:bg-primary hover:text-primary-foreground transition-all duration-200 hover:scale-110 z-10"
            >
              <ShoppingCart className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 공구 전용: 진행률 바 - 텀블벅 스타일 레드 */}
        {isGroupBuy && participants !== undefined && targetParticipants && (
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-muted-foreground font-medium">달성</span>
              <span className="font-bold" style={{ color: "#ff4b4b" }}>{Math.round(progress)}%</span>
            </div>
            <div className="relative h-1 bg-muted rounded-full overflow-hidden">
              <div
                className="absolute left-0 top-0 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(progress, 100)}%`, backgroundColor: "#ff4b4b" }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
              <span>{participants}명 참여</span>
            </div>
          </div>
        )}

        {/* 텍스트 정보 영역 - SEO: 이미지 블러와 관계없이 항상 텍스트는 노출 */}
        <div className={cn(
          "space-y-1.5",
          isGroupBuy ? "mt-2" : "mt-4"
        )}>
          {/* 상품명 - 볼드, 2줄 제한, 단어 단위 줄바꿈 */}
          {/* SEO: 브랜드명 + 모델명 기반으로 노출 (성인/19 단어 배제) */}
          <h4 className="text-sm font-bold text-foreground leading-relaxed line-clamp-2-ellipsis">
            {name}
          </h4>

          {/* 부연 설명 - 연한 회색 */}
          {(description || brand) && (
            <p className="text-xs text-muted-foreground/80 line-clamp-1 leading-relaxed" style={{ wordBreak: 'keep-all' }}>
              {description || brand}
            </p>
          )}

          {/* SEO: 성인 상품 안내 문구 - 검색 로봇이 읽을 수 있도록 텍스트로 노출 */}
          {isAdult && shouldBlurImage && (
            <p className="text-[11px] text-muted-foreground leading-snug mt-1" style={{ wordBreak: 'keep-all' }}>
              성인 인증 후 상세 정보를 확인할 수 있습니다.
            </p>
          )}

          {/* 가격 정보 - SEO: 항상 텍스트로 노출 */}
          <div className="pt-0.5">
            {/* 할인율 + 현재 가격 */}
            <div className="flex items-baseline gap-1.5">
              {calculatedDiscount > 0 && (
                <span className="text-primary font-bold text-sm">
                  {calculatedDiscount}%
                </span>
              )}
              <span className="text-foreground font-bold text-base tracking-tight">
                {displayPrice.toLocaleString()}
                <span className="text-sm font-medium">원</span>
              </span>
            </div>

            {/* 정가 - 취소선 */}
            {displayOriginalPrice && displayOriginalPrice > displayPrice && (
              <p className="text-[11px] text-muted-foreground/60 line-through">
                {displayOriginalPrice.toLocaleString()}원
              </p>
            )}
          </div>
        </div>
      </Link>

      {/* 성인 인증 모달 (로그인 된 사용자용) */}
      <AdultVerificationModal
        isOpen={showAdultModal}
        onClose={() => setShowAdultModal(false)}
        onVerified={handleAdultVerified}
      />
      
      {/* 로그인 유도 모달 (비로그인 사용자용) */}
      <AdultLoginPromptModal
        isOpen={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
        onLogin={handleLoginRedirect}
      />
    </>
  );
};

export default ProductCard;