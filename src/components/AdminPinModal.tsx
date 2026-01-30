import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AdminPinModalProps {
  isOpen: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

const PIN_SESSION_KEY = "admin_pin_verified";
const PIN_SESSION_EXPIRY = 60 * 60 * 1000; // 1시간

export function AdminPinModal({ isOpen, onSuccess, onCancel }: AdminPinModalProps) {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // 모달 열릴 때 첫 번째 입력에 포커스
  useEffect(() => {
    if (isOpen) {
      setPin(["", "", "", ""]);
      setError("");
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [isOpen]);

  const handlePinChange = (index: number, value: string) => {
    // 숫자만 허용
    if (!/^\d*$/.test(value)) return;

    const newPin = [...pin];
    newPin[index] = value.slice(-1); // 마지막 숫자만
    setPin(newPin);
    setError("");

    // 자동 다음 칸 이동
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    // 4자리 완성 시 자동 검증
    if (newPin.every((p) => p !== "") && newPin.join("").length === 4) {
      verifyPin(newPin.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const verifyPin = async (pinCode: string) => {
    if (attempts >= 5) {
      setError("시도 횟수 초과. 잠시 후 다시 시도해주세요.");
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      // Edge Function을 통해 PIN 검증 (RLS 우회)
      const { data, error } = await supabase.functions.invoke("verify-pin", {
        body: { pin: pinCode },
      });

      if (error) throw error;

      if (data?.success) {
        // PIN 세션 저장
        localStorage.setItem(
          PIN_SESSION_KEY,
          JSON.stringify({
            verified: true,
            expiry: Date.now() + PIN_SESSION_EXPIRY,
          })
        );
        onSuccess();
      } else {
        setAttempts((prev) => prev + 1);
        setError(`PIN이 올바르지 않습니다. (${5 - attempts - 1}회 남음)`);
        setPin(["", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch (err: any) {
      console.error("PIN verification error:", err);
      setAttempts((prev) => prev + 1);
      setError(`PIN이 올바르지 않습니다. (${5 - attempts - 1}회 남음)`);
      setPin(["", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-[360px] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <DialogTitle className="text-xl">관리자 PIN 인증</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            4자리 PIN 번호를 입력하세요
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-5">
          {/* PIN 입력 필드 */}
          <div className="flex justify-center gap-3">
            {pin.map((digit, index) => (
              <Input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="password"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handlePinChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                disabled={isVerifying || attempts >= 5}
                className="w-14 h-14 text-center text-2xl font-bold border-2 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            ))}
          </div>

          {/* 에러 메시지 */}
          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-center">
              <p className="text-destructive text-sm">{error}</p>
            </div>
          )}

          {/* 로딩 인디케이터 */}
          {isVerifying && (
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">확인 중...</span>
            </div>
          )}

          {/* 버튼 영역 */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={onCancel}
              className="flex-1 h-11"
              disabled={isVerifying}
            >
              취소
            </Button>
            <Button
              onClick={() => verifyPin(pin.join(""))}
              disabled={pin.some((p) => !p) || isVerifying || attempts >= 5}
              className="flex-1 h-11"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  확인 중
                </>
              ) : (
                "확인"
              )}
            </Button>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            기본 PIN: 0000 (설정에서 변경 가능)
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// PIN 세션 확인 유틸리티
export function checkPinSession(): boolean {
  const session = localStorage.getItem(PIN_SESSION_KEY);
  if (session) {
    const { verified, expiry } = JSON.parse(session);
    if (verified && expiry > Date.now()) {
      return true;
    }
    localStorage.removeItem(PIN_SESSION_KEY);
  }
  return false;
}

// PIN 세션 클리어
export function clearPinSession(): void {
  localStorage.removeItem(PIN_SESSION_KEY);
}
