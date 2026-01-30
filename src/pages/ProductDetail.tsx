import React, { useState, useRef, useEffect } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { ShoppingCart, Package, Star, MessageCircle, CheckCircle2, Truck, Camera, ChevronDown, X, Gift, ShieldCheck, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useNavVisibility } from "@/contexts/NavVisibilityContext";
import { useSecureProduct } from "@/hooks/useSecureProduct";
import { useCategory } from "@/hooks/useCategories";
import { useRecentProducts } from "@/hooks/useRecentProducts";
import { useProductReviews, type Review as DBReview } from "@/hooks/useReviews";
import PurchaseDrawer from "@/components/PurchaseDrawer";
import ProductDetailTabs from "@/components/ProductDetailTabs";
import ShoppingGuide from "@/components/ShoppingGuide";
import AdultBadge from "@/components/AdultBadge";
import AdultVerificationModal from "@/components/AdultVerificationModal";
import AlcoholWarning from "@/components/AlcoholWarning";
import { Skeleton } from "@/components/ui/skeleton";
import ReviewForm from "@/components/ReviewForm";
import { usePointSettings } from "@/hooks/useReviews";
import GroupBuyBanner from "@/components/GroupBuyBanner";
import { toast } from "@/hooks/use-toast";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

// Sample Q&A for products
const sampleInquiries = [
  {
    id: 1,
    question: "배송은 얼마나 걸리나요?",
    answer: "주문 후 영업일 기준 3~7일 정도 소요됩니다. 해외직구 상품의 경우 통관 절차에 따라 다소 지연될 수 있습니다.",
    author: "김** 고객님",
    date: "2024.01.14",
    isAnswered: true,
  },
  {
    id: 2,
    question: "선물용 포장이 가능한가요?",
    answer: "네, 선물용 포장 서비스를 제공하고 있습니다. 주문 시 요청사항에 남겨주세요.",
    author: "이** 고객님",
    date: "2024.01.11",
    isAnswered: true,
  },
];

// Star rating component with golden color
const StarRating = ({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={`${size === "md" ? "w-5 h-5" : "w-4 h-4"} ${
          star <= rating
            ? "fill-amber-400 text-amber-400"
            : "fill-gray-200 text-gray-200"
        }`}
      />
    ))}
  </div>
);

interface Inquiry {
  id: number;
  question: string;
  answer: string;
  author: string;
  date: string;
  isAnswered: boolean;
}

// Photo Review Slider Component for DB reviews
const PhotoReviewSlider = ({ 
  reviews, 
  onImageClick 
}: { 
  reviews: DBReview[]; 
  onImageClick: (image: string) => void;
}) => {
  const photoReviews = reviews.filter(r => r.images && r.images.length > 0);
  
  if (photoReviews.length === 0) return null;
  
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Camera className="w-4 h-4 text-amber-500" />
        <span className="text-sm font-semibold text-foreground">포토 후기 모아보기</span>
        <span className="text-xs text-muted-foreground">({photoReviews.length})</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
        {photoReviews.map((review) => (
          <button
            key={review.id}
            onClick={() => review.images?.[0] && onImageClick(review.images[0])}
            className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 border-transparent hover:border-amber-400 transition-colors snap-start"
          >
            <img
              src={review.images![0]}
              alt="후기 이미지"
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
};

// Review Section Component - forwardRef 사용, DB 리뷰 사용
const ReviewSection = React.forwardRef<HTMLDivElement, { 
  reviews: DBReview[]; 
  productId: string;
}>(({ reviews, productId }, ref) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const { data: pointSettings } = usePointSettings();
  
  // Sort: photo reviews first
  const sortedReviews = [...reviews].sort((a, b) => {
    if (a.images?.length && !b.images?.length) return -1;
    if (!a.images?.length && b.images?.length) return 1;
    return 0;
  });

  // Calculate average rating
  const avgRating = reviews.length > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : "0.0";

  const maxPoints = pointSettings?.photoPoints || 1500;

  // 작성자 이름 마스킹 처리 (예: "홍길동" -> "홍*동", "김민수" -> "김*수")
  const formatAuthor = (authorName: string | null | undefined, userId: string) => {
    if (!authorName || authorName.trim() === "") {
      // 이름이 없으면 user_id 기반으로 표시
      return `${userId.slice(0, 4)}**** 고객님`;
    }
    
    const name = authorName.trim();
    
    if (name.length === 1) {
      return `${name}* 고객님`;
    } else if (name.length === 2) {
      return `${name[0]}* 고객님`;
    } else {
      // 3글자 이상: 첫 글자와 마지막 글자만 보이고 중간은 *
      const first = name[0];
      const last = name[name.length - 1];
      const middle = "*".repeat(name.length - 2);
      return `${first}${middle}${last} 고객님`;
    }
  };

  return (
    <div ref={ref} className="pt-8 border-t border-border mt-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-primary rounded-full" />
          <h3 className="text-lg font-bold text-foreground">구매후기</h3>
          <span className="text-sm text-muted-foreground">({reviews.length})</span>
          <div className="flex items-center gap-1 text-xs text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full">
            <ShieldCheck className="w-3 h-3" />
            <span>실구매자</span>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowReviewForm(!showReviewForm)}
          className="text-xs"
        >
          {showReviewForm ? "닫기" : "후기 작성"}
        </Button>
      </div>

      {/* Points Promotion Banner */}
      <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-primary/10 to-amber-100/50 dark:from-primary/20 dark:to-amber-900/20 rounded-lg mb-4 border border-primary/20">
        <Gift className="w-5 h-5 text-primary flex-shrink-0" />
        <p className="text-sm font-medium text-foreground">
          포토 후기 작성 시 최대 <span className="text-primary font-bold">{maxPoints.toLocaleString()}원</span> 적립!
        </p>
      </div>

      {/* Review Form */}
      {showReviewForm && (
        <div className="mb-6">
          <ReviewForm 
            productId={productId} 
            onSuccess={() => setShowReviewForm(false)} 
          />
        </div>
      )}
      
      {/* Photo Review Slider */}
      <PhotoReviewSlider reviews={reviews} onImageClick={setSelectedImage} />
      
      {/* Average Rating Summary */}
      {reviews.length > 0 && (
        <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 rounded-xl mb-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-amber-600">{avgRating}</div>
            <StarRating rating={Math.round(parseFloat(avgRating))} size="md" />
          </div>
          <div className="flex-1 text-sm text-muted-foreground">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-green-600" />
              <span className="text-green-700 dark:text-green-400 font-medium">실구매자 인증 후기</span>
            </div>
            <p>구매하신 고객님들의 진심 어린 후기입니다</p>
          </div>
        </div>
      )}

      {/* No Reviews Message */}
      {reviews.length === 0 && !showReviewForm && (
        <div className="text-center py-8 bg-muted/30 rounded-xl">
          <MessageCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground mb-2">아직 작성된 후기가 없습니다</p>
          <p className="text-xs text-muted-foreground">첫 번째 후기를 남겨주세요!</p>
        </div>
      )}

      {/* Review List - Clean white/light gray with thin separators */}
      {reviews.length > 0 && (
        <div className="bg-white dark:bg-background rounded-xl border border-border overflow-hidden">
          {sortedReviews.map((review, index) => (
            <div 
              key={review.id} 
              className={`p-4 ${index !== sortedReviews.length - 1 ? 'border-b border-border/50' : ''}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <StarRating rating={review.rating} />
                  <span className="text-xs text-muted-foreground">
                    {new Date(review.created_at).toLocaleDateString()}
                  </span>
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {formatAuthor(review.author_name, review.user_id)}
                </span>
              </div>
              
              {/* Review Image */}
              {review.images && review.images.length > 0 && (
                <div className="flex gap-2 mb-3">
                  {review.images.map((img, imgIdx) => (
                    <button
                      key={imgIdx}
                      onClick={() => setSelectedImage(img)}
                      className="w-24 h-24 rounded-lg overflow-hidden hover:opacity-90 transition-opacity"
                    >
                      <img
                        src={img}
                        alt="후기 이미지"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
              
              <p className="text-sm text-foreground leading-relaxed mb-3">{review.content}</p>
              
              {/* Quick Tags */}
              {review.tags && review.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {review.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Image Preview Dialog */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-[calc(100%-40px)] sm:max-w-lg p-0 rounded-xl overflow-hidden">
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-3 right-3 z-10 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          {selectedImage && (
            <img
              src={selectedImage}
              alt="후기 이미지"
              className="w-full h-auto max-h-[80vh] object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
});

// Inquiry Section Component with Accordion - forwardRef 사용
const InquirySection = React.forwardRef<HTMLDivElement, { inquiries: Inquiry[] }>(({ inquiries }, ref) => {
  return (
    <div ref={ref} className="pt-8 border-t border-border mt-8">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-primary rounded-full" />
        <h3 className="text-lg font-bold text-foreground">구매문의</h3>
        <span className="text-sm text-muted-foreground">({inquiries.length})</span>
      </div>

      {/* Q&A Accordion List - Clean white background */}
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
});

interface OutletContextType {
  registerPurchaseAction: (action: { onAddToCart: () => void; onPurchase: () => void; isGroupBuy?: boolean } | null) => void;
}

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { scrollContainer } = useNavVisibility();
  const { addRecentProduct } = useRecentProducts();
  const { registerPurchaseAction } = useOutletContext<OutletContextType>();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("detail");
  const [showAdultModal, setShowAdultModal] = useState(false);
  const [adultVerified, setAdultVerified] = useState(false);
  const [pendingAction, setPendingAction] = useState<"cart" | "purchase" | null>(null);

  const detailRef = useRef<HTMLDivElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);
  const inquiryRef = useRef<HTMLDivElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);

  // 🔒 서버 수준 보안: Edge Function으로 성인 상품 데이터 차단
  const { data: secureData, isLoading, error } = useSecureProduct(id || "");
  const product = secureData?.product || null;
  const isBlocked = secureData?.blocked || false;
  const blockReason = secureData?.reason;
  const blockMessage = secureData?.message;

  const { data: dbReviews = [] } = useProductReviews(id || "");
  
  // 상품의 카테고리 확인
  const { data: category, isLoading: categoryLoading } = useCategory(product?.category_id || undefined);

  /**
   * 🔒 서버 수준 차단: 성인 상품 접근 시 강제 리다이렉트
   * 
   * 핵심 보안:
   * - URL 직접 입력으로 접근해도 서버에서 데이터를 보내지 않음
   * - 클라이언트는 blocked 상태만 받아서 즉시 리다이렉트
   */
  useEffect(() => {
    if (!isLoading && isBlocked && blockReason === "adult_verification_required") {
      // 토스트 메시지 표시
      toast({
        variant: "destructive",
        title: "성인 인증이 필요한 상품입니다",
        description: "만 19세 이상만 열람할 수 있습니다. 로그인 후 성인 인증을 진행해주세요.",
      });
      
      // 메인 페이지로 강제 리다이렉트
      navigate("/", { replace: true });
    }
  }, [isLoading, isBlocked, blockReason, navigate]);

  /**
   * 성인인증 상태 확인 (마운트 시)
   * 
   * 중요: 이것은 결제 성공과 무관합니다.
   * - 결제 성공 ≠ 성인인증 자동 완료
   * - 생년월일 기반 연령 확인 또는 본인인증을 거쳐야 함
   */
  useEffect(() => {
    const verified = sessionStorage.getItem("adult_age_verified") === "true" ||
                     sessionStorage.getItem("adult_verified") === "true" ||
                     sessionStorage.getItem("adult_category_verified") === "true" ||
                     sessionStorage.getItem("adult_identity_verified") === "true";
    if (verified) {
      setAdultVerified(true);
    }
  }, []);

  // Save to recent viewed products
  useEffect(() => {
    if (product) {
      addRecentProduct({
        id: product.id,
        name: product.name,
        image_url: product.image_url,
        sale_price: product.sale_price,
        original_price: product.original_price,
        discount: product.discount,
        brand: product.brand,
      });
    }
  }, [product, addRecentProduct]);

  // Check if this is a group buy product
  const isGroupBuy = product?.badge?.toLowerCase().includes('공구') || false;

  // Register purchase actions with BottomNav
  useEffect(() => {
    if (product && registerPurchaseAction) {
      registerPurchaseAction({
        onAddToCart: handleAddToCart,
        onPurchase: handleOpenPurchaseDrawer,
        isGroupBuy,
      });
    }
    return () => {
      if (registerPurchaseAction) {
        registerPurchaseAction(null);
      }
    };
  }, [product, registerPurchaseAction, adultVerified, isGroupBuy]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    
    // 해당 섹션으로 스크롤 이동 - 반반 레이아웃의 scrollContainer 사용
    const refMap: Record<string, React.RefObject<HTMLDivElement>> = {
      detail: detailRef,
      review: reviewRef,
      inquiry: inquiryRef,
      guide: guideRef,
    };
    
    const targetRef = refMap[tab];
    if (targetRef?.current && scrollContainer) {
      // sticky header + tabs 높이를 고려하여 offset 설정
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

  const checkAdultVerification = (action: "cart" | "purchase"): boolean => {
    if (!product?.is_adult) return true;
    if (adultVerified) return true;
    
    setPendingAction(action);
    setShowAdultModal(true);
    return false;
  };

  const handleAdultVerified = () => {
    setAdultVerified(true);
    setShowAdultModal(false);
    
    // Execute pending action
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
      price: product.sale_price,
      image: product.image_url || "",
      isAdult: product.is_adult,
    });
  };

  const handleAddToCart = () => {
    if (!checkAdultVerification("cart")) return;
    doAddToCart();
  };

  const handleOpenPurchaseDrawer = () => {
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
          brand: product.brand,
          image_url: product.image_url,
          sale_price: product.sale_price,
          is_adult: product.is_adult,
        },
        quantity,
        options,
      },
    });
  };

  if (isLoading) {
    return (
      <div className="relative min-h-full">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
          <div className="flex items-center justify-center relative h-14">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate("/");
                }
              }}
              className="absolute left-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Skeleton className="h-5 w-20" />
          </div>
        </div>
        <Skeleton className="aspect-square w-full" />
        <div className="p-5 space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-8 w-1/2" />
        </div>
      </div>
    );
  }

  // 카테고리가 비활성화되었거나 삭제된 경우 접근 차단
  if (product && product.category_id && !categoryLoading) {
    // 카테고리가 삭제되었거나 비활성화된 경우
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
              <h1 className="font-bold text-lg">상품</h1>
            </div>
          </div>
          <div className="min-h-[400px] flex items-center justify-center">
            <div className="text-center px-4">
              <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium text-foreground mb-2">판매 중단된 카테고리의 상품입니다</p>
              <p className="text-sm text-muted-foreground mb-4">해당 상품은 현재 구매하실 수 없습니다.</p>
              <Button onClick={() => navigate("/")}>홈으로 돌아가기</Button>
            </div>
          </div>
        </div>
      );
    }
  }

  if (error || !product) {
    return (
      <div className="min-h-full bg-background">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
          <div className="flex items-center justify-center relative h-14">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate("/");
                }
              }}
              className="absolute left-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-bold text-lg">상품</h1>
          </div>
        </div>
        <div className="min-h-[400px] flex items-center justify-center">
          <div className="text-center px-4">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">상품을 찾을 수 없습니다</p>
            <Button onClick={() => navigate("/")}>홈으로 돌아가기</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full">
      {/* 뒤로가기 버튼이 있는 헤더 */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-center relative h-14">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate("/");
              }
            }}
            className="absolute left-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-bold text-lg truncate max-w-[60%]">
            {product.name}
          </h1>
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
          {product.is_adult && (
            <div className="absolute top-3 left-3">
              <AdultBadge size="lg" />
            </div>
          )}
        </div>

        <div className="px-3 py-4 space-y-4">
          {/* 공구 상품일 경우 공구 배너 표시 - DB 데이터 사용 */}
          {(product as any).is_group_buy && (
            <GroupBuyBanner
              endDate={(product as any).group_buy_end_date ? new Date((product as any).group_buy_end_date) : undefined}
              targetQuantity={(product as any).group_buy_target || 50}
              currentParticipants={(product as any).group_buy_current_participants || 0}
              groupBuyPrice={(product as any).group_buy_price || product.sale_price}
              originalPrice={product.original_price || undefined}
            />
          )}

          {product.brand && (
            <p className="text-xs text-muted-foreground font-medium tracking-wide uppercase">
              {product.brand}
            </p>
          )}
          
          <div className="flex items-start gap-2">
            <h1 className="text-xl font-bold text-foreground flex-1">{product.name}</h1>
            {product.is_adult && <AdultBadge size="sm" />}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-3">
              {product.discount && (
                <span className="text-xl font-bold text-red-500">{product.discount}%</span>
              )}
              <span className="text-2xl font-bold text-foreground">
                {(product.sale_price ?? product.price ?? 0).toLocaleString()}원
              </span>
            </div>
            {product.original_price && product.original_price > (product.sale_price ?? product.price ?? 0) && (
              <p className="text-sm text-muted-foreground line-through">
                {product.original_price.toLocaleString()}원
              </p>
            )}
          </div>

          {/* Adult Product Warning */}
          {product.is_adult && (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                  19
                </div>
                <span className="text-sm font-medium">19세 미만 판매금지 상품입니다</span>
              </div>
            </div>
          )}

          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-foreground mb-2">상품 설명</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {product.description || "상품 설명이 없습니다."}
            </p>
          </div>

          {/* Alcohol Warning for adult products */}
          {product.is_adult && product.category === "alcohol" && (
            <AlcoholWarning />
          )}
        </div>


        <ProductDetailTabs
          activeTab={activeTab} 
          onTabChange={handleTabChange} 
          reviewCount={dbReviews.length} 
          inquiryCount={sampleInquiries.length} 
        />

        <div className="px-3">
          <div ref={detailRef} className="pt-6">
            {/* Description images - 중앙 정렬, 반응형, 100% 너비 */}
            {product.description_images && Array.isArray(product.description_images) && product.description_images.length > 0 && (
              <div className="space-y-0 flex flex-col items-center">
                {(product.description_images as string[]).map((img, idx) => (
                  <img 
                    key={idx} 
                    src={img} 
                    alt={`상세 이미지 ${idx + 1}`} 
                    className="w-full max-w-full h-auto block mx-auto"
                    style={{ maxWidth: '100%' }}
                  />
                ))}
              </div>
            )}
            {product.description_text && (
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <p className="text-sm text-foreground whitespace-pre-wrap">
                  {product.description_text}
                </p>
              </div>
            )}
          </div>

          <ReviewSection reviews={dbReviews} productId={product.id} ref={reviewRef} />

          <InquirySection inquiries={sampleInquiries} ref={inquiryRef} />

          <div ref={guideRef} className="pt-8 border-t border-border mt-8 mb-8">
            <ShoppingGuide />
          </div>

          {/* Alcohol Warning at bottom for adult products */}
          {product.is_adult && (
            <AlcoholWarning />
          )}

          {/* Bottom padding for comfortable scrolling - 80px+ */}
          <div className="h-20 min-h-[80px]" />
        </div>
      </main>


      <PurchaseDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        product={{
          id: product.id,
          name: product.name,
          brand: product.brand,
          image_url: product.image_url,
          sale_price: product.sale_price,
          original_price: product.original_price,
          discount: product.discount,
        }}
        onPurchase={handlePurchase}
      />

      <AdultVerificationModal
        isOpen={showAdultModal}
        onClose={() => {
          setShowAdultModal(false);
          setPendingAction(null);
        }}
        onVerified={handleAdultVerified}
      />
    </div>
  );
};

export default ProductDetail;
