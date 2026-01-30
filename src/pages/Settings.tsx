import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, Bell, Shield, HelpCircle, LogOut, ChevronRight, RotateCcw, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAdultVerification } from "@/hooks/useAdultVerification";

const Settings = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const { isAgeVerified, isIdentityVerified, isCategoryVerified, resetAll } = useAdultVerification();

  const handleLogout = async () => {
    await signOut();
    toast({
      title: "로그아웃",
      description: "로그아웃되었습니다.",
    });
    navigate("/");
  };

  /**
   * 성인인증 상태 초기화
   * 테스트 목적으로 모든 성인인증 상태를 미인증으로 되돌립니다.
   * 결제 상태와는 완전히 독립적입니다.
   */
  const handleResetAdultVerification = () => {
    resetAll();
    toast({
      title: "성인인증 초기화",
      description: "성인인증 상태가 초기화되었습니다. 성인 카테고리 접근 시 다시 인증이 필요합니다.",
    });
  };

  const menuItems = [
    { icon: User, label: "계정 정보", path: null },
    { icon: Bell, label: "알림 설정", path: null },
    { icon: Shield, label: "개인정보 처리방침", path: "/privacy" },
    { icon: HelpCircle, label: "고객센터", path: "/support" },
  ];

  // 현재 성인인증 상태 확인
  const hasAnyVerification = isAgeVerified || isIdentityVerified || isCategoryVerified;

  return (
    <div className="min-h-full bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">설정</h1>
        </div>
      </header>

      <main>
        {/* User Info Section */}
        {user && (
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                <User className="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium text-foreground">{user.email}</p>
                <p className="text-sm text-muted-foreground">회원</p>
              </div>
            </div>
          </div>
        )}

        {/* Menu Items */}
        <div className="py-2">
          {menuItems.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <button
                key={index}
                onClick={() => item.path && navigate(item.path)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <IconComponent className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">{item.label}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            );
          })}
        </div>

        {/* Adult Verification Status & Reset */}
        <div className="p-6 border-t border-border">
          <div className="bg-muted/50 rounded-xl p-4 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-sm text-foreground">성인인증 상태</h3>
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <p>• 연령 인증: {isAgeVerified ? "✅ 완료" : "❌ 미인증"}</p>
                  <p>• 본인 인증 (PASS): {isIdentityVerified ? "✅ 완료" : "❌ 미인증"}</p>
                  <p>• 카테고리 접근: {isCategoryVerified ? "✅ 허용" : "❌ 미허용"}</p>
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
                  ※ 성인인증은 결제 완료와 별개입니다.<br />
                  결제를 해도 성인인증이 자동으로 완료되지 않습니다.
                </p>
              </div>
            </div>

            {hasAnyVerification && (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={handleResetAdultVerification}
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                성인인증 초기화
              </Button>
            )}
          </div>
        </div>

        {/* Logout */}
        {user && (
          <div className="p-6 border-t border-border">
            <Button
              variant="outline"
              className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              로그아웃
            </Button>
          </div>
        )}

        {/* Login Button for guests */}
        {!user && (
          <div className="p-6 border-t border-border">
            <Button className="w-full" onClick={() => navigate("/auth")}>
              로그인 / 회원가입
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default Settings;
