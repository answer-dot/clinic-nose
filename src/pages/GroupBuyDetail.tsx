import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, ArrowLeft, Users, Home, Clock, MessageCircle, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { useCart } from "@/contexts/CartContext";
import { useNavVisibility } from "@/contexts/NavVisibilityContext";
import { useSecureProduct } from "@/hooks/useSecureProduct";
import { useCategory } from "@/hooks/useCategories";
import { useAuth } from "@/contexts/AuthContext";
import ProductDetailTabs from "@/components/ProductDetailTabs";
import ShoppingGuide from "@/components/ShoppingGuide";
import PurchaseDrawer from "@/components/PurchaseDrawer";
import AdultVerificationModal from "@/components/AdultVerificationModal";
import AdultLoginPromptModal from "@/components/AdultLoginPromptModal";
import AdultBadge from "@/components/AdultBadge";
import { toast } from "@/hooks/use-toast";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// 마감 여부 확인
const isExpired = (endDate: string | null | undefined) => {
  if (!endDate) return false;
  return new Date(endDate) < new Date();
};

// Sample Q&A for group buy
const sampleInquiries = [
  {
    id: 1,
    question: "배송은 얼마나 걸리나요?",
    answer: "공동구매 마감 후 일괄 발송되며, 영업일 기준 5~10일 정도 소요됩니다.",
    author: "김** 고객님",
    date: "2024.01.14",
    isAnswered: true,
  },
  {
    id: 2,
    question: "공구 취소는 언제까지 가능한가요?",
    answer: "공동구매 마감 전까지 취소가 가능합니다. 마감 후에는 취소가 불가능합니다.",
    author: "이** 고객님",
    date: "2024.01.11",
    isAnswered: true,
  },
];

// 실시간 카운트다운 타이머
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

  if (timeLeft.days === 0 && timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0) {
    return <span className="text-destructive font-medium">마감</span>;
  }

  const formatTimeString = () => {
    if (timeLeft.days > 0) {
      return `${timeLeft.days}일 ${timeLeft.hours}시간`;
    }
    if (timeLeft.hours > 0) {
      return `${timeLeft.hours}시간 ${timeLeft.minutes}분`;
    }
    return `${timeLeft.minutes}분 ${timeLeft.seconds}초`;
  };

  return (
    <span className="font-semibold text-foreground">{formatTimeString()}</span>
  );
};

// Inquiry Section Component
const InquirySection = ({ inquiries }: { inquiries: any[] }) => {
  return (
    <div className="pt-8 border-t border-border mt-8">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-primary rounded-full" />
        <h3 className="text-lg font-bold text-foreground">구매문의</h3>
        <span className="text-sm text-muted-foreground">({inquiries.length})</span>
      </div>

      <div className="bg-white dark:bg-background rounded-xl border border-border overflow-hidden">
        <Accordion type="single" collapsible className="w-full">
          {inquiries.map((inquiry, index) => (
            <AccordionItem 
              key={inquiry.id} 
              value={`item-${inquiry.id}`}
              className={index !== inquiries.length - 1 ? 'border-b border-border/50' : 'border-b-0'}
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/30">
                <div className="flex items-center gap-3 text-left flex-1">
                  <span className="w-6 h-6 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Q</span>
                  </span>
                  <span className="text-sm text-foreground flex-1 pr-2">{inquiry.question}</span>
                  {inquiry.isAnswered && (
                    <span className="px-2 py-0.5 text-xs font-medium bg-slate-700 text-white rounded flex-shrink-0">
                      답변완료
                    </span>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="flex items-start gap-3 pt-2 pl-9">
                  <span className="w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-blue-600">A</span>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">관리자</span>
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{inquiry.answer}</p>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <div className="mt-4 p-3 bg-muted/50 rounded-lg text-center">
        <p className="text-xs text-muted-foreground">
          추가 문의사항은 카카오톡 채널로 연락해주세요
        </p>
      </div>
    </div>
  );
};

interface OutletContextType {
  registerPurchaseAction: (action: { onAddToCart: () => void; onPurchase: () => void; isGroupBuy?: boolean } | null) => void;
}

const GroupBuyDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { scrollContainer } = useNavVisibility();
  const { user } = useAuth();
  const { registerPurchaseAction } = useOutletContext<OutletContextType>() || {};
  
  // 🔒 서버 수준 보안: Edge Function으로 성인 상품 데이터 차단
  const { data: secureData, isLoading } = useSecureProduct(id || "");
  const product = secureData?.product || null;
  const isBlocked = secureData?.blocked || false;
  const blockReason = secureData?.reason;
  
  // 상품의 카테고리 확인
  const { data: category, isLoading: categoryLoading } = useCategory(product?.category_id || undefined);
  
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("detail");
  const [showAdultModal, setShowAdultModal] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [adultVerified, setAdultVerified] = useState(false);
  const [pendingAction, setPendingAction] = useState<"cart" | "purchase" | null>(null);
  
  const detailRef = useRef<HTMLDivElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);
  const inquiryRef = useRef<HTMLDivElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);

  // 🔒 서버 수준 차단: 성인 상품 접근 시 강제 리다이렉트
  useEffect(() => {
    if (!isLoading && isBlocked && blockReason === "adult_verification_required") {
      toast({
        variant: "destructive",
        title: "성인 인증이 필요한 상품입니다",
        description: "만 19세 이상만 열람할 수 있습니다. 로그인 후 성인 인증을 진행해주세요.",
      });
      navigate("/", { replace: true });
    }
  }, [isLoading, isBlocked, blockReason, navigate]);

  // 성인 인증 상태 확인
  useEffect(() => {
    const verified = sessionStorage.getItem("adult_age_verified") === "true" ||
                     sessionStorage.getItem("adult_verified") === "true" ||
                     sessionStorage.getItem("adult_category_verified") === "true" ||
                     sessionStorage.getItem("adult_identity_verified") === "true";
    if (verified) {
      setAdultVerified(true);
    }
  }, []);

  // 공동구매 상품인지 확인
  const isGroupBuyProduct = product && (product as any).is_group_buy === true;
  
  const groupBuyPrice = (product as any)?.group_buy_price || product?.sale_price || 0;
  const originalPrice = product?.original_price || Math.round(groupBuyPrice * 1.25);
  const targetParticipants = (product as any)?.group_buy_target || 50;
  const participants = (product as any)?.group_buy_current_participants || 0;
  // 🔒 퍼센트 계산: 100% 상한 제한
  const progress = Math.min((participants / targetParticipants) * 100, 100);
  const discount = originalPrice > groupBuyPrice ? Math.round((1 - groupBuyPrice / originalPrice) * 100) : 0;
  // 🔒 목표 달성 여부 (추가 결제 차단용)
  const isSoldOut = participants >= targetParticipants;
  
  const startDate = (product as any)?.group_buy_start_date;
  const endDate = (product as any)?.group_buy_end_date;
  const hasEndDate = endDate && !isExpired(endDate);

  const detailImages: string[] = Array.isArray(product?.description_images) 
    ? (product.description_images as string[])
    : [];

  // Register purchase actions with BottomNav
  useEffect(() => {
    if (registerPurchaseAction && product && isGroupBuyProduct) {
      registerPurchaseAction({
        onAddToCart: handleAddToCart,
        onPurchase: handleOpenPurchaseDrawer,
        isGroupBuy: true,
      });
    }
    return () => {
      if (registerPurchaseAction) {
        registerPurchaseAction(null);
      }
    };
  }, [registerPurchaseAction, product, isGroupBuyProduct]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    
    const refMap: Record<string, React.RefObject<HTMLDivElement>> = {
      detail: detailRef,
      review: reviewRef,
      inquiry: inquiryRef,
      guide: guideRef,
    };
    
    const targetRef = refMap[tab];
    if (targetRef?.current && scrollContainer) {
      const headerOffset = 100;
      const containerRect = scrollContainer.getBoundingClientRect();
      const elementRect = targetRef.current.getBoundingClientRect();
      const offsetPosition = scrollContainer.scrollTop + (elementRect.top - containerRect.top) - headerOffset;
      
      scrollContainer.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  // 성인 인증 체크 함수
  const checkAdultVerification = (action: "cart" | "purchase"): boolean => {
    if (!product?.is_adult) return true;
    if (adultVerified) return true;
    
    // 비로그인 시 로그인 유도
    if (!user) {
      setPendingAction(action);
      setShowLoginPrompt(true);
      return false;
    }
    
    // 로그인 했지만 인증 안된 경우
    setPendingAction(action);
    setShowAdultModal(true);
    return false;
  };

  const handleAdultVerified = () => {
    setAdultVerified(true);
    setShowAdultModal(false);
    
    if (pendingAction === "cart") {
      doAddToCart();
    } else if (pendingAction === "purchase") {
      setIsDrawerOpen(true);
    }
    setPendingAction(null);
  };

  const doAddToCart = () => {
    if (!product) return;
    addToCart({
      id: product.id,
      name: product.name,
      price: groupBuyPrice,
      image: product.image_url || "",
      isAdult: product.is_adult || false,
    });
  };

  const handleAddToCart = () => {
    // 🔒 목표 달성 시 장바구니 추가 차단
    if (isSoldOut) {
      toast({
        variant: "destructive",
        title: "공동구매 마감",
        description: "목표 인원이 모두 달성되어 추가 참여가 불가능합니다.",
      });
      return;
    }
    if (!checkAdultVerification("cart")) return;
    doAddToCart();
  };

  const handleOpenPurchaseDrawer = () => {
    // 🔒 목표 달성 시 구매 차단
    if (isSoldOut) {
      toast({
        variant: "destructive",
        title: "공동구매 마감",
        description: "목표 인원이 모두 달성되어 추가 참여가 불가능합니다.",
      });
      return;
    }
    if (!checkAdultVerification("purchase")) return;
    setIsDrawerOpen(true);
  };

  const handlePurchase = (quantity: number, options: { size?: string; color?: string }) => {
    if (!product) return;
    setIsDrawerOpen(false);
    navigate("/checkout", {
      state: {
        product: {
          id: product.id,
          name: product.name,
          brand: product.brand || "공동구매",
          image_url: product.image_url,
          sale_price: groupBuyPrice,
          is_adult: product.is_adult || false,
          isGroupBuy: true,
          groupBuyEventId: product.id,
        },
        quantity,
        options,
      },
    });
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("ko-KR").format(amount);
  };

  const totalAmount = participants * groupBuyPrice;

  // 로딩 중
  if (isLoading) {
    return (
      <div className="min-h-full bg-background">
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
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
        <Skeleton className="aspect-square w-full" />
        <div className="p-5 space-y-4">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  // 카테고리가 비활성화되었거나 삭제된 경우 접근 차단
  if (product && product.category_id && !categoryLoading) {
    if (!category || category.is_active === false) {
      return (
        <div className="min-h-full bg-background">
          <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
            <div className="flex items-center justify-center relative h-14">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/")}
                className="absolute left-2"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="font-bold text-lg">공동구매</h1>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <Users className="w-10 h-10 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium text-foreground mb-2">
              판매 중단된 카테고리의 상품입니다
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              해당 상품은 현재 구매하실 수 없습니다.
            </p>
            <Button onClick={() => navigate("/")} className="flex items-center gap-2">
              <Home className="w-4 h-4" />
              홈으로 돌아가기
            </Button>
          </div>
        </div>
      );
    }
  }

  // 상품을 찾을 수 없거나 공동구매 상품이 아님
  if (!product || !isGroupBuyProduct) {
    return (
      <div className="min-h-full bg-background">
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
        <div className="flex flex-col items-center justify-center py-16 text-center px-4">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Users className="w-10 h-10 text-muted-foreground" />
          </div>
          <p className="text-lg font-medium text-foreground mb-2">
            공동구매를 찾을 수 없습니다
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            종료되었거나 존재하지 않는 공동구매입니다.
          </p>
          <Button onClick={() => navigate("/group-buy")} className="flex items-center gap-2">
            <Home className="w-4 h-4" />
            공동구매 목록으로
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full">
      {/* 헤더 */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-center relative h-14">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/group-buy")}
            className="absolute left-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-bold text-lg">공동구매</h1>
        </div>
      </div>

      <main>
        {/* 대표 이미지 - Full Width (여백 없이 화면 꽉 채움) */}
        <div className="aspect-square bg-muted relative w-full">
          <img 
            src={product.image_url || "/placeholder.svg"} 
            alt={product.name} 
            className="w-full h-full object-cover" 
          />
        </div>

        <div className="px-3 py-4 space-y-4">
          {/* 공구 전용 요소: 달성률 + 타이머 */}
          <div className="bg-background py-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-base font-medium text-foreground">달성</span>
              <span 
                className="text-3xl font-bold"
                style={{ color: "#ff4b4b" }}
              >
                {Math.round(progress)}%
              </span>
            </div>

            <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{ 
                  width: `${Math.min(progress, 100)}%`,
                  backgroundColor: "#ff4b4b"
                }}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground mb-1">모인 금액</span>
                <span className="text-base font-semibold text-foreground">
                  {formatAmount(totalAmount)}원
                </span>
              </div>

              <div className="h-10 w-px bg-border mx-2" />

              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground mb-1">참여 인원</span>
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-base font-semibold text-foreground">
                    {participants}명
                  </span>
                </div>
              </div>

              <div className="h-10 w-px bg-border mx-2" />

              <div className="flex flex-col items-end">
                <span className="text-xs text-muted-foreground mb-1">남은 시간</span>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  {hasEndDate ? (
                    <CountdownTimer endDate={new Date(endDate)} />
                  ) : (
                    <span className="font-semibold text-foreground">상시</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {product.brand && (
            <p className="text-xs text-muted-foreground font-medium tracking-wide uppercase">
              {product.brand}
            </p>
          )}
          
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-foreground">{product.name}</h1>
            {product.is_adult && <AdultBadge />}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-3">
              {discount > 0 && (
                <span className="text-xl font-bold text-red-500">{discount}%</span>
              )}
              <span className="text-2xl font-bold text-foreground">
                {groupBuyPrice.toLocaleString()}원
              </span>
            </div>
            {originalPrice > groupBuyPrice && (
              <p className="text-sm text-muted-foreground line-through">
                {originalPrice.toLocaleString()}원
              </p>
            )}
          </div>

          {startDate && endDate && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>
                {format(new Date(startDate), "M월 d일", { locale: ko })} ~ {format(new Date(endDate), "M월 d일", { locale: ko })}
              </span>
            </div>
          )}

          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-foreground mb-2">상품 설명</h3>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {product.description || "상품 설명이 없습니다."}
            </p>
          </div>
        </div>

        {/* 탭 메뉴 */}
        <ProductDetailTabs
          activeTab={activeTab} 
          onTabChange={handleTabChange} 
          reviewCount={0} 
          inquiryCount={sampleInquiries.length} 
        />

        <div className="px-3">
          {/* 상세 이미지 - Full Width, 중앙 정렬, 반응형 */}
          <div ref={detailRef} className="pt-6">
            {detailImages && detailImages.length > 0 && (
              <div className="space-y-0 flex flex-col items-center">
                {detailImages.map((url: string, index: number) => (
                  <img
                    key={index}
                    src={url}
                    alt={`상세 이미지 ${index + 1}`}
                    className="w-full max-w-full h-auto block mx-auto"
                    style={{ maxWidth: '100%' }}
                  />
                ))}
              </div>
            )}
            
            {/* 상세 텍스트 */}
            {product.description_text && (
              <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {product.description_text}
                </p>
              </div>
            )}
          </div>

          {/* 리뷰 섹션 */}
          <div ref={reviewRef} className="pt-8">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-5 bg-primary rounded-full" />
              <h3 className="text-lg font-bold text-foreground">리뷰</h3>
              <span className="text-sm text-muted-foreground">(0)</span>
            </div>
            <div className="text-center py-8 text-muted-foreground text-sm">
              아직 작성된 리뷰가 없습니다.
            </div>
          </div>

          {/* 문의 섹션 */}
          <div ref={inquiryRef}>
            <InquirySection inquiries={sampleInquiries} />
          </div>

          {/* 쇼핑 가이드 */}
          <div ref={guideRef} className="pt-8">
            <ShoppingGuide />
          </div>
        </div>
      </main>

      {/* 구매 Drawer */}
      <PurchaseDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        product={{
          id: product.id,
          name: product.name,
          sale_price: groupBuyPrice,
          original_price: originalPrice,
          image_url: product.image_url || "",
        }}
        onPurchase={handlePurchase}
      />

      {/* 성인 인증 모달 */}
      <AdultVerificationModal
        isOpen={showAdultModal}
        onClose={() => {
          setShowAdultModal(false);
          setPendingAction(null);
        }}
        onVerified={handleAdultVerified}
      />

      {/* 로그인 유도 모달 */}
      <AdultLoginPromptModal
        isOpen={showLoginPrompt}
        onClose={() => {
          setShowLoginPrompt(false);
          setPendingAction(null);
        }}
        onLogin={() => {
          setShowLoginPrompt(false);
          navigate("/auth");
        }}
      />
    </div>
  );
};

export default GroupBuyDetail;