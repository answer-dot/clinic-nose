import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Building2, FileText, Database, RefreshCw, Save, AlertCircle, Coins, Download, HardDrive, Crown, Shield, Mail, Info, Landmark, Truck, UserCheck, Lock, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import PremiumFeaturesSection from "@/components/admin/PremiumFeaturesSection";
import AdminAccountCard from "@/components/admin/AdminAccountCard";
import { toast } from "sonner";
import { useSiteSettings, useUpdateSiteSettings, getBackupData, SiteSettings } from "@/hooks/useSiteSettings";
import { useBankAccount, useUpdateBankAccount, BankAccountInfo } from "@/hooks/useBankAccount";
import { useShippingSettings, useUpdateShippingSettings, ShippingSettings } from "@/hooks/useShippingSettings";
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { usePointSettings } from "@/hooks/useReviews";

const AdminSettings = () => {
  const navigate = useNavigate();
  const { data: settings, isLoading, refetch } = useSiteSettings();
  const { data: pointSettings, refetch: refetchPoints } = usePointSettings();
  const { data: bankAccount } = useBankAccount();
  const { data: shippingSettings, isLoading: isLoadingShipping } = useShippingSettings();
  const updateSettings = useUpdateSiteSettings();
  const updateBankAccount = useUpdateBankAccount();
  const updateShippingSettings = useUpdateShippingSettings();
  
  const [formData, setFormData] = useState<Partial<SiteSettings>>({});
  const [bankFormData, setBankFormData] = useState<BankAccountInfo>({
    bank_name: "",
    bank_account: "",
    bank_holder: "",
  });
  const [shippingFormData, setShippingFormData] = useState<ShippingSettings>({
    base_shipping_fee: 10000,
    free_shipping_threshold: 150000,
    jeju_additional_fee: 5000,
    shipping_enabled: true,
  });
  // isSyncing state removed - 초기 데이터 동기화 기능 삭제됨
  const [textPoints, setTextPoints] = useState("500");
  const [photoPoints, setPhotoPoints] = useState("1500");
  const [isSavingPoints, setIsSavingPoints] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isResettingTestData, setIsResettingTestData] = useState(false);
  
  // Security settings state
  const [emailVerificationEnabled, setEmailVerificationEnabled] = useState(false);
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);
  
  // PIN change state
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [showPinSuccessDialog, setShowPinSuccessDialog] = useState(false);

  // Mouse drag scroll state for tabs
  const tabsListRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [scrollLeftStart, setScrollLeftStart] = useState(0);
  const [hasDragged, setHasDragged] = useState(false);

  const handleTabMouseDown = useCallback((e: React.MouseEvent) => {
    if (!tabsListRef.current) return;
    setIsDragging(true);
    setHasDragged(false);
    setDragStartX(e.pageX - tabsListRef.current.offsetLeft);
    setScrollLeftStart(tabsListRef.current.scrollLeft);
  }, []);

  const handleTabMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !tabsListRef.current) return;
    e.preventDefault();
    const x = e.pageX - tabsListRef.current.offsetLeft;
    const walk = (x - dragStartX) * 1.5;
    if (Math.abs(walk) > 5) {
      setHasDragged(true);
    }
    tabsListRef.current.scrollLeft = scrollLeftStart - walk;
  }, [isDragging, dragStartX, scrollLeftStart]);

  const handleTabMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleTabMouseLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleTabClick = useCallback((e: React.MouseEvent) => {
    if (hasDragged) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, [hasDragged]);
  const [isLoadingSecurity, setIsLoadingSecurity] = useState(true);

  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  useEffect(() => {
    if (pointSettings) {
      setTextPoints(pointSettings.textPoints.toString());
      setPhotoPoints(pointSettings.photoPoints.toString());
    }
  }, [pointSettings]);

  useEffect(() => {
    if (bankAccount) {
      setBankFormData(bankAccount);
    }
  }, [bankAccount]);

  // Load shipping settings
  useEffect(() => {
    if (shippingSettings) {
      setShippingFormData(shippingSettings);
    }
  }, [shippingSettings]);

  // Load security settings
  useEffect(() => {
    const loadSecuritySettings = async () => {
      setIsLoadingSecurity(true);
      try {
        const { data, error } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "email_verification_enabled")
          .maybeSingle();
        
        if (!error && data) {
          setEmailVerificationEnabled(data.value === "true");
        }
      } catch (err) {
        console.error("Failed to load security settings:", err);
      } finally {
        setIsLoadingSecurity(false);
      }
    };
    
    loadSecuritySettings();
  }, []);

  const handleChange = (key: keyof SiteSettings, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleSavePoints = async () => {
    setIsSavingPoints(true);
    try {
      // Save text points
      const { data: existingText } = await supabase
        .from("site_settings")
        .select("id")
        .eq("key", "review_text_points")
        .single();

      if (existingText) {
        await supabase
          .from("site_settings")
          .update({ value: textPoints })
          .eq("key", "review_text_points");
      } else {
        await supabase
          .from("site_settings")
          .insert({ key: "review_text_points", value: textPoints });
      }

      // Save photo points
      const { data: existingPhoto } = await supabase
        .from("site_settings")
        .select("id")
        .eq("key", "review_photo_points")
        .single();

      if (existingPhoto) {
        await supabase
          .from("site_settings")
          .update({ value: photoPoints })
          .eq("key", "review_photo_points");
      } else {
        await supabase
          .from("site_settings")
          .insert({ key: "review_photo_points", value: photoPoints });
      }

      await refetchPoints();
      toast.success("포인트 설정이 저장되었습니다.");
    } catch (error: any) {
      toast.error("저장 실패: " + error.message);
    } finally {
      setIsSavingPoints(false);
    }
  };

  const handleSave = async (keys: (keyof SiteSettings)[]) => {
    const updates: Partial<SiteSettings> = {};
    keys.forEach(key => {
      if (formData[key] !== undefined) {
        updates[key] = formData[key];
      }
    });

    try {
      await updateSettings.mutateAsync(updates);
      toast.success("설정이 저장되었습니다.");
    } catch (error: any) {
      toast.error("저장 실패: " + error.message);
    }
  };

  // Save email verification setting
  const handleSaveEmailVerification = async (enabled: boolean) => {
    setIsSavingSecurity(true);
    try {
      const { data: existing } = await supabase
        .from("site_settings")
        .select("id")
        .eq("key", "email_verification_enabled")
        .maybeSingle();

      if (existing) {
        await supabase
          .from("site_settings")
          .update({ value: enabled ? "true" : "false" })
          .eq("key", "email_verification_enabled");
      } else {
        await supabase
          .from("site_settings")
          .insert({ key: "email_verification_enabled", value: enabled ? "true" : "false" });
      }

      setEmailVerificationEnabled(enabled);
      toast.success(enabled ? "이메일 인증이 활성화되었습니다." : "이메일 인증이 비활성화되었습니다.");
    } catch (error: any) {
      toast.error("설정 저장 실패: " + error.message);
      // Revert on failure
      setEmailVerificationEnabled(!enabled);
    } finally {
      setIsSavingSecurity(false);
    }
  };

  // Handle PIN change
  const handleChangePin = async () => {
    // Validate inputs
    if (!currentPin || !newPin || !confirmPin) {
      toast.error("모든 필드를 입력해주세요");
      return;
    }
    
    if (!/^\d{4}$/.test(newPin)) {
      toast.error("새 PIN은 4자리 숫자여야 합니다");
      return;
    }
    
    if (newPin !== confirmPin) {
      toast.error("새 PIN과 확인 PIN이 일치하지 않습니다");
      return;
    }
    
    if (currentPin === newPin) {
      toast.error("현재 PIN과 새 PIN이 동일합니다");
      return;
    }

    setIsChangingPin(true);
    try {
      const adminSession = localStorage.getItem("admin_session");
      if (!adminSession) {
        throw new Error("관리자 인증이 필요합니다. 다시 로그인해주세요.");
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/change-admin-pin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-session": adminSession,
            "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ currentPin, newPin }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "PIN 변경 실패");
      }

      // Clear form
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      
      // Show success dialog instead of toast
      setShowPinSuccessDialog(true);
    } catch (error: any) {
      toast.error(error.message || "PIN 변경에 실패했습니다");
    } finally {
      setIsChangingPin(false);
    }
  };

  // Export all database tables to JSON
  const handleExportAllData = async () => {
    setIsExporting(true);
    try {
      // Fetch all tables in parallel
      const [
        productsRes,
        categoriesRes,
        keywordsRes,
        bannersRes,
        eventsRes,
        noticesRes,
        faqsRes,
        siteSettingsRes,
        popularCategoriesRes
      ] = await Promise.all([
        supabase.from("products").select("*"),
        supabase.from("categories").select("*"),
        supabase.from("keywords").select("*"),
        supabase.from("banners").select("*"),
        supabase.from("events").select("*"),
        supabase.from("notices").select("*"),
        supabase.from("faqs").select("*"),
        supabase.from("site_settings").select("*"),
        supabase.from("popular_categories").select("*")
      ]);

      const backupData = {
        exported_at: new Date().toISOString(),
        version: "1.0",
        tables: {
          products: productsRes.data || [],
          categories: categoriesRes.data || [],
          keywords: keywordsRes.data || [],
          banners: bannersRes.data || [],
          events: eventsRes.data || [],
          notices: noticesRes.data || [],
          faqs: faqsRes.data || [],
          site_settings: siteSettingsRes.data || [],
          popular_categories: popularCategoriesRes.data || []
        },
        summary: {
          products: productsRes.data?.length || 0,
          categories: categoriesRes.data?.length || 0,
          keywords: keywordsRes.data?.length || 0,
          banners: bannersRes.data?.length || 0,
          events: eventsRes.data?.length || 0,
          notices: noticesRes.data?.length || 0,
          faqs: faqsRes.data?.length || 0,
          site_settings: siteSettingsRes.data?.length || 0,
          popular_categories: popularCategoriesRes.data?.length || 0
        }
      };

      // Create and download JSON file
      const jsonString = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `full-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const totalItems = Object.values(backupData.summary).reduce((a, b) => a + b, 0);
      toast.success(`전체 백업 완료! (${totalItems}개 항목)`);
    } catch (error: any) {
      toast.error("백업 실패: " + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  // Reset all test data (orders, participants, reviews, coupons, etc.)
  // Edge Function 사용으로 RLS 우회하여 모든 데이터 삭제 가능
  const handleResetTestData = async () => {
    setIsResettingTestData(true);
    try {
      // 현재 로그인한 관리자 계정 ID 가져오기
      const { data: { user } } = await supabase.auth.getUser();
      const currentUserId = user?.id;

      // 관리자 세션 가져오기
      const adminSession = localStorage.getItem("admin_session");
      if (!adminSession) {
        throw new Error("관리자 인증이 필요합니다. 다시 로그인해주세요.");
      }

      // Edge Function 호출 (Service Role로 RLS 우회)
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reset-test-data`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-session": adminSession,
            "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ protectUserId: currentUserId }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "삭제 실패");
      }

      console.log("[Reset] 삭제 결과:", result);
      toast.success(`테스트 데이터 초기화 완료! (총 ${result.totalDeleted}건 삭제, 관리자 계정 유지)`);
    } catch (error: any) {
      console.error("Reset error:", error);
      toast.error("초기화 실패: " + error.message);
    } finally {
      setIsResettingTestData(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="space-y-3">
        <h1 className="text-xl md:text-2xl font-bold">설정</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">쇼핑몰 설정을 관리합니다.</p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          연결 실패 시 백업 데이터가 사용됩니다.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="business" className="space-y-4">
        <TabsList 
          ref={tabsListRef}
          className="flex w-full overflow-x-auto scrollbar-hide gap-1 justify-start select-none"
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          onMouseDown={handleTabMouseDown}
          onMouseMove={handleTabMouseMove}
          onMouseUp={handleTabMouseUp}
          onMouseLeave={handleTabMouseLeave}
          onClickCapture={handleTabClick}
        >
          <TabsTrigger value="business" className="whitespace-nowrap flex-shrink-0">사업자</TabsTrigger>
          <TabsTrigger value="payment" className="whitespace-nowrap flex-shrink-0">결제</TabsTrigger>
          <TabsTrigger value="shipping" className="whitespace-nowrap flex-shrink-0">배송</TabsTrigger>
          <TabsTrigger value="points" className="whitespace-nowrap flex-shrink-0">포인트</TabsTrigger>
          <TabsTrigger value="security" className="whitespace-nowrap flex-shrink-0">보안</TabsTrigger>
          <TabsTrigger value="terms" className="whitespace-nowrap flex-shrink-0">약관</TabsTrigger>
          <TabsTrigger value="privacy" className="whitespace-nowrap flex-shrink-0">개인정보</TabsTrigger>
          <TabsTrigger value="backup" className="whitespace-nowrap flex-shrink-0">백업</TabsTrigger>
          <TabsTrigger value="premium" className="whitespace-nowrap flex-shrink-0">프리미엄</TabsTrigger>
        </TabsList>

        {/* Business Info Tab */}
        <TabsContent value="business">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                사업자 정보
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 사이트 표시 정보 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="site_name">사이트 이름</Label>
                  <Input
                    id="site_name"
                    value={formData.site_name || ""}
                    onChange={(e) => handleChange("site_name", e.target.value)}
                    className="mt-1"
                    placeholder="JP직구"
                  />
                  <p className="text-xs text-muted-foreground mt-1">헤더, 푸터 등에 표시되는 이름</p>
                </div>
                <div>
                  <Label htmlFor="site_slogan">사이트 슬로건</Label>
                  <Input
                    id="site_slogan"
                    value={formData.site_slogan || ""}
                    onChange={(e) => handleChange("site_slogan", e.target.value)}
                    className="mt-1"
                    placeholder="일본 정품 해외직구 No.1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">사이트 이름 아래 표시되는 문구</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="company_name">상호명</Label>
                  <Input
                    id="company_name"
                    value={formData.company_name || ""}
                    onChange={(e) => handleChange("company_name", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="ceo_name">대표자명</Label>
                  <Input
                    id="ceo_name"
                    value={formData.ceo_name || ""}
                    onChange={(e) => handleChange("ceo_name", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="business_number">사업자등록번호</Label>
                  <Input
                    id="business_number"
                    value={formData.business_number || ""}
                    onChange={(e) => handleChange("business_number", e.target.value)}
                    className="mt-1"
                    placeholder="000-00-00000"
                  />
                </div>
                <div>
                  <Label htmlFor="ecommerce_number">통신판매업신고번호</Label>
                  <Input
                    id="ecommerce_number"
                    value={formData.ecommerce_number || ""}
                    onChange={(e) => handleChange("ecommerce_number", e.target.value)}
                    className="mt-1"
                    placeholder="제 2024-서울강남-0000호"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="address">사업장 주소</Label>
                <Input
                  id="address"
                  value={formData.address || ""}
                  onChange={(e) => handleChange("address", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="privacy_officer">개인정보관리책임자</Label>
                  <Input
                    id="privacy_officer"
                    value={formData.privacy_officer || ""}
                    onChange={(e) => handleChange("privacy_officer", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="support_email">고객센터 이메일</Label>
                  <Input
                    id="support_email"
                    value={formData.support_email || ""}
                    onChange={(e) => handleChange("support_email", e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">푸터, 문의처, 약관에 자동 반영</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="support_phone">대표 전화번호</Label>
                  <Input
                    id="support_phone"
                    value={formData.support_phone || ""}
                    onChange={(e) => handleChange("support_phone", e.target.value)}
                    className="mt-1"
                    placeholder="1588-0000"
                  />
                  <p className="text-xs text-muted-foreground mt-1">고객센터, 문의 페이지에 표시</p>
                </div>
                <div>
                  <Label htmlFor="operating_hours">운영 시간</Label>
                  <Input
                    id="operating_hours"
                    value={formData.operating_hours || ""}
                    onChange={(e) => handleChange("operating_hours", e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="kakao_channel_url">카카오톡 채널 URL</Label>
                <Input
                  id="kakao_channel_url"
                  value={formData.kakao_channel_url || ""}
                  onChange={(e) => handleChange("kakao_channel_url", e.target.value)}
                  className="mt-1"
                  placeholder="https://pf.kakao.com/..."
                />
              </div>
              <Button
                onClick={() => handleSave([
                  "site_name", "site_slogan",
                  "company_name", "ceo_name", "business_number", "ecommerce_number",
                  "address", "privacy_officer", "support_email", "support_phone", "operating_hours", "kakao_channel_url"
                ])}
                disabled={updateSettings.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                사업자 정보 저장
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payment Settings Tab (무통장 입금 계좌) */}
        <TabsContent value="payment">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Landmark className="w-5 h-5" />
                무통장 입금 계좌 설정
              </CardTitle>
              <CardDescription>
                결제 페이지와 주문 완료 페이지에 표시될 입금 계좌 정보를 설정합니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  설정한 계좌 정보는 무통장 입금 선택 시 결제 페이지, 주문 완료 페이지, 주문 내역에서 확인할 수 있습니다.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="bank_name">은행명</Label>
                  <Input
                    id="bank_name"
                    value={bankFormData.bank_name}
                    onChange={(e) => setBankFormData(prev => ({ ...prev, bank_name: e.target.value }))}
                    className="mt-1"
                    placeholder="예: 국민은행"
                  />
                </div>
                <div>
                  <Label htmlFor="bank_account">계좌번호</Label>
                  <Input
                    id="bank_account"
                    value={bankFormData.bank_account}
                    onChange={(e) => setBankFormData(prev => ({ ...prev, bank_account: e.target.value }))}
                    className="mt-1 font-mono"
                    placeholder="예: 123-456-789012"
                  />
                </div>
                <div>
                  <Label htmlFor="bank_holder">예금주</Label>
                  <Input
                    id="bank_holder"
                    value={bankFormData.bank_holder}
                    onChange={(e) => setBankFormData(prev => ({ ...prev, bank_holder: e.target.value }))}
                    className="mt-1"
                    placeholder="예: 홍길동"
                  />
                </div>
              </div>

              {/* 미리보기 */}
              {bankFormData.bank_name && bankFormData.bank_account && bankFormData.bank_holder && (
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <p className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-2">미리보기</p>
                  <div className="space-y-1">
                    <p className="font-bold text-lg">{bankFormData.bank_name} {bankFormData.bank_account}</p>
                    <p className="text-sm text-muted-foreground">예금주: {bankFormData.bank_holder}</p>
                  </div>
                </div>
              )}

              <Button
                onClick={async () => {
                  try {
                    await updateBankAccount.mutateAsync(bankFormData);
                    toast.success("계좌 정보가 저장되었습니다.");
                  } catch (error: any) {
                    toast.error("저장 실패: " + error.message);
                  }
                }}
                disabled={updateBankAccount.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                계좌 정보 저장
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Shipping Settings Tab */}
        <TabsContent value="shipping">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="w-5 h-5" />
                해외 배송비 설정
              </CardTitle>
              <CardDescription>
                해외 직구 특성에 맞춘 배송비 정책을 설정합니다. 설정된 금액은 결제 시 자동으로 계산됩니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 배송비 정책 활성화 */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">배송비 정책 활성화</Label>
                  <p className="text-sm text-muted-foreground">
                    비활성화 시 모든 주문에 배송비가 부과되지 않습니다.
                  </p>
                </div>
                <Switch
                  checked={shippingFormData.shipping_enabled}
                  onCheckedChange={(checked) => 
                    setShippingFormData(prev => ({ ...prev, shipping_enabled: checked }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="base_shipping_fee">기본 배송비 (원)</Label>
                  <Input
                    id="base_shipping_fee"
                    type="number"
                    value={shippingFormData.base_shipping_fee}
                    onChange={(e) => setShippingFormData(prev => ({ 
                      ...prev, 
                      base_shipping_fee: parseInt(e.target.value) || 0 
                    }))}
                    className="mt-1"
                    placeholder="10000"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    무료 배송 조건 미충족 시 적용
                  </p>
                </div>
                <div>
                  <Label htmlFor="free_shipping_threshold">무료 배송 기준 금액 (원)</Label>
                  <Input
                    id="free_shipping_threshold"
                    type="number"
                    value={shippingFormData.free_shipping_threshold}
                    onChange={(e) => setShippingFormData(prev => ({ 
                      ...prev, 
                      free_shipping_threshold: parseInt(e.target.value) || 0 
                    }))}
                    className="mt-1"
                    placeholder="150000"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    이 금액 이상 구매 시 무료 배송
                  </p>
                </div>
                <div>
                  <Label htmlFor="jeju_additional_fee">제주/도서산간 추가 배송비 (원)</Label>
                  <Input
                    id="jeju_additional_fee"
                    type="number"
                    value={shippingFormData.jeju_additional_fee}
                    onChange={(e) => setShippingFormData(prev => ({ 
                      ...prev, 
                      jeju_additional_fee: parseInt(e.target.value) || 0 
                    }))}
                    className="mt-1"
                    placeholder="5000"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    제주/도서산간 지역 추가 부과
                  </p>
                </div>
              </div>

              {/* 미리보기 */}
              <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-2">정책 요약</p>
                <ul className="text-sm space-y-1">
                  <li>• 기본 배송비: <strong>{shippingFormData.base_shipping_fee.toLocaleString()}원</strong></li>
                  <li>• 무료 배송: <strong>{shippingFormData.free_shipping_threshold.toLocaleString()}원</strong> 이상 구매 시</li>
                  <li>• 제주/도서산간 추가: <strong>+{shippingFormData.jeju_additional_fee.toLocaleString()}원</strong></li>
                  <li className="text-muted-foreground pt-1">
                    ※ 상품별 개별 배송비 설정은 상품 등록/수정 시 가능합니다.
                  </li>
                </ul>
              </div>

              <Button
                onClick={async () => {
                  try {
                    await updateShippingSettings.mutateAsync(shippingFormData);
                    toast.success("배송비 설정이 저장되었습니다.");
                  } catch (error: any) {
                    toast.error("저장 실패: " + error.message);
                  }
                }}
                disabled={updateShippingSettings.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                배송비 설정 저장
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Points Tab */}
        <TabsContent value="points">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="w-5 h-5" />
                후기 포인트 설정
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <Coins className="h-4 w-4" />
                <AlertDescription>
                  고객이 후기를 작성하면 아래 설정에 따라 자동으로 포인트가 지급됩니다.
                </AlertDescription>
              </Alert>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 border rounded-lg bg-muted/30">
                  <Label htmlFor="text_points" className="text-base font-medium">
                    텍스트 후기 포인트
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1 mb-3">
                    사진 없이 텍스트만 작성한 후기에 지급
                  </p>
                  <div className="flex items-center gap-2">
                    <Input
                      id="text_points"
                      type="number"
                      value={textPoints}
                      onChange={(e) => setTextPoints(e.target.value)}
                      className="text-lg font-semibold"
                      min="0"
                      max="100000"
                    />
                    <span className="text-sm font-medium text-muted-foreground">원</span>
                  </div>
                </div>

                <div className="p-4 border rounded-lg bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
                  <Label htmlFor="photo_points" className="text-base font-medium text-amber-700 dark:text-amber-400">
                    포토 후기 포인트
                  </Label>
                  <p className="text-xs text-amber-600 dark:text-amber-500 mt-1 mb-3">
                    사진이 포함된 후기에 지급 (프리미엄)
                  </p>
                  <div className="flex items-center gap-2">
                    <Input
                      id="photo_points"
                      type="number"
                      value={photoPoints}
                      onChange={(e) => setPhotoPoints(e.target.value)}
                      className="text-lg font-semibold border-amber-300 dark:border-amber-700"
                      min="0"
                      max="100000"
                    />
                    <span className="text-sm font-medium text-amber-700 dark:text-amber-400">원</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h4 className="font-medium mb-2">미리보기</h4>
                <div className="p-3 bg-muted rounded-lg text-sm">
                  <p>• 일반 후기 작성 시: <strong>{parseInt(textPoints || "0").toLocaleString()}원</strong> 적립</p>
                  <p>• 포토 후기 작성 시: <strong>{parseInt(photoPoints || "0").toLocaleString()}원</strong> 적립</p>
                </div>
              </div>

              <Button
                onClick={handleSavePoints}
                disabled={isSavingPoints}
              >
                <Save className="w-4 h-4 mr-2" />
                {isSavingPoints ? "저장 중..." : "포인트 설정 저장"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <div className="space-y-6">
            {/* Admin Account Management Card */}
            <AdminAccountCard />

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  보안 설정
                </CardTitle>
                <CardDescription>
                  회원가입 및 인증 관련 보안 옵션을 관리합니다.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Email Verification Toggle */}
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg bg-muted/30">
                    <div className="flex items-center justify-between gap-4">
                      <Label htmlFor="email-verification" className="text-base font-medium cursor-pointer">
                        이메일 인증 활성화
                      </Label>
                      <Switch
                        id="email-verification"
                        checked={emailVerificationEnabled}
                        onCheckedChange={handleSaveEmailVerification}
                        disabled={isSavingSecurity || isLoadingSecurity}
                        className="flex-shrink-0"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground mt-3">
                      회원가입 시 이메일 링크 인증을 요구합니다. 활성화하면 사용자가 인증 이메일의 링크를 클릭해야 가입이 완료됩니다.
                    </p>
                  </div>

                  {emailVerificationEnabled ? (
                    <Alert className="border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-900">
                      <Shield className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-700 dark:text-green-400">
                        <strong>이메일 인증 활성화됨</strong> - 회원가입 시 인증 이메일이 발송되며, 사용자가 링크를 클릭해야 가입이 완료됩니다.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900">
                      <Info className="h-4 w-4 text-amber-600" />
                      <AlertDescription className="text-amber-700 dark:text-amber-400">
                        <strong>이메일 인증 비활성화됨</strong> - 회원가입 시 즉시 계정이 활성화됩니다. 테스트 환경에서 권장됩니다.
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      참고 사항
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• 실제 운영 환경에서는 이메일 인증을 활성화하는 것을 권장합니다.</li>
                      <li>• 이메일 인증 활성화 시, 인증 메일 발송을 위한 SMTP 설정이 필요할 수 있습니다.</li>
                      <li>• 테스트 환경에서는 비활성화 상태로 유지하세요.</li>
                    </ul>
                  </div>
                </div>

                {/* PIN Change Section */}
                <div className="border-t pt-6">
                  <div className="p-4 border rounded-lg bg-muted/30">
                    <div className="flex items-center gap-2 mb-4">
                      <Lock className="w-5 h-5 text-primary" />
                      <Label className="text-base font-medium">관리자 PIN 변경</Label>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4" style={{ wordBreak: 'keep-all' }}>
                      관리자 페이지 접근 시 사용되는 4자리 PIN 번호를 변경합니다.
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div>
                        <Label htmlFor="current-pin" className="text-sm">현재 PIN</Label>
                        <Input
                          id="current-pin"
                          type="password"
                          maxLength={4}
                          value={currentPin}
                          onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="****"
                          className="mt-1"
                          inputMode="numeric"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-pin" className="text-sm">새 PIN</Label>
                        <Input
                          id="new-pin"
                          type="password"
                          maxLength={4}
                          value={newPin}
                          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="****"
                          className="mt-1"
                          inputMode="numeric"
                        />
                      </div>
                      <div>
                        <Label htmlFor="confirm-pin" className="text-sm">새 PIN 확인</Label>
                        <Input
                          id="confirm-pin"
                          type="password"
                          maxLength={4}
                          value={confirmPin}
                          onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="****"
                          className="mt-1"
                          inputMode="numeric"
                        />
                      </div>
                    </div>
                    
                    <Button
                      onClick={handleChangePin}
                      disabled={isChangingPin || !currentPin || !newPin || !confirmPin}
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      {isChangingPin ? "변경 중..." : "PIN 변경"}
                    </Button>
                  </div>
                  
                  <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-xs text-amber-700 dark:text-amber-400" style={{ wordBreak: 'keep-all' }}>
                      <strong>주의:</strong> PIN 변경 후 다음 관리자 페이지 접속 시 새로운 PIN을 입력해야 합니다.
                    </p>
                  </div>
                </div>

                {/* Identity Verification API Integration - Coming Soon */}
                <div className="border-t pt-6">
                  <div className="flex items-center justify-between p-4 border rounded-lg bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-700 relative overflow-hidden">
                    {/* Coming Soon Overlay */}
                    <div className="absolute inset-0 bg-slate-100/80 dark:bg-slate-900/80 backdrop-blur-[1px] z-10 flex items-center justify-center">
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-600 text-white text-xs font-bold rounded-full">
                        <Lock className="w-3 h-3" />
                        개발자 전용 · Coming Soon
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                        <UserCheck className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Label className="text-base font-medium">
                            본인인증 연동 설정
                          </Label>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1" style={{ wordBreak: 'keep-all' }}>
                          다날, PASS, 카카오 인증 등 본인인증 API를 연동하여 성인 상품 구매 시 휴대폰 본인인증을 적용합니다.
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <Button variant="outline" size="sm" disabled>
                        연동하기
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded-lg">
                    <p className="text-xs text-purple-700 dark:text-purple-400" style={{ wordBreak: 'keep-all' }}>
                      <strong>지원 예정 인증 서비스:</strong> 다날 본인인증, KG이니시스 본인인증, PASS 인증, 카카오 인증 등
                    </p>
                    <p className="text-xs text-purple-600 dark:text-purple-500 mt-1" style={{ wordBreak: 'keep-all' }}>
                      연동 문의는 개발팀에 문의해주세요. 별도의 계약 및 API 키 발급이 필요합니다.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Terms Tab */}
        <TabsContent value="terms">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                이용약관
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="terms_of_service">이용약관 내용</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  마크다운 형식을 지원합니다. (#, ##, - 등 사용 가능)
                </p>
                <Textarea
                  id="terms_of_service"
                  value={formData.terms_of_service || ""}
                  onChange={(e) => handleChange("terms_of_service", e.target.value)}
                  className="mt-1 min-h-[400px] font-mono text-sm"
                  placeholder="이용약관 내용을 입력하세요..."
                />
              </div>
              <Button
                onClick={() => handleSave(["terms_of_service"])}
                disabled={updateSettings.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                이용약관 저장
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Privacy Tab */}
        <TabsContent value="privacy">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                개인정보처리방침
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="privacy_policy">개인정보처리방침 내용</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  마크다운 형식을 지원합니다. (#, ##, - 등 사용 가능)
                </p>
                <Textarea
                  id="privacy_policy"
                  value={formData.privacy_policy || ""}
                  onChange={(e) => handleChange("privacy_policy", e.target.value)}
                  className="mt-1 min-h-[400px] font-mono text-sm"
                  placeholder="개인정보처리방침 내용을 입력하세요..."
                />
              </div>
              <Button
                onClick={() => handleSave(["privacy_policy"])}
                disabled={updateSettings.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                개인정보처리방침 저장
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Backup Tab */}
        <TabsContent value="backup">
          <div className="space-y-6">
            {/* Full Database Export Card */}
            <Card className="border-2 border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <HardDrive className="w-5 h-5" />
                  전체 데이터 백업 (추천)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert className="border-primary/30 bg-primary/10">
                  <Download className="h-4 w-4" />
                  <AlertDescription>
                    현재 DB의 모든 테이블(상품, 카테고리, 키워드, 배너, 기획전, 공지, FAQ, 설정 등)을 
                    한 번에 JSON 파일로 다운로드합니다. 데이터 손실에 대비한 가장 확실한 백업 방법입니다.
                  </AlertDescription>
                </Alert>

                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">백업에 포함되는 데이터:</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                    <p>✓ 상품 (products)</p>
                    <p>✓ 카테고리 (categories)</p>
                    <p>✓ 인기 검색어 (keywords)</p>
                    <p>✓ 배너 (banners)</p>
                    <p>✓ 기획전 (events)</p>
                    <p>✓ 공지사항 (notices)</p>
                    <p>✓ FAQ (faqs)</p>
                    <p>✓ 사이트 설정</p>
                  </div>
                </div>

                <Button
                  onClick={handleExportAllData}
                  disabled={isExporting}
                  size="lg"
                  className="w-full"
                >
                  <Download className={`w-5 h-5 mr-2 ${isExporting ? "animate-bounce" : ""}`} />
                  {isExporting ? "백업 파일 생성 중..." : "전체 데이터 백업 (JSON 다운로드)"}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  💡 정기적으로 백업하여 소중한 데이터를 보호하세요
                </p>
              </CardContent>
            </Card>

            {/* 초기 데이터 동기화 카드 삭제됨 */}

            {/* Test Data Reset Card */}
            <Card className="border-2 border-destructive/30 bg-destructive/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <Trash2 className="w-5 h-5" />
                  테스트 데이터 초기화
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert className="border-destructive/30 bg-destructive/10">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    주문, 공동구매 참여, 리뷰, 회원 프로필, 쿠폰 등 모든 테스트 데이터를 삭제합니다.
                    <strong className="block mt-1">상품, 카테고리, 설정 데이터는 유지됩니다.</strong>
                  </AlertDescription>
                </Alert>

                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2 text-destructive">삭제되는 데이터:</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                    <p>✗ 주문 (orders)</p>
                    <p>✗ 공구 참여 (participants)</p>
                    <p>✗ 리뷰 (reviews)</p>
                    <p>✗ 회원 프로필 (profiles)</p>
                    <p>✗ 쿠폰 (user_coupons)</p>
                    <p>✗ 포인트 (points)</p>
                    <p>✗ 장바구니 (cart_items)</p>
                    <p>✗ 결제수단 (payment_methods)</p>
                    <p>✗ 문의 (inquiries)</p>
                  </div>
                </div>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="lg"
                      className="w-full"
                      disabled={isResettingTestData}
                    >
                      <Trash2 className={`w-5 h-5 mr-2 ${isResettingTestData ? "animate-pulse" : ""}`} />
                      {isResettingTestData ? "초기화 중..." : "모든 테스트 데이터 초기화"}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>정말 초기화하시겠습니까?</AlertDialogTitle>
                      <AlertDialogDescription>
                        이 작업은 되돌릴 수 없습니다. 모든 주문, 공동구매 참여, 리뷰, 회원 데이터가 영구적으로 삭제됩니다.
                        <br /><br />
                        <strong>상품과 설정 데이터는 유지됩니다.</strong>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>취소</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleResetTestData}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        초기화 실행
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <p className="text-xs text-muted-foreground text-center">
                  ⚠️ 이 작업은 되돌릴 수 없습니다
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Premium Features Tab */}
        <TabsContent value="premium">
          <PremiumFeaturesSection />
        </TabsContent>
      </Tabs>

      {/* PIN Change Success Dialog */}
      <AlertDialog open={showPinSuccessDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-600" />
              PIN 변경 완료
            </AlertDialogTitle>
            <AlertDialogDescription>
              성공적으로 변경되었습니다. 다시 로그인해주세요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={async () => {
                try {
                  // Sign out from Supabase auth
                  await supabase.auth.signOut();
                } catch (error) {
                  console.error("Sign out error:", error);
                } finally {
                  // Clear all admin sessions regardless of signOut result
                  localStorage.removeItem("admin_session");
                  localStorage.removeItem("admin_pin_verified");
                  // Force redirect to admin login page
                  window.location.href = "/admin";
                }
              }}
            >
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminSettings;
