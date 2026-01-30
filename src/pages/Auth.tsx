import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Lock, Eye, EyeOff, User, Phone, ChevronDown, ChevronUp, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { supabase } from "@/integrations/supabase/client";
import { 
  PRIVACY_POLICY_TEMPLATE, 
  TERMS_OF_SERVICE_TEMPLATE, 
  THIRD_PARTY_CONSENT_TEMPLATE,
  MARKETING_CONSENT_TEMPLATE,
  processTemplate 
} from "@/utils/legalTemplates";

// Korean phone number regex: 010-0000-0000 format (mid and last must be 4 digits)
const PHONE_REGEX = /^01[0-9]-\d{4}-\d{4}$/;

// Email format regex: must contain @ and . with proper structure
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Password strength regex: at least 8 chars, must include letter, number, and special character
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

const Auth = () => {
  const navigate = useNavigate();
  const { signIn, signUp, signInWithGoogle, invalidateCoupons } = useAuth();
  const { toast } = useToast();
  const { data: settings } = useSiteSettings();
  
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [phonePrefix, setPhonePrefix] = useState("010");
  const [phoneMid, setPhoneMid] = useState("");
  const [phoneLast, setPhoneLast] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Validation states
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailFormatError, setEmailFormatError] = useState<string | null>(null);
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [isPhoneValid, setIsPhoneValid] = useState(false);
  const [isEmailValid, setIsEmailValid] = useState(false);

  // Check phone format validity
  const fullPhone = `${phonePrefix}-${phoneMid}-${phoneLast}`;
  const isPhoneFormatValid = phoneMid.length === 4 && phoneLast.length === 4 && PHONE_REGEX.test(fullPhone);
  const isEmailFormatValid = EMAIL_REGEX.test(email);
  
  // Password strength validation
  const isPasswordStrong = PASSWORD_REGEX.test(password);
  const showPasswordError = !isLogin && password.length > 0 && !isPasswordStrong;

  // Check phone duplicate
  const checkPhoneDuplicate = useCallback(async (phone: string) => {
    if (!PHONE_REGEX.test(phone)) return;
    
    setIsCheckingPhone(true);
    setPhoneError(null);
    setIsPhoneValid(false);
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("phone", phone)
        .maybeSingle();
      
      if (error) throw error;
      
      if (data) {
        setPhoneError("이미 사용 중인 번호입니다.");
        setIsPhoneValid(false);
      } else {
        setPhoneError(null);
        setIsPhoneValid(true);
      }
    } catch (error) {
      console.error("Phone check error:", error);
    } finally {
      setIsCheckingPhone(false);
    }
  }, []);

  // Check email duplicate
  const checkEmailDuplicate = useCallback(async (emailToCheck: string) => {
    if (!emailToCheck || !EMAIL_REGEX.test(emailToCheck)) return;
    
    setIsCheckingEmail(true);
    setEmailError(null);
    setIsEmailValid(false);
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", emailToCheck)
        .maybeSingle();
      
      if (error) throw error;
      
      if (data) {
        setEmailError("이미 가입된 계정입니다. 로그인을 시도하세요.");
        setIsEmailValid(false);
      } else {
        setEmailError(null);
        setIsEmailValid(true);
      }
    } catch (error) {
      console.error("Email check error:", error);
    } finally {
      setIsCheckingEmail(false);
    }
  }, []);

  // Debounce phone check
  useEffect(() => {
    if (isLogin) return;
    if (!isPhoneFormatValid) {
      setPhoneError(null);
      setIsPhoneValid(false);
      return;
    }
    
    const timer = setTimeout(() => {
      checkPhoneDuplicate(fullPhone);
    }, 500);
    
    return () => clearTimeout(timer);
  }, [fullPhone, isPhoneFormatValid, checkPhoneDuplicate, isLogin]);

  // Email format validation
  useEffect(() => {
    if (isLogin) {
      setEmailFormatError(null);
      return;
    }
    if (!email) {
      setEmailFormatError(null);
      setEmailError(null);
      setIsEmailValid(false);
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      setEmailFormatError("유효한 이메일 형식이 아닙니다. (예: example@email.com)");
      setEmailError(null);
      setIsEmailValid(false);
      return;
    }
    setEmailFormatError(null);
  }, [email, isLogin]);

  // Debounce email check (signup only, after format is valid)
  useEffect(() => {
    if (isLogin) return;
    if (!email || !EMAIL_REGEX.test(email)) {
      setEmailError(null);
      setIsEmailValid(false);
      return;
    }
    
    const timer = setTimeout(() => {
      checkEmailDuplicate(email);
    }, 500);
    
    return () => clearTimeout(timer);
  }, [email, checkEmailDuplicate, isLogin]);

  // Reset validation when switching modes
  useEffect(() => {
    setPhoneError(null);
    setEmailError(null);
    setEmailFormatError(null);
    setIsPhoneValid(false);
    setIsEmailValid(false);
  }, [isLogin]);

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        toast({
          title: "오류",
          description: error.message || "Google 로그인에 실패했습니다.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "오류",
        description: "Google 로그인에 실패했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Agreement states
  const [agreeAll, setAgreeAll] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeThirdParty, setAgreeThirdParty] = useState(false);
  const [agreeSms, setAgreeSms] = useState(false);
  const [agreeAge, setAgreeAge] = useState(false); // 만 14세 이상 동의

  // Accordion states
  const [openTerms, setOpenTerms] = useState(false);
  const [openPrivacy, setOpenPrivacy] = useState(false);
  const [openThirdParty, setOpenThirdParty] = useState(false);
  const [openSms, setOpenSms] = useState(false);

  // Handle "Agree All" checkbox
  useEffect(() => {
    if (agreeAll) {
      setAgreeTerms(true);
      setAgreePrivacy(true);
      setAgreeThirdParty(true);
      setAgreeSms(true);
      setAgreeAge(true);
    }
  }, [agreeAll]);

  // Update "Agree All" when individual checkboxes change
  useEffect(() => {
    if (agreeTerms && agreePrivacy && agreeThirdParty && agreeSms && agreeAge) {
      setAgreeAll(true);
    } else {
      setAgreeAll(false);
    }
  }, [agreeTerms, agreePrivacy, agreeThirdParty, agreeSms, agreeAge]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!isLogin) {
      // Validate email format first
      if (!isEmailFormatValid) {
        toast({
          title: "오류",
          description: "유효한 이메일 형식이 아닙니다. (예: example@email.com)",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Validate phone format
      if (!isPhoneFormatValid) {
        toast({
          title: "오류",
          description: "휴대폰 번호를 올바른 형식으로 입력해주세요. (예: 010-0000-0000)",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Check phone duplicate
      if (phoneError) {
        toast({
          title: "오류",
          description: phoneError,
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Check email duplicate
      if (emailError) {
        toast({
          title: "오류",
          description: "이미 가입된 계정입니다. 로그인을 시도하세요.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Validate password strength
      if (!isPasswordStrong) {
        toast({
          title: "오류",
          description: "비밀번호는 영문, 숫자, 특수문자 조합 8자 이상이어야 합니다.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        toast({
          title: "오류",
          description: "비밀번호가 일치하지 않습니다.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (!agreeAge) {
        toast({
          title: "오류",
          description: "만 14세 이상 이용자 확인에 동의해주세요.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (!agreeTerms || !agreePrivacy || !agreeThirdParty) {
        toast({
          title: "오류",
          description: "필수 약관에 모두 동의해주세요.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
    }

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) throw error;
        toast({
          title: "로그인 성공",
          description: "환영합니다!",
        });
        navigate("/profile");
      } else {
        const phone = `${phonePrefix}-${phoneMid}-${phoneLast}`;
        const { error, userId } = await signUp(email, password, { name, phone });
        if (error) throw error;
        
        // ★★★ 강제 쿠폰 발급: 회원가입 성공 직후 즉시 실행 ★★★
        if (userId) {
          console.log("[Auth.tsx] 회원가입 성공! 쿠폰 강제 발급 시작 - userId:", userId);
          const { issueWelcomeCouponDirect, fetchCouponSettings } = await import("@/contexts/AuthContext");
          const result = await issueWelcomeCouponDirect(userId);
          console.log("[Auth.tsx] 쿠폰 발급 결과:", result);
          
          // 쿠폰 쿼리 즉시 무효화
          invalidateCoupons();
        }
        
        toast({
          title: "회원가입 완료",
          description: "환영합니다! 신규 가입 쿠폰이 지급되었습니다.",
        });
        navigate("/profile");
      }
    } catch (error: any) {
      // 한글화된 에러 메시지 처리
      const errorMessage = error.message || "";
      
      if (errorMessage.includes("already registered") || errorMessage.includes("User already registered")) {
        toast({
          title: "이미 가입된 이메일",
          description: "이미 가입된 이메일입니다. 로그인을 시도해주세요.",
          variant: "destructive",
        });
      } else if (errorMessage.includes("Invalid login credentials") || errorMessage.includes("invalid_credentials")) {
        toast({
          title: "로그인 실패",
          description: "이메일 또는 비밀번호가 올바르지 않습니다.",
          variant: "destructive",
        });
      } else if (errorMessage.includes("Email not confirmed")) {
        toast({
          title: "이메일 인증 필요",
          description: "이메일 인증을 완료해주세요. 메일함을 확인하세요.",
          variant: "destructive",
        });
      } else if (errorMessage.includes("Password should be at least")) {
        toast({
          title: "비밀번호 오류",
          description: "비밀번호는 최소 6자 이상이어야 합니다.",
          variant: "destructive",
        });
      } else if (errorMessage.includes("Unable to validate email address") || errorMessage.includes("invalid email")) {
        toast({
          title: "이메일 형식 오류",
          description: "올바른 이메일 형식을 입력해주세요.",
          variant: "destructive",
        });
      } else if (errorMessage.includes("rate limit") || errorMessage.includes("too many requests")) {
        toast({
          title: "요청 제한",
          description: "너무 많은 요청이 있었습니다. 잠시 후 다시 시도해주세요.",
          variant: "destructive",
        });
      } else if (errorMessage.includes("network") || errorMessage.includes("fetch")) {
        toast({
          title: "네트워크 오류",
          description: "인터넷 연결을 확인해주세요.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "오류 발생",
          description: "문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 법적 약관 템플릿 - 사이트 설정과 연동하여 즉시 표시
  const templateVariables = useMemo(() => ({
    site_name: settings?.site_name || "JP직구",
    company_name: settings?.company_name || "[상호명]",
    ceo_name: settings?.ceo_name || "[대표자명]",
    business_number: settings?.business_number || "[사업자등록번호]",
    ecommerce_number: settings?.ecommerce_number || "[통신판매업신고번호]",
    address: settings?.address || "[주소]",
    support_email: settings?.support_email || "[이메일]",
    support_phone: settings?.support_phone || "[전화번호]",
    privacy_officer: settings?.privacy_officer || "[개인정보관리책임자]",
  }), [settings]);

  // 약관 내용 - DB 로딩 없이 즉시 표시
  const termsContent = useMemo(() => 
    processTemplate(TERMS_OF_SERVICE_TEMPLATE, templateVariables), 
    [templateVariables]
  );
  
  const privacyContent = useMemo(() => 
    processTemplate(PRIVACY_POLICY_TEMPLATE, templateVariables), 
    [templateVariables]
  );
  
  const thirdPartyContent = useMemo(() => 
    processTemplate(THIRD_PARTY_CONSENT_TEMPLATE, templateVariables), 
    [templateVariables]
  );
  
  const smsContent = useMemo(() => 
    processTemplate(MARKETING_CONSENT_TEMPLATE, templateVariables), 
    [templateVariables]
  );

  return (
    <div className="min-h-full flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 flex-shrink-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">{isLogin ? "로그인" : "회원가입"}</h1>
        </div>
      </header>

      <main className="flex-1 p-6">
        {/* Logo */}
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-foreground tracking-tight">
            <span className="text-primary">{(settings?.site_name || "JP직구").slice(0, 2)}</span>{(settings?.site_name || "JP직구").slice(2)}
          </h2>
          <p className="text-muted-foreground text-sm mt-2">
            {settings?.site_slogan || "일본 정품 해외직구 No.1"}
          </p>
        </div>

        {/* Social Login Buttons */}
        <div className="max-w-sm mx-auto space-y-3 mb-6">
          {/* Google 로그인 */}
          <button
            type="button"
            className="w-full h-12 rounded-lg flex items-center justify-center gap-2 font-medium transition-opacity hover:opacity-90 border border-border bg-white text-foreground disabled:opacity-50"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading}
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            {isGoogleLoading ? "로그인 중..." : `Google ${isLogin ? "로그인" : "회원가입"}`}
          </button>
          
          {/* 카카오 (점검 중) */}
          <button
            type="button"
            className="w-full h-12 rounded-lg flex items-center justify-center gap-2 font-medium transition-opacity opacity-50 cursor-not-allowed"
            style={{ backgroundColor: "#FEE500", color: "#000000" }}
            onClick={() => toast({ title: "점검 중", description: "현재 점검 중인 로그인 방식입니다." })}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3C6.477 3 2 6.463 2 10.714c0 2.743 1.824 5.145 4.567 6.486-.145.523-.937 3.374-.97 3.592 0 0-.02.168.089.234.108.066.236.025.236.025.314-.044 3.636-2.378 4.222-2.782.606.088 1.232.134 1.856.134 5.523 0 10-3.463 10-7.689C22 6.463 17.523 3 12 3"/>
            </svg>
            카카오 (점검 중)
          </button>
          
          {/* 네이버 (점검 중) */}
          <button
            type="button"
            className="w-full h-12 rounded-lg flex items-center justify-center gap-2 font-medium transition-opacity opacity-50 cursor-not-allowed"
            style={{ backgroundColor: "#03C75A", color: "#FFFFFF" }}
            onClick={() => toast({ title: "점검 중", description: "현재 점검 중인 로그인 방식입니다." })}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M16.273 12.845L7.376 0H0v24h7.727V11.155L16.624 24H24V0h-7.727z"/>
            </svg>
            네이버 (점검 중)
          </button>
        </div>

        {/* Divider */}
        <div className="max-w-sm mx-auto flex items-center gap-4 mb-6">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground">또는</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 max-w-sm mx-auto">
          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm font-medium">
              이메일 <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="example@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`pl-10 pr-10 ${!isLogin && (emailError || emailFormatError) ? "border-red-500 focus-visible:ring-red-500" : ""} ${!isLogin && isEmailValid && !emailFormatError ? "border-green-500 focus-visible:ring-green-500" : ""}`}
                required
              />
              {!isLogin && isCheckingEmail && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {!isLogin && !isCheckingEmail && isEmailValid && !emailFormatError && (
                <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
              )}
              {!isLogin && !isCheckingEmail && (emailError || emailFormatError) && (
                <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500" />
              )}
            </div>
            {!isLogin && emailFormatError ? (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {emailFormatError}
              </p>
            ) : !isLogin && emailError ? (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {emailError}
              </p>
            ) : !isLogin && isEmailValid ? (
              <p className="text-xs text-green-500 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                사용 가능한 이메일입니다.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">유효한 이메일 주소를 입력해주세요. (@, . 포함)</p>
            )}
          </div>

          {/* Name (signup only) */}
          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-sm font-medium">
                이름 <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="name"
                  type="text"
                  placeholder="홍길동"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
              <p className="text-xs text-muted-foreground">실명을 입력해주세요. (배송 시 필요)</p>
            </div>
          )}

          {/* Phone (signup only) */}
          {!isLogin && (
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">
                휴대전화 <span className="text-red-500">*</span>
              </Label>
              <div className="flex items-center gap-2">
                <Select value={phonePrefix} onValueChange={setPhonePrefix}>
                  <SelectTrigger className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="010">010</SelectItem>
                    <SelectItem value="011">011</SelectItem>
                    <SelectItem value="016">016</SelectItem>
                    <SelectItem value="017">017</SelectItem>
                    <SelectItem value="018">018</SelectItem>
                    <SelectItem value="019">019</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-muted-foreground">-</span>
                <Input
                  type="tel"
                  placeholder="0000"
                  value={phoneMid}
                  onChange={(e) => setPhoneMid(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className={`flex-1 ${phoneError ? "border-red-500" : ""} ${isPhoneValid ? "border-green-500" : ""}`}
                  maxLength={4}
                  required
                />
                <span className="text-muted-foreground">-</span>
                <Input
                  type="tel"
                  placeholder="0000"
                  value={phoneLast}
                  onChange={(e) => setPhoneLast(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className={`flex-1 ${phoneError ? "border-red-500" : ""} ${isPhoneValid ? "border-green-500" : ""}`}
                  maxLength={4}
                  required
                />
                {isCheckingPhone && (
                  <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                )}
                {!isCheckingPhone && isPhoneValid && (
                  <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                )}
                {!isCheckingPhone && phoneError && (
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                )}
              </div>
              {phoneError ? (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {phoneError}
                </p>
              ) : isPhoneValid ? (
                <p className="text-xs text-green-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  사용 가능한 번호입니다.
                </p>
              ) : !isPhoneFormatValid && (phoneMid.length > 0 || phoneLast.length > 0) ? (
                <p className="text-xs text-amber-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  각 칸에 4자리 숫자를 입력해주세요.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">배송 및 주문 안내 시 사용됩니다.</p>
              )}
            </div>
          )}

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-sm font-medium">
              비밀번호 <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`pl-10 pr-10 ${showPasswordError ? "border-red-500 focus-visible:ring-red-500" : ""} ${!isLogin && isPasswordStrong ? "border-green-500 focus-visible:ring-green-500" : ""}`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {!isLogin && showPasswordError ? (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                비밀번호는 영문, 숫자, 특수문자 조합 8자 이상이어야 합니다.
              </p>
            ) : !isLogin && isPasswordStrong ? (
              <p className="text-xs text-green-500 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                사용 가능한 비밀번호입니다.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">영문, 숫자, 특수문자 조합 8자 이상</p>
            )}
          </div>

          {/* Confirm Password (signup only) */}
          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-sm font-medium">
                비밀번호 확인 <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
              <p className="text-xs text-muted-foreground">비밀번호를 다시 입력해주세요.</p>
            </div>
          )}

          {/* Terms Agreement Section (signup only) */}
          {!isLogin && (
            <div className="space-y-3 pt-4 border-t border-border">
              <h3 className="font-medium text-sm">약관 동의</h3>
              
              {/* Agree All */}
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <Checkbox
                  id="agreeAll"
                  checked={agreeAll}
                  onCheckedChange={(checked) => {
                    const isChecked = checked === true;
                    setAgreeAll(isChecked);
                    if (!isChecked) {
                      setAgreeTerms(false);
                      setAgreePrivacy(false);
                      setAgreeThirdParty(false);
                      setAgreeSms(false);
                      setAgreeAge(false);
                    }
                  }}
                />
                <Label htmlFor="agreeAll" className="font-medium cursor-pointer">
                  전체 동의합니다
                </Label>
              </div>

              {/* Age Verification - 만 14세 이상 (필수) */}
              <div className="flex items-center gap-3 p-3 border border-primary/30 bg-primary/5 rounded-lg">
                <Checkbox
                  id="agreeAge"
                  checked={agreeAge}
                  onCheckedChange={(checked) => setAgreeAge(checked === true)}
                />
                <Label htmlFor="agreeAge" className="cursor-pointer text-sm font-medium">
                  만 14세 이상 이용자입니다 <span className="text-red-500">(필수)</span>
                </Label>
              </div>

              {/* Terms of Service */}
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="agreeTerms"
                      checked={agreeTerms}
                      onCheckedChange={(checked) => setAgreeTerms(checked === true)}
                    />
                    <Label htmlFor="agreeTerms" className="cursor-pointer text-sm">
                      이용약관 동의 <span className="text-red-500">(필수)</span>
                    </Label>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenTerms(!openTerms)}
                    className="p-1 hover:bg-muted rounded"
                  >
                    {openTerms ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
                {openTerms && (
                  <ScrollArea className="h-40 border-t border-border bg-muted/30">
                    <div className="p-3 text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {termsContent}
                    </div>
                  </ScrollArea>
                )}
              </div>

              {/* Privacy Policy */}
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="agreePrivacy"
                      checked={agreePrivacy}
                      onCheckedChange={(checked) => setAgreePrivacy(checked === true)}
                    />
                    <Label htmlFor="agreePrivacy" className="cursor-pointer text-sm">
                      개인정보처리방침 동의 <span className="text-red-500">(필수)</span>
                    </Label>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenPrivacy(!openPrivacy)}
                    className="p-1 hover:bg-muted rounded"
                  >
                    {openPrivacy ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
                {openPrivacy && (
                  <ScrollArea className="h-40 border-t border-border bg-muted/30">
                    <div className="p-3 text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {privacyContent}
                    </div>
                  </ScrollArea>
                )}
              </div>

              {/* Third Party Consent */}
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="agreeThirdParty"
                      checked={agreeThirdParty}
                      onCheckedChange={(checked) => setAgreeThirdParty(checked === true)}
                    />
                    <Label htmlFor="agreeThirdParty" className="cursor-pointer text-sm">
                      개인정보 제3자 제공 동의 <span className="text-red-500">(필수)</span>
                    </Label>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenThirdParty(!openThirdParty)}
                    className="p-1 hover:bg-muted rounded"
                  >
                    {openThirdParty ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
                {openThirdParty && (
                  <ScrollArea className="h-40 border-t border-border bg-muted/30">
                    <div className="p-3 text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {thirdPartyContent}
                    </div>
                  </ScrollArea>
                )}
              </div>

              {/* SMS Consent (Optional) */}
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="agreeSms"
                      checked={agreeSms}
                      onCheckedChange={(checked) => setAgreeSms(checked === true)}
                    />
                    <Label htmlFor="agreeSms" className="cursor-pointer text-sm">
                      SMS/마케팅 정보 수신 동의 <span className="text-muted-foreground">(선택)</span>
                    </Label>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenSms(!openSms)}
                    className="p-1 hover:bg-muted rounded"
                  >
                    {openSms ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
                {openSms && (
                  <ScrollArea className="h-40 border-t border-border bg-muted/30">
                    <div className="p-3 text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {smsContent}
                    </div>
                  </ScrollArea>
                )}
              </div>
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full h-12 text-base font-medium" 
            disabled={
              isLoading || 
              isCheckingEmail || 
              isCheckingPhone ||
              (!isLogin && (!!emailError || !!phoneError || !isPhoneFormatValid || !isPasswordStrong))
            }
          >
            {isLoading ? "처리 중..." : isLogin ? "로그인" : "회원가입"}
          </Button>
        </form>

        {/* Toggle */}
        <div className="text-center mt-6">
          <p className="text-sm text-muted-foreground">
            {isLogin ? "계정이 없으신가요?" : "이미 계정이 있으신가요?"}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="ml-2 text-primary font-medium hover:underline"
            >
              {isLogin ? "회원가입" : "로그인"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Auth;
