import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Tag, 
  Image, 
  FolderTree, 
  Settings,
  LogOut,
  Store,
  Bell,
  HelpCircle,
  ExternalLink,
  Gift,
  Ticket,
  MessageSquare,
  Users,
  UserCog,
  Star
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

interface AdminSidebarProps {
  onLogout: () => void;
}

const menuItems = [
  { icon: LayoutDashboard, label: "대시보드", path: "/admin" },
  { icon: Package, label: "상품 관리", path: "/admin/products" },
  { icon: ShoppingCart, label: "주문 관리", path: "/admin/orders" },
  { icon: Star, label: "후기 관리", path: "/admin/reviews" },
  { icon: UserCog, label: "회원 관리", path: "/admin/members" },
  { icon: Gift, label: "기획전", path: "/admin/events" },
  { icon: Users, label: "공동구매 관리", path: "/admin/group-buy" },
  { icon: Tag, label: "검색 키워드", path: "/admin/keywords" },
  { icon: Image, label: "배너 관리", path: "/admin/banners" },
  { icon: FolderTree, label: "카테고리", path: "/admin/categories" },
  { icon: Ticket, label: "쿠폰/이벤트", path: "/admin/coupons" },
  { icon: Bell, label: "공지사항", path: "/admin/notices" },
  { icon: HelpCircle, label: "FAQ", path: "/admin/faqs" },
  { icon: MessageSquare, label: "1:1 문의", path: "/admin/inquiries" },
  { icon: Settings, label: "설정", path: "/admin/settings" },
];

export function AdminSidebar({ onLogout }: AdminSidebarProps) {
  const location = useLocation();
  const { setOpenMobile } = useSidebar();
  const isMobile = useIsMobile();

  const handleMenuClick = () => {
    // 모바일에서 메뉴 클릭 시 사이드바 자동 닫힘
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-border/50 p-4">
        <Link to="/admin" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <Store className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-bold text-foreground">JP직구</h2>
            <p className="text-xs text-muted-foreground">관리자 센터</p>
          </div>
        </Link>
      </SidebarHeader>
      
      <SidebarContent className="px-2">
        {/* 쇼핑몰로 돌아가기 버튼 */}
        <div className="p-3 pt-4">
          <Link to="/" onClick={handleMenuClick}>
            <Button 
              variant="outline" 
              className="w-full justify-start gap-3 h-11 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span className="font-medium">쇼핑몰로 돌아가기</span>
            </Button>
          </Link>
        </div>

        <SidebarGroup className="py-2">
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5">
              {menuItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      className="h-11 px-3"
                    >
                      <Link 
                        to={item.path} 
                        className="flex items-center gap-4"
                        onClick={handleMenuClick}
                      >
                        <item.icon className="w-5 h-5 flex-shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/50 p-4">
        <Button
          variant="ghost"
          className="w-full justify-start gap-4 h-11 text-muted-foreground hover:text-white hover:bg-destructive transition-colors"
          onClick={onLogout}
        >
          <LogOut className="w-5 h-5" />
          <span>로그아웃</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
