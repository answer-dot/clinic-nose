import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { X, User, Package, ChevronRight, ChevronDown, UserPlus, LogIn, LogOut, Settings, Users, Calendar } from "lucide-react";
import { useHierarchicalCategories } from "@/hooks/useCategories";
import { isAdultCategoryName } from "@/hooks/useAdultCategoryVerification";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface SlideMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const SlideMenu = ({ isOpen, onClose }: SlideMenuProps) => {
  const { data: categories } = useHierarchicalCategories();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // ESC 키로 닫기
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEsc);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: "로그아웃 완료",
        description: "다음에 또 방문해주세요!",
      });
      onClose();
      navigate("/");
    } catch (error) {
      toast({
        title: "오류",
        description: "로그아웃 중 문제가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  // 사용자 이름 추출 (이메일의 @ 앞부분 또는 기본값)
  const getUserDisplayName = () => {
    if (!user?.email) return "회원";
    const emailName = user.email.split("@")[0];
    return emailName.length > 10 ? emailName.slice(0, 10) + "..." : emailName;
  };

  // 고객지원 메뉴 항목 (2x2 그리드)
  const supportMenuItems = [
    { label: "고객센터", path: "/support" },
    { label: "1:1문의", path: "/inquiry" },
    { label: "공지사항", path: "/notices" },
    { label: "자주묻는 질문", path: "/faq" },
  ];

  // 대분류 클릭 시 카테고리 페이지로 이동
  const handleCategoryClick = (category: { id: string; slug: string; path?: string }) => {
    const path = category.path || `/category/${category.slug}`;
    navigate(path);
    onClose();
  };

  // 중분류 클릭 시 해당 카테고리 페이지로 이동
  const handleSubcategoryClick = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <div className="absolute inset-0 z-[100] flex flex-col bg-background">
      {/* Header - unified with User Section */}
      <div className="bg-muted/30">
        {/* Close Button Row */}
        <div className="flex items-center justify-end px-5 pt-3 pb-2">
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
            aria-label="메뉴 닫기"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* User Section - 로그인 상태에 따라 다르게 표시 */}
        <div className="px-5 pb-6 border-b border-border">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
              <User className="w-7 h-7 text-muted-foreground" />
            </div>
            <div className="flex-1">
              {user ? (
                <>
                  {/* 로그인 상태 */}
                  <p className="text-base font-medium text-foreground">
                    환영합니다! <span className="text-primary">{getUserDisplayName()}</span>님
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <Link 
                      to="/profile" 
                      onClick={onClose}
                      className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                    >
                      <Settings className="w-4 h-4" />
                      마이페이지
                    </Link>
                    <span className="text-muted-foreground/50">|</span>
                    <Link 
                      to="/orders" 
                      onClick={onClose}
                      className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                    >
                      <Package className="w-4 h-4" />
                      주문조회
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  {/* 비로그인 상태 */}
                  <button 
                    onClick={() => {
                      onClose();
                      navigate("/auth");
                    }}
                    className="text-base font-medium text-foreground hover:text-primary transition-colors"
                  >
                    로그인해 주세요
                  </button>
                  <div className="flex items-center gap-3 mt-2">
                    <Link 
                      to="/auth" 
                      onClick={onClose}
                      className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                    >
                      <LogIn className="w-4 h-4" />
                      로그인
                    </Link>
                    <span className="text-muted-foreground/50">|</span>
                    <Link 
                      to="/auth" 
                      onClick={onClose}
                      className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                    >
                      <UserPlus className="w-4 h-4" />
                      회원가입
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category List - Scrollable with Accordion */}
      <div className="flex-1 overflow-y-auto">
        <nav className="py-4 pb-24">
          {/* 홈 */}
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
          >
            <span className="text-base font-semibold tracking-wide">HOME</span>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>

          {/* NEW 메뉴 */}
          <Link
            to="/category/new"
            onClick={onClose}
            className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
          >
            <span className="text-base font-semibold tracking-wide">NEW</span>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>

          {/* TOP 10은 메인 페이지 섹션으로만 존재 - 별도 페이지 링크 제거됨 */}

          {/* 대분류 아코디언 - 중분류 포함, 기획전 제외 (맨 끝에 배치) */}
          <Accordion type="multiple" className="w-full">
            {categories
              ?.filter(category => {
                // 기획전 카테고리는 별도로 맨 끝에 배치
                const lowerName = category.name.toLowerCase();
                return !lowerName.includes('이벤트') && !lowerName.includes('event') && !lowerName.includes('기획전');
              })
              .map((category) => {
                const isAdult = isAdultCategoryName(category.name);
                const hasChildren = category.children && category.children.length > 0;

                // 자식이 없는 경우 - 바로 링크로 이동
                if (!hasChildren) {
                  return (
                    <div
                      key={category.id}
                      className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => handleCategoryClick(category)}
                    >
                      <span className={cn(
                        "text-base font-semibold tracking-wide uppercase flex items-center gap-2",
                        isAdult && "text-red-600"
                      )}>
                        {category.name}
                        {isAdult && (
                          <span className="inline-flex items-center justify-center w-5 h-5 bg-red-600 text-white text-[10px] font-bold rounded-full">
                            19
                          </span>
                        )}
                      </span>
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    </div>
                  );
                }

                // 자식이 있는 경우 - 아코디언
                return (
                  <AccordionItem key={category.id} value={category.id} className="border-none">
                    <AccordionTrigger className="px-6 py-4 hover:bg-muted/50 hover:no-underline">
                      <span className={cn(
                        "text-base font-semibold tracking-wide uppercase flex items-center gap-2",
                        isAdult && "text-red-600"
                      )}>
                        {category.name}
                        {isAdult && (
                          <span className="inline-flex items-center justify-center w-5 h-5 bg-red-600 text-white text-[10px] font-bold rounded-full">
                            19
                          </span>
                        )}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-0">
                      <div className="bg-muted/30">
                        {/* 대분류 전체보기 */}
                        <div
                          className="flex items-center justify-between px-8 py-3 hover:bg-muted/50 transition-colors cursor-pointer"
                          onClick={() => handleCategoryClick(category)}
                        >
                          <span className="text-sm text-muted-foreground font-medium">
                            전체보기
                          </span>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                        
                        {/* 중분류 리스트 */}
                        {category.children.map((child) => (
                          <div
                            key={child.id}
                            className="flex items-center justify-between px-8 py-3 hover:bg-muted/50 transition-colors cursor-pointer"
                            onClick={() => handleSubcategoryClick(child.path || `/category/${child.slug}`)}
                          >
                            <span className="text-sm text-foreground">
                              {child.name}
                            </span>
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
          </Accordion>

          {/* 공동구매 - 상품 카테고리 마지막, 이벤트 앞에 배치 */}
          <Link
            to="/group-buy"
            onClick={onClose}
            className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
          >
            <span className="text-base font-semibold tracking-wide">
              공동구매
            </span>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>

          {/* 기획전 - 항상 맨 끝에 배치 */}
          <Link
            to="/events"
            onClick={onClose}
            className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
          >
            <span className="text-base font-semibold tracking-wide">
              기획전
            </span>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>

          <div className="my-4 mx-6 border-t border-border" />

          {/* 고객지원 메뉴 - 2열 그리드 */}
          <div className="px-6">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
              고객지원
            </p>
            <div className="grid grid-cols-2 gap-2">
              {supportMenuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className="flex items-center justify-center py-3 px-4 bg-muted/50 hover:bg-muted rounded-lg transition-colors"
                >
                  <span className="text-sm font-medium text-foreground">
                    {item.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="my-4 mx-6 border-t border-border" />

          {/* 로그아웃 버튼 (로그인 상태에서만 표시) */}
          {user && (
            <div className="px-6 pb-4">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm font-medium">로그아웃</span>
              </button>
            </div>
          )}

          {/* 관리자 센터 */}
          <div className="px-6 pb-4">
            <Link
              to="/admin"
              onClick={onClose}
              className="flex items-center justify-center py-3 px-4 bg-muted/30 hover:bg-muted rounded-lg transition-colors"
            >
              <span className="text-xs text-muted-foreground">
                관리자 센터
              </span>
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
};

export default SlideMenu;