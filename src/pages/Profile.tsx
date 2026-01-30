import { useNavigate, useSearchParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowLeft, User, Heart, ShoppingBag, Settings, ChevronRight, MapPin, CreditCard, Ticket, AlertCircle, X, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useCoupons, useExpiringCoupons } from "@/hooks/useCoupons";
import RecentProductsSection from "@/components/RecentProductsSection";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, differenceInDays } from "date-fns";
import { ko } from "date-fns/locale";
import { useQueryClient } from "@tanstack/react-query";

const Profile = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { totalItems } = useCart();
  const { user, signOut, isLoading } = useAuth();
  const { data: coupons = [], refetch: refetchCoupons } = useCoupons();
  const { data: expiringCoupons = [] } = useExpiringCoupons();
  const [showExpiringAlert, setShowExpiringAlert] = useState(false);
  const queryClient = useQueryClient();
  
  const defaultTab = searchParams.get('tab') || 'menu';
  
  // 사용 가능한 쿠폰과 사용 완료 쿠폰을 동일한 데이터 소스에서 필터링
  const availableCoupons = coupons.filter(c => !c.is_used && (!c.expires_at || new Date(c.expires_at) > new Date()));
  const usedCoupons = coupons.filter(c => c.is_used);

  // 페이지 마운트 시 쿠폰 데이터 강제 refetch (캐시 완전 무효화)
  useEffect(() => {
    if (user) {
      console.log("[Profile] 마운트 - 쿠폰 강제 리프레시 실행");
      // 모든 쿠폰 관련 쿼리 무효화 (user.id 포함/미포함 모두)
      queryClient.invalidateQueries({ queryKey: ['user-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['available-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['expiring-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['welcome-coupon'] });
      // 추가로 명시적 refetch
      refetchCoupons();
    }
  }, [user, queryClient, refetchCoupons]);

  // 만료 임박 쿠폰 알림 표시
  useEffect(() => {
    if (expiringCoupons.length > 0 && defaultTab === 'menu') {
      // 세션당 한 번만 표시
      const alertShown = sessionStorage.getItem('expiring_coupon_alert_shown');
      if (!alertShown) {
        setShowExpiringAlert(true);
        sessionStorage.setItem('expiring_coupon_alert_shown', 'true');
      }
    }
  }, [expiringCoupons, defaultTab]);

  const menuItems = [
    { icon: Ticket, label: "쿠폰함", path: "/profile?tab=coupons", badge: availableCoupons.length > 0 ? availableCoupons.length : null },
    { icon: ShoppingBag, label: "주문 내역", path: "/orders", badge: null },
    { icon: MessageSquare, label: "1:1 문의 내역", path: "/my-inquiries", badge: null },
    { icon: Heart, label: "찜한 상품", path: "/wishlist", badge: null },
    { icon: ShoppingBag, label: "장바구니", path: "/cart", badge: totalItems > 0 ? totalItems : null },
    { icon: CreditCard, label: "결제 수단 관리", path: "/payment-methods", badge: null },
    { icon: MapPin, label: "배송지 관리", path: "/delivery-addresses", badge: null },
    { icon: Settings, label: "설정", path: "/settings", badge: null },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="min-h-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">마이페이지</h1>
        </div>
      </header>

      <main>
        {/* Expiring Coupon Alert */}
        {showExpiringAlert && expiringCoupons.length > 0 && (
          <div className="mx-4 mt-4 p-4 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-xl relative">
            <button
              onClick={() => setShowExpiringAlert(false)}
              className="absolute top-2 right-2 p-1 hover:bg-orange-100 dark:hover:bg-orange-900 rounded-full"
            >
              <X className="w-4 h-4 text-orange-600" />
            </button>
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-orange-700 dark:text-orange-400 text-sm">
                  만료 예정 쿠폰 {expiringCoupons.length}장이 있습니다!
                </h3>
                <p className="text-xs text-orange-600 dark:text-orange-500 mt-1">
                  {expiringCoupons.map(c => {
                    const daysLeft = differenceInDays(new Date(c.expires_at!), new Date());
                    return `${c.coupon_name} (${daysLeft === 0 ? '오늘' : `${daysLeft}일 남음`})`;
                  }).join(', ')}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2 text-xs h-8 border-orange-300 text-orange-700 hover:bg-orange-100"
                  onClick={() => navigate('/profile?tab=coupons')}
                >
                  쿠폰함 확인하기
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Profile Section */}
        <div className="p-6 flex flex-col items-center border-b border-border">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <User className="w-10 h-10 text-muted-foreground" />
          </div>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">로딩 중...</p>
          ) : user ? (
            <>
              <h2 className="text-lg font-bold text-foreground mb-1">{user.email}</h2>
              <p className="text-sm text-muted-foreground mb-4">회원</p>
              <Button variant="outline" onClick={handleLogout}>
                로그아웃
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-foreground mb-1">게스트</h2>
              <p className="text-sm text-muted-foreground mb-4">로그인하고 더 많은 혜택을 받으세요</p>
              <Button onClick={() => navigate("/auth")}>로그인 / 회원가입</Button>
            </>
          )}
        </div>

        {/* Tabs for coupons or menu */}
        {defaultTab === 'coupons' && user ? (
          <div className="p-4">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Ticket className="w-5 h-5" />
              나의 쿠폰함
            </h3>
            
            <Tabs defaultValue="available" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="available">사용 가능 ({availableCoupons.length})</TabsTrigger>
                <TabsTrigger value="used">사용 완료 ({usedCoupons.length})</TabsTrigger>
              </TabsList>
              
              <TabsContent value="available" className="mt-4 space-y-3">
                {availableCoupons.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    사용 가능한 쿠폰이 없습니다
                  </div>
                ) : (
                  availableCoupons.map((coupon) => {
                    const isExpiring = coupon.expires_at && differenceInDays(new Date(coupon.expires_at), new Date()) <= 3;
                    return (
                      <div 
                        key={coupon.id} 
                        className={`border rounded-lg p-4 bg-card ${
                          isExpiring 
                            ? "border-orange-300 dark:border-orange-700" 
                            : "border-border"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-foreground">{coupon.coupon_name}</h4>
                            <p className="text-2xl font-bold text-primary mt-1">
                              {coupon.discount_amount.toLocaleString()}원
                            </p>
                          </div>
                          {isExpiring ? (
                            <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-400 text-xs font-semibold rounded">
                              만료 임박
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-primary/10 text-primary text-xs font-semibold rounded">
                              사용 가능
                            </span>
                          )}
                        </div>
                        {coupon.expires_at && (
                          <p className={`text-xs mt-2 ${isExpiring ? "text-orange-600 font-medium" : "text-muted-foreground"}`}>
                            {format(new Date(coupon.expires_at), 'yyyy년 M월 d일', { locale: ko })}까지
                            {isExpiring && ` (${differenceInDays(new Date(coupon.expires_at), new Date())}일 남음)`}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </TabsContent>
              
              <TabsContent value="used" className="mt-4 space-y-3">
                {usedCoupons.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    사용한 쿠폰이 없습니다
                  </div>
                ) : (
                  usedCoupons.map((coupon) => (
                    <div key={coupon.id} className="border border-border rounded-lg p-4 bg-muted/50 opacity-60">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-muted-foreground line-through">{coupon.coupon_name}</h4>
                          <p className="text-xl font-bold text-muted-foreground mt-1">
                            {coupon.discount_amount.toLocaleString()}원
                          </p>
                        </div>
                        <span className="px-2 py-1 bg-muted text-muted-foreground text-xs font-semibold rounded">
                          사용 완료
                        </span>
                      </div>
                      {coupon.used_at && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(coupon.used_at), 'yyyy년 M월 d일 사용', { locale: ko })}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </TabsContent>
            </Tabs>
            
            <Button 
              variant="outline" 
              className="w-full mt-6"
              onClick={() => navigate('/profile')}
            >
              마이페이지로 돌아가기
            </Button>
          </div>
        ) : (
          <>
            {/* Recent Products Section */}
            <RecentProductsSection />

            {/* Menu Items */}
            <div className="py-2 border-t border-border">
              {menuItems.map((item, index) => {
                const IconComponent = item.icon;
                return (
                  <button
                    key={index}
                    onClick={() => navigate(item.path)}
                    className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <IconComponent className="w-5 h-5 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.badge && (
                        <span className="px-2 py-0.5 bg-primary text-primary-foreground text-xs font-bold rounded-full">
                          {item.badge}
                        </span>
                      )}
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Profile;
