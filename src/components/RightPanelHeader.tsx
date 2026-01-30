import { useRef, useState, useCallback, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, ShoppingCart, Menu, ChevronRight } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useParentCategories } from "@/hooks/useCategories";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { isAdultCategoryName } from "@/hooks/useAdultCategoryVerification";
import { useAuth } from "@/contexts/AuthContext";
import { useWelcomeCoupon } from "@/hooks/useCoupons";
import { useCouponSettings, formatCouponMessage } from "@/hooks/useCouponSettings";
import { cn } from "@/lib/utils";

interface RightPanelHeaderProps {
  onSearchClick?: () => void;
  onMenuClick?: () => void;
}

const RightPanelHeader = ({
  onSearchClick,
  onMenuClick,
}: RightPanelHeaderProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { items } = useCart();
  const { data: categories } = useParentCategories();
  const { data: settings } = useSiteSettings();
  const { user } = useAuth();
  const { data: welcomeCoupon } = useWelcomeCoupon();
  const { data: couponSettings } = useCouponSettings();
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Drag scroll logic for smooth category navigation
  const navRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // 쿠폰 배너 클릭 핸들러
  const handleCouponBannerClick = () => {
    if (user) {
      // 로그인 상태: 마이페이지/쿠폰함으로 이동
      navigate('/profile?tab=coupons');
    } else {
      // 비로그인 상태: 회원가입 페이지로 이동
      navigate('/auth?mode=signup&from=coupon');
    }
  };

  // 배너 텍스트 결정
  const getCouponBannerText = () => {
    // 쿠폰 기능 비활성화 시 다른 메시지 표시
    if (!couponSettings?.welcome_coupon_enabled) {
      if (!user) {
        return "지금 가입하고 다양한 혜택을 받아보세요!";
      }
      return "나의 쿠폰함 보기";
    }
    
    if (!user) {
      // 어드민에서 설정한 메시지 사용
      return formatCouponMessage(
        couponSettings?.welcome_coupon_message || "회원가입 시 {amount}원 쿠폰 바로 증정!",
        couponSettings?.welcome_coupon_amount || 3000
      );
    }
    if (welcomeCoupon) {
      return welcomeCoupon.is_used ? "쿠폰 사용완료 - 나의 혜택 보기" : "나의 혜택 확인하기";
    }
    return "나의 쿠폰함 보기";
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!navRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - navRef.current.offsetLeft);
    setScrollLeft(navRef.current.scrollLeft);
  }, []);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !navRef.current) return;
    e.preventDefault();
    const x = e.pageX - navRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    navRef.current.scrollLeft = scrollLeft - walk;
  }, [isDragging, startX, scrollLeft]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!navRef.current) return;
    setIsDragging(true);
    setStartX(e.touches[0].pageX - navRef.current.offsetLeft);
    setScrollLeft(navRef.current.scrollLeft);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging || !navRef.current) return;
    const x = e.touches[0].pageX - navRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    navRef.current.scrollLeft = scrollLeft - walk;
  }, [isDragging, startX, scrollLeft]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, [handleMouseUp, handleMouseMove]);

  return (
    <div className="sticky top-0 z-50 bg-background">
      {/* Top Banner - Coupon */}
      <div 
        onClick={handleCouponBannerClick}
        className="bg-black py-2 px-4 cursor-pointer hover:bg-black/90 transition-colors"
      >
        <div className="flex items-center justify-center">
          <p className="text-white text-[11px] text-center font-medium">
            {getCouponBannerText()}
          </p>
          <ChevronRight className="w-3 h-3 text-white ml-0.5" />
        </div>
      </div>

      {/* Sub-Header - Fixed part */}
      <div className="bg-background border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo/Title */}
          <Link to="/" className="flex items-center">
            <h1 className="text-xl font-bold text-foreground tracking-tight">
              {settings?.site_name || "JP직구"}
            </h1>
          </Link>

          {/* Icons */}
          <div className="flex items-center gap-0.5">
            <button onClick={onSearchClick} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors" aria-label="검색">
              <Search className="w-5 h-5" />
            </button>
            <Link to="/cart" className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors" aria-label="장바구니">
              <ShoppingCart className="w-5 h-5" />
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] bg-black text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                {cartCount}
              </span>
            </Link>
            <button onClick={onMenuClick} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors" aria-label="메뉴">
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Category Navigation - 대분류만 표시 (중분류는 각 카테고리 페이지에서 표시) */}
      <div className="bg-background border-b border-border overflow-hidden">
        <div className="px-4 py-3">
          <nav 
            ref={navRef}
            className={cn(
              "flex items-center gap-6 overflow-x-auto scrollbar-hide select-none",
              isDragging ? "cursor-grabbing" : "cursor-grab"
            )}
            style={{ 
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              scrollBehavior: isDragging ? 'auto' : 'smooth'
            }}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {/* NEW 메뉴 - 맨 앞에 배치 */}
            <Link 
              to="/category/new" 
              className={cn(
                "relative flex-shrink-0 text-sm font-bold pb-2 transition-colors whitespace-nowrap",
                location.pathname === '/category/new' 
                  ? "text-foreground" 
                  : "text-muted-foreground hover:text-foreground"
              )}
              onClick={(e) => {
                if (isDragging) {
                  e.preventDefault();
                }
              }}
            >
              NEW
              {location.pathname === '/category/new' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-foreground rounded-full" />
              )}
            </Link>

            {/* 공동구매 메뉴 - NEW 다음, 이벤트 앞에 배치 */}
            <Link 
              to="/group-buy" 
              className={cn(
                "relative flex-shrink-0 text-sm font-medium pb-2 transition-colors whitespace-nowrap",
                location.pathname === '/group-buy' 
                  ? "text-foreground" 
                  : "text-muted-foreground hover:text-foreground"
              )}
              onClick={(e) => {
                if (isDragging) {
                  e.preventDefault();
                }
              }}
            >
              공동구매
              {location.pathname === '/group-buy' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-foreground rounded-full" />
              )}
            </Link>

            {/* TOP 10은 메인 페이지 섹션으로만 존재 - 별도 페이지 링크 제거됨 */}

            {/* DB 카테고리 메뉴 - NEW, 기획전 제외 (기획전은 맨 끝에 배치) */}
            {categories
              // FOOD/푸드/NEW/기획전 제거
              ?.filter(category => {
                const name = category.name.toLowerCase();
                return name !== 'food' && name !== '푸드' && name !== 'new' && 
                       !name.includes('이벤트') && !name.includes('event') && !name.includes('기획전');
              })
              .map(category => {
                // 정확한 경로 매칭으로 활성화 상태 판단
                const currentPath = location.pathname;
                const categoryPath = category.path;
                
                let isActive = false;
                if (currentPath === categoryPath) {
                  isActive = true;
                } else if (categoryPath !== '/' && currentPath.startsWith(categoryPath + '/')) {
                  isActive = true;
                }
                
                const isAdult = isAdultCategoryName(category.name);
                
                return (
                  <Link 
                    key={category.id} 
                    to={category.path} 
                    className={cn(
                      "relative flex-shrink-0 text-sm font-medium pb-2 transition-colors whitespace-nowrap flex items-center gap-1",
                      isAdult 
                        ? "text-red-600 hover:text-red-700" 
                        : isActive 
                          ? "text-foreground" 
                          : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={(e) => {
                      if (isDragging) {
                        e.preventDefault();
                      }
                    }}
                  >
                    {category.name}
                    {isAdult && (
                      <span className="inline-flex items-center justify-center w-5 h-5 bg-red-600 text-white text-[10px] font-bold rounded-full">
                        19
                      </span>
                    )}
                    {isActive && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-foreground rounded-full" />}
                  </Link>
                );
              })}

            {/* 기획전 메뉴 - 항상 맨 끝에 배치 */}
            <Link 
              to="/events" 
              className={cn(
                "relative flex-shrink-0 text-sm font-medium pb-2 transition-colors whitespace-nowrap",
                location.pathname === '/events' 
                  ? "text-foreground" 
                  : "text-muted-foreground hover:text-foreground"
              )}
              onClick={(e) => {
                if (isDragging) {
                  e.preventDefault();
                }
              }}
            >
              기획전
              {location.pathname === '/events' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-foreground rounded-full" />
              )}
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
};

export default RightPanelHeader;
