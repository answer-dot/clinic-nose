import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Shield, Calendar } from "lucide-react";

interface AdultVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
}

/**
 * 성인 인증 모달 (상품 조회/장바구니용)
 * 
 * 중요: 이 인증은 생년월일 기반 연령 확인입니다.
 * 결제 완료와는 완전히 별개의 프로세스입니다.
 * - 결제 성공 ≠ 성인인증 자동 완료
 * - 성인인증은 sessionStorage에 저장되며 세션 종료 시 초기화됨
 */
const AdultVerificationModal = ({ isOpen, onClose, onVerified }: AdultVerificationModalProps) => {
  const [birthYear, setBirthYear] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [error, setError] = useState("");

  const handleVerify = () => {
    setError("");

    const year = parseInt(birthYear);
    const month = parseInt(birthMonth);
    const day = parseInt(birthDay);

    if (!year || !month || !day || birthYear.length !== 4) {
      setError("올바른 생년월일을 입력해주세요.");
      return;
    }

    if (month < 1 || month > 12 || day < 1 || day > 31) {
      setError("올바른 생년월일을 입력해주세요.");
      return;
    }

    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 19) {
      setError("만 19세 이상만 구매 가능한 상품입니다.");
      return;
    }

    // Store age verification in session storage
    // 중요: 이것은 연령 확인이며, 결제 완료와는 무관합니다
    sessionStorage.setItem("adult_age_verified", "true");
    sessionStorage.setItem("adult_age_verified_at", new Date().toISOString());
    // Legacy key for backward compatibility
    sessionStorage.setItem("adult_verified", "true");
    sessionStorage.setItem("adult_verified_at", new Date().toISOString());
    
    onVerified();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[calc(100%-40px)] sm:max-w-md mx-auto rounded-2xl shadow-2xl z-[70] p-0 overflow-hidden">
        {/* 상단 헤더 - 부드러운 디자인 */}
        <div className="bg-gradient-to-br from-gray-600 to-gray-700 py-8 px-6">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-4 shadow-lg">
              <Shield className="w-10 h-10 text-white" />
            </div>
            <DialogHeader className="text-center space-y-1">
              <DialogTitle className="text-2xl font-bold text-white tracking-tight">
                성인인증 시스템
              </DialogTitle>
              <DialogDescription className="text-gray-200 text-base font-medium">
                서비스 준비 중
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        {/* 본문 영역 - 중앙 정렬 */}
        <div className="flex flex-col items-center text-center px-6 py-6 space-y-5">
          {/* 개발 모드 안내 */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-full">
            <span className="text-sm text-blue-600 dark:text-blue-400 font-medium">
              🚧 개발 전용 - 추후 API 연동 필요
            </span>
          </div>

          {/* 안내 문구 */}
          <div className="space-y-2">
            <p className="text-foreground font-medium text-base">
              본 상품은 성인 인증이 필요한 상품입니다.
            </p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              현재 테스트 모드로 운영 중입니다.<br/>
              정식 오픈 시 본인인증 API가 연동될 예정입니다.
            </p>
          </div>

          {/* Age 19+ Badge - 중앙 정렬 */}
          <div className="inline-flex items-center gap-3 px-5 py-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm">
            <div className="w-12 h-12 bg-gradient-to-br from-gray-500 to-gray-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md">
              19
            </div>
            <span className="text-base text-gray-600 dark:text-gray-400 font-medium">
              만 19세 이상 이용 가능
            </span>
          </div>

          {/* Birth Date Input - 테스트용 */}
          <div className="w-full space-y-2">
            <Label className="flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground">
              <Calendar className="w-4 h-4" />
              생년월일 입력 (테스트용)
            </Label>
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="YYYY"
                maxLength={4}
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ""))}
                className="text-center"
              />
              <Input
                type="text"
                placeholder="MM"
                maxLength={2}
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value.replace(/\D/g, ""))}
                className="text-center"
              />
              <Input
                type="text"
                placeholder="DD"
                maxLength={2}
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value.replace(/\D/g, ""))}
                className="text-center"
              />
            </div>
            {error && (
              <p className="text-sm text-red-600 font-medium">{error}</p>
            )}
          </div>

          {/* Notice */}
          <div className="w-full p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
            <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
              💡 테스트 환경에서는 만 19세 이상 생년월일 입력 시 바로 통과됩니다.
            </p>
          </div>

          {/* 버튼 영역 - 동일 너비로 나란히 */}
          <div className="flex gap-3 w-full pt-2">
            <Button 
              variant="outline" 
              onClick={onClose} 
              className="flex-1 h-12 text-base rounded-xl"
            >
              취소
            </Button>
            <Button 
              onClick={handleVerify} 
              className="flex-1 h-12 text-base rounded-xl bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 shadow-lg"
            >
              <Shield className="w-5 h-5 mr-2" />
              확인하기
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdultVerificationModal;
