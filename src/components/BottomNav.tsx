import { Home, Search, Heart, User, Menu } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useNavVisibility } from "@/contexts/NavVisibilityContext";
import { useKeyboardVisibility } from "@/hooks/useKeyboardVisibility";

interface NavItem {
  id: number;
  label: string;
  icon: typeof Home;
  path?: string;
  action?: string;
}

const navItems: NavItem[] = [
  { id: 1, label: "홈", icon: Home, path: "/" },
  { id: 2, label: "검색", icon: Search, action: "search" },
  { id: 3, label: "카테고리", icon: Menu, action: "menu" },
  { id: 4, label: "찜", icon: Heart, path: "/wishlist" },
  { id: 5, label: "마이", icon: User, path: "/profile" },
];

interface BottomNavProps {
  onSearchClick?: () => void;
  onMenuClick?: () => void;
}

const BottomNav = ({ onSearchClick, onMenuClick }: BottomNavProps) => {
  const { isNavVisible } = useNavVisibility();
  const isKeyboardVisible = useKeyboardVisibility();
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavClick = (item: NavItem) => {
    if (item.action === "search" && onSearchClick) {
      onSearchClick();
    } else if (item.action === "menu" && onMenuClick) {
      onMenuClick();
    } else if (item.path) {
      navigate(item.path);
    }
  };

  const isActive = (item: NavItem) => {
    if (item.path === "/") {
      return location.pathname === "/";
    }
    return item.path && location.pathname.startsWith(item.path);
  };

  // 키보드가 활성화되면 하단 내비게이션 숨김
  if (isKeyboardVisible) {
    return null;
  }

  return (
    <nav
      className={`absolute bottom-0 left-0 right-0 w-full bg-background border-t border-border shadow-[0_-2px_10px_rgba(0,0,0,0.05)] py-2 z-50 transition-transform duration-300 ease-out ${
        isNavVisible ? "translate-y-0" : "translate-y-full"
      }`}
      style={{
        boxSizing: 'border-box',
        maxWidth: '100%',
        overflowX: 'hidden',
      }}
    >
      <div 
        className="flex items-center w-full"
        style={{
          boxSizing: 'border-box',
        }}
      >
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const active = isActive(item);
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 transition-colors ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              style={{
                flex: '1 1 0%',
                minWidth: 0,
                width: `${100 / navItems.length}%`,
                boxSizing: 'border-box',
                textAlign: 'center',
              }}
            >
              <IconComponent className="w-5 h-5 flex-shrink-0 mx-auto" />
              <span className="text-[10px] font-medium truncate block w-full text-center">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
