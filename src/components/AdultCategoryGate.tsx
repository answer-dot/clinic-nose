import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertTriangle, Shield, Calendar, ArrowLeft, X } from "lucide-react";

interface AdultCategoryGateProps {
  onVerified: () => void;
}

/**
 * 성인 카테고리 게이트 (카테고리 접근용)
 * 
 * 중요: 이 인증은 생년월일 기반 연령 확인입니다.
 * 결제 완료와는 완전히 별개의 프로세스입니다.
 * - 결제 성공 ≠ 성인인증 자동 완료
 * - 성인인증은 sessionStorage에 저장되며 세션 종료 시 초기화됨
 */
const AdultCategoryGate = ({ onVerified }: AdultCategoryGateProps) => {
  const navigate = useNavigate();
  const [birthYear, setBirthYear] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  // Prevent background scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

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
      setError("만 19세 이상만 접근 가능한 카테고리입니다.");
      return;
    }

    if (!confirmed) {
      setError("성인 인증 동의에 체크해주세요.");
      return;
    }

    // Store category verification in session storage
    // 중요: 이것은 연령 확인이며, 결제 완료와는 무관합니다
    sessionStorage.setItem("adult_category_verified", "true");
    sessionStorage.setItem("adult_category_verified_at", new Date().toISOString());
    // Also set age verified for product access
    sessionStorage.setItem("adult_age_verified", "true");
    sessionStorage.setItem("adult_verified", "true");
    
    onVerified();
  };

  const handleGoBack = () => {
    navigate("/");
  };

  return (
    <div className="absolute inset-0 z-[70] bg-background/80 backdrop-blur-sm flex items-center justify-center">
      {/* Centered Modal Container - 90% width (5% margins each side) */}
      <div className="relative w-[90%] max-h-[85vh] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col mx-auto">
        {/* X 닫기 버튼 - 우측 상단 */}
        <button
          onClick={handleGoBack}
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center transition-colors"
          aria-label="닫기"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        {/* Header */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 p-5 text-white text-center flex-shrink-0">
          <div className="mx-auto w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-3">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold mb-1">청소년 유해매체물</h1>
          <p className="text-white/90 text-sm">성인 인증이 필요한 페이지입니다</p>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          {/* Legal Notice - Primary */}
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border-2 border-red-200 dark:border-red-800 rounded-xl">
            <p className="text-center font-bold text-red-700 dark:text-red-400 leading-relaxed text-sm">
              본 정보는 청소년 유해매체물로서<br />
              <span className="text-base">19세 미만 청소년은 이용할 수 없습니다.</span>
            </p>
          </div>

          {/* Age 19+ Badge */}
          <div className="flex justify-center">
            <div className="flex items-center gap-3 px-4 py-2.5 bg-muted rounded-xl">
              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-white font-bold text-base shadow-lg">
                19
              </div>
              <div className="text-left">
                <p className="font-bold text-foreground text-sm">19세 미만 판매금지</p>
                <p className="text-xs text-muted-foreground">청소년보호법 준수</p>
              </div>
            </div>
          </div>

          {/* Birth Date Input - Full Width */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-semibold">
              <Calendar className="w-4 h-4" />
              생년월일을 입력해주세요
            </Label>
            <div className="flex gap-2 w-full">
              <div className="flex-1">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="YYYY"
                  maxLength={4}
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ""))}
                  className="w-full text-center text-base font-medium h-12"
                />
                <p className="text-xs text-muted-foreground text-center mt-1">년</p>
              </div>
              <div className="flex-1">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="MM"
                  maxLength={2}
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value.replace(/\D/g, ""))}
                  className="w-full text-center text-base font-medium h-12"
                />
                <p className="text-xs text-muted-foreground text-center mt-1">월</p>
              </div>
              <div className="flex-1">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="DD"
                  maxLength={2}
                  value={birthDay}
                  onChange={(e) => setBirthDay(e.target.value.replace(/\D/g, ""))}
                  className="w-full text-center text-base font-medium h-12"
                />
                <p className="text-xs text-muted-foreground text-center mt-1">일</p>
              </div>
            </div>
          </div>

          {/* Confirmation Checkbox */}
          <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-xl border border-border">
            <Checkbox 
              id="adult-confirm" 
              checked={confirmed}
              onCheckedChange={(checked) => setConfirmed(checked === true)}
              className="mt-0.5"
            />
            <Label 
              htmlFor="adult-confirm" 
              className="text-sm leading-relaxed cursor-pointer"
            >
              본인은 만 19세 이상이며, 성인 인증에 동의합니다.
            </Label>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-2.5 bg-red-100 dark:bg-red-950/50 border border-red-300 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400 font-medium text-center">{error}</p>
            </div>
          )}

          {/* Legal Notice - Secondary */}
          <div className="p-2.5 bg-muted rounded-lg">
            <p className="text-[11px] text-muted-foreground leading-relaxed text-center">
              ※ 청소년보호법 제2조 제1호에 의거, 만 19세 미만인 사람은 청소년에 해당하며, 
              청소년 유해매체물의 구매 및 열람이 제한됩니다.
            </p>
          </div>

          {/* Action Buttons - Full Width */}
          <div className="flex gap-3 pt-2 pb-2">
            <Button 
              variant="outline" 
              onClick={handleGoBack} 
              className="flex-1 w-full h-12"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              돌아가기
            </Button>
            <Button 
              onClick={handleVerify} 
              className="flex-1 w-full h-12 bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              <Shield className="w-4 h-4 mr-2" />
              성인 인증하기
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdultCategoryGate;
