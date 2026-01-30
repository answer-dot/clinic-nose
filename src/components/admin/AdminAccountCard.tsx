import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Key, Eye, EyeOff, Info, CheckCircle2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const AdminAccountCard = () => {
  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword) {
      toast.error("현재 비밀번호를 입력해주세요");
      return;
    }
    if (!newPassword) {
      toast.error("새 비밀번호를 입력해주세요");
      return;
    }
    if (newPassword.length < 4) {
      toast.error("새 비밀번호는 최소 4자 이상이어야 합니다");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("새 비밀번호가 일치하지 않습니다");
      return;
    }
    if (currentPassword === newPassword) {
      toast.error("새 비밀번호가 현재 비밀번호와 동일합니다");
      return;
    }

    setIsChangingPassword(true);

    try {
      const adminSession = localStorage.getItem("admin_session");
      
      if (!adminSession) {
        toast.error("관리자 세션이 만료되었습니다. 다시 로그인해주세요.");
        return;
      }

      const response = await fetch(`${SUPABASE_URL}/functions/v1/change-admin-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-session": adminSession,
          "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "비밀번호 변경에 실패했습니다");
      }

      if (result.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        
        localStorage.removeItem("admin_session");
        
        toast.success("비밀번호가 변경되었습니다!", {
          description: "새 비밀번호로 다시 로그인해주세요.",
          duration: 5000,
        });

        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    } catch (error: any) {
      toast.error(error.message || "비밀번호 변경 중 오류가 발생했습니다");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Key className="w-5 h-5" />
          <CardTitle className="text-lg">관리자 비밀번호 변경</CardTitle>
        </div>
        <CardDescription>
          관리자 로그인에 사용되는 비밀번호를 변경합니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Password Section */}
        <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
          {/* Current Password */}
          <div>
            <Label htmlFor="current-password" className="text-sm text-muted-foreground">현재 비밀번호</Label>
            <div className="relative mt-1">
              <Input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="현재 비밀번호 입력"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <Label htmlFor="new-password" className="text-sm text-muted-foreground">새 비밀번호</Label>
            <div className="relative mt-1">
              <Input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="새 비밀번호 입력 (최소 4자)"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {newPassword && newPassword.length < 4 && (
              <p className="text-xs text-destructive mt-1">최소 4자 이상 입력해주세요</p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <Label htmlFor="confirm-password" className="text-sm text-muted-foreground">새 비밀번호 확인</Label>
            <div className="relative mt-1">
              <Input
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="새 비밀번호 다시 입력"
                className={`pr-10 ${confirmPassword && (passwordsMatch ? 'border-green-500' : 'border-destructive')}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {confirmPassword && !passwordsMatch && (
              <p className="text-xs text-destructive mt-1">비밀번호가 일치하지 않습니다</p>
            )}
            {passwordsMatch && (
              <p className="text-xs text-green-600 dark:text-green-400 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                비밀번호가 일치합니다
              </p>
            )}
          </div>

          <Button
            onClick={handleChangePassword}
            disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword || !passwordsMatch}
            variant="outline"
            className="w-full"
          >
            <Key className="w-4 h-4 mr-2" />
            {isChangingPassword ? "변경 중..." : "비밀번호 저장"}
          </Button>
        </div>

        {/* Handover & Domain Info Alert */}
        <Alert className="bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
          <Info className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-700 dark:text-amber-400 text-sm space-y-2" style={{ wordBreak: 'keep-all' }}>
            <p><strong>🔑 인수인계 주의사항</strong></p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>비밀번호 변경 후 새 담당자에게 변경된 정보를 전달하세요.</li>
              <li>관리자 권한 양도는 '보안' 탭에서 진행할 수 있습니다.</li>
            </ul>
          </AlertDescription>
        </Alert>

      </CardContent>
    </Card>
  );
};

export default AdminAccountCard;