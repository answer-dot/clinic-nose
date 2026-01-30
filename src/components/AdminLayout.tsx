import { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/AdminSidebar";
import { AdminNotificationBell } from "@/components/AdminNotificationBell";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AdminPinModal, checkPinSession, clearPinSession } from "@/components/AdminPinModal";

// 세션 키
const ADMIN_SESSION_KEY = "admin_session";
const ADMIN_SESSION_EXPIRY = 24 * 60 * 60 * 1000; // 24시간

export function AdminLayout() {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isPinVerified, setIsPinVerified] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // 세션 확인
  useEffect(() => {
    const checkSession = () => {
      const session = localStorage.getItem(ADMIN_SESSION_KEY);
      if (session) {
        const { expiry } = JSON.parse(session);
        if (expiry > Date.now()) {
          setIsLoggedIn(true);
          // PIN 세션도 확인
          if (checkPinSession()) {
            setIsPinVerified(true);
          } else {
            setShowPinModal(true);
          }
        } else {
          localStorage.removeItem(ADMIN_SESSION_KEY);
          clearPinSession();
        }
      }
      setIsLoading(false);
    };
    checkSession();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsVerifying(true);

    try {
      const { data, error } = await supabase.functions.invoke('verify-admin', {
        body: { email: adminEmail, password: adminPassword }
      });

      if (error) throw error;

      if (data?.success) {
        // 세션 저장 (비밀번호도 함께 저장하여 Edge Function 인증에 사용)
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({
          expiry: Date.now() + ADMIN_SESSION_EXPIRY,
          token: adminPassword
        }));
        setIsLoggedIn(true);
        toast.success("관리자 로그인 성공!");
        // 로그인 후 PIN 모달 표시
        setShowPinModal(true);
      } else {
        setLoginError("이메일 또는 비밀번호가 올바르지 않습니다.");
      }
    } catch (error) {
      console.error('Login error:', error);
      setLoginError("로그인 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handlePinSuccess = () => {
    setIsPinVerified(true);
    setShowPinModal(false);
    toast.success("PIN 인증 완료!");
  };

  const handlePinCancel = () => {
    // PIN 취소 시 로그아웃 처리
    setShowPinModal(false);
    localStorage.removeItem(ADMIN_SESSION_KEY);
    clearPinSession();
    setIsLoggedIn(false);
    setIsPinVerified(false);
    toast.info("관리자 접근이 취소되었습니다.");
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    clearPinSession();
    setIsLoggedIn(false);
    setIsPinVerified(false);
    setAdminPassword("");
    toast.success("로그아웃 되었습니다.");
    navigate("/admin");
  };

  // 로딩 화면
  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // 로그인 화면
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-background rounded-2xl shadow-lg border border-border p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">관리자 로그인</h1>
            <p className="text-sm text-muted-foreground">
              관리센터에 접속하려면 이메일과 비밀번호를 입력하세요
            </p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label htmlFor="adminEmail">관리자 이메일</Label>
              <Input
                id="adminEmail"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@example.com"
                className="mt-1 h-11"
                required
                disabled={isVerifying}
              />
            </div>
            <div>
              <Label htmlFor="adminPassword">관리자 비밀번호</Label>
              <Input
                id="adminPassword"
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 h-11"
                required
                disabled={isVerifying}
              />
            </div>
            
            {loginError && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-destructive text-sm">{loginError}</p>
              </div>
            )}
            
            <Button type="submit" className="w-full h-12 text-base" disabled={isVerifying}>
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  확인 중...
                </>
              ) : (
                "로그인"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              ← 쇼핑몰로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // PIN 모달 (로그인 후 PIN 인증 전)
  if (isLoggedIn && !isPinVerified) {
    return (
      <>
        <div className="min-h-screen bg-muted/30 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
        <AdminPinModal
          isOpen={showPinModal}
          onSuccess={handlePinSuccess}
          onCancel={handlePinCancel}
        />
      </>
    );
  }

  return (
    <NotificationProvider>
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-muted/20">
          <AdminSidebar onLogout={handleLogout} />
          <div className="flex-1 flex flex-col min-w-0 h-screen">
            {/* Top Header */}
            <header className="h-12 md:h-14 bg-background/95 backdrop-blur-sm border-b border-border/50 flex items-center px-3 md:px-4 sticky top-0 z-10 shadow-sm flex-shrink-0">
              <SidebarTrigger className="mr-3 md:mr-4 hover:bg-muted/80 rounded-lg transition-colors" />
              <div className="flex-1" />
              <AdminNotificationBell />
            </header>
            
            {/* Main Content */}
            <main className="flex-1 p-4 pt-10 md:p-6 md:pt-12 lg:p-8 lg:pt-14 overflow-y-auto">
              <Outlet />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </NotificationProvider>
  );
}
