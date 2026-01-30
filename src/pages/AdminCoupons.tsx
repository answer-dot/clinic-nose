import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { 
  Gift, 
  Ticket, 
  Info, 
  Save, 
  RefreshCw,
  Eye,
  AlertTriangle
} from "lucide-react";
import { useCouponSettings } from "@/hooks/useCouponSettings";

const AdminCoupons = () => {
  const { data: couponSettings, isLoading, refetch } = useCouponSettings();
  
  const [formData, setFormData] = useState({
    welcome_coupon_enabled: true,
    welcome_coupon_amount: 3000,
    welcome_coupon_message: "회원가입 시 {amount}원 쿠폰 바로 증정!",
    welcome_coupon_validity_days: 30,
  });
  
  const [isSaving, setIsSaving] = useState(false);
  const [previewMessage, setPreviewMessage] = useState("");

  // 설정 데이터 로드 시 폼 업데이트
  useEffect(() => {
    if (couponSettings) {
      setFormData({
        welcome_coupon_enabled: couponSettings.welcome_coupon_enabled,
        welcome_coupon_amount: couponSettings.welcome_coupon_amount,
        welcome_coupon_message: couponSettings.welcome_coupon_message,
        welcome_coupon_validity_days: couponSettings.welcome_coupon_validity_days,
      });
    }
  }, [couponSettings]);

  // 미리보기 메시지 업데이트
  useEffect(() => {
    const message = formData.welcome_coupon_message.replace(
      '{amount}',
      formData.welcome_coupon_amount.toLocaleString()
    );
    setPreviewMessage(message);
  }, [formData.welcome_coupon_message, formData.welcome_coupon_amount]);

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      const updates = [
        { key: 'welcome_coupon_enabled', value: String(formData.welcome_coupon_enabled) },
        { key: 'welcome_coupon_amount', value: String(formData.welcome_coupon_amount) },
        { key: 'welcome_coupon_message', value: formData.welcome_coupon_message },
        { key: 'welcome_coupon_validity_days', value: String(formData.welcome_coupon_validity_days) },
      ];

      for (const update of updates) {
        // Check if setting exists
        const { data: existing } = await supabase
          .from('site_settings')
          .select('id')
          .eq('key', update.key)
          .maybeSingle();

        if (existing) {
          const { error } = await supabase
            .from('site_settings')
            .update({ value: update.value, updated_at: new Date().toISOString() })
            .eq('key', update.key);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('site_settings')
            .insert({ key: update.key, value: update.value });
          if (error) throw error;
        }
      }

      await refetch();
      toast.success("쿠폰 설정이 저장되었습니다. 변경사항이 즉시 반영됩니다.");
    } catch (error) {
      console.error("Error saving coupon settings:", error);
      toast.error("설정 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAmountChange = (value: string) => {
    // 숫자만 허용
    const numericValue = value.replace(/[^\d]/g, '');
    setFormData(prev => ({
      ...prev,
      welcome_coupon_amount: numericValue ? parseInt(numericValue, 10) : 0
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
          <Gift className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">쿠폰/이벤트 관리</h1>
          <p className="text-sm text-muted-foreground">신규 가입 쿠폰 및 프로모션 설정</p>
        </div>
      </div>

      {/* 현재 상태 표시 */}
      <Alert className={formData.welcome_coupon_enabled ? "border-green-200 bg-green-50" : "border-orange-200 bg-orange-50"}>
        <AlertDescription className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${formData.welcome_coupon_enabled ? 'bg-green-500' : 'bg-orange-500'}`} />
          <span className="font-medium">
            {formData.welcome_coupon_enabled 
              ? `신규 가입 쿠폰 활성화됨 - ${formData.welcome_coupon_amount.toLocaleString()}원 지급 중`
              : '신규 가입 쿠폰 비활성화됨'
            }
          </span>
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2">
        {/* 쿠폰 설정 카드 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ticket className="w-5 h-5" />
              신규 가입 쿠폰 설정
            </CardTitle>
            <CardDescription>
              회원가입 시 자동으로 지급되는 환영 쿠폰을 설정합니다
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 활성화 토글 */}
            <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
              <div className="space-y-0.5">
                <Label className="text-base font-medium">쿠폰 발급 활성화</Label>
                <p className="text-sm text-muted-foreground">
                  비활성화 시 신규 가입자에게 쿠폰이 지급되지 않습니다
                </p>
              </div>
              <Switch
                checked={formData.welcome_coupon_enabled}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, welcome_coupon_enabled: checked }))
                }
              />
            </div>

            <Separator />

            {/* 쿠폰 금액 */}
            <div className="space-y-2">
              <Label htmlFor="coupon-amount">쿠폰 금액 (원)</Label>
              <div className="relative">
                <Input
                  id="coupon-amount"
                  type="text"
                  value={formData.welcome_coupon_amount.toLocaleString()}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="pr-12"
                  disabled={!formData.welcome_coupon_enabled}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  원
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                신규 가입 시 지급할 쿠폰 금액을 입력하세요
              </p>
            </div>

            {/* 유효 기간 */}
            <div className="space-y-2">
              <Label htmlFor="validity-days">쿠폰 유효 기간 (일)</Label>
              <div className="relative">
                <Input
                  id="validity-days"
                  type="number"
                  min="1"
                  max="365"
                  value={formData.welcome_coupon_validity_days}
                  onChange={(e) => 
                    setFormData(prev => ({ 
                      ...prev, 
                      welcome_coupon_validity_days: parseInt(e.target.value, 10) || 30 
                    }))
                  }
                  className="pr-12"
                  disabled={!formData.welcome_coupon_enabled}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  일
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                발급일로부터 쿠폰 사용 가능 기간
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 메시지 설정 카드 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              배너 문구 설정
            </CardTitle>
            <CardDescription>
              헤더 배너에 표시될 안내 문구를 설정합니다
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 메시지 입력 */}
            <div className="space-y-2">
              <Label htmlFor="coupon-message">배너 문구</Label>
              <Textarea
                id="coupon-message"
                value={formData.welcome_coupon_message}
                onChange={(e) => 
                  setFormData(prev => ({ ...prev, welcome_coupon_message: e.target.value }))
                }
                placeholder="회원가입 시 {amount}원 쿠폰 바로 증정!"
                rows={3}
                disabled={!formData.welcome_coupon_enabled}
              />
              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>
                  <code className="bg-muted px-1 rounded">{'{amount}'}</code>를 입력하면 
                  설정한 금액이 자동으로 표시됩니다
                </span>
              </div>
            </div>

            <Separator />

            {/* 미리보기 */}
            <div className="space-y-2">
              <Label>미리보기</Label>
              <div className="bg-black py-2.5 px-4 rounded-lg">
                <p className="text-white text-[11px] text-center font-medium">
                  {formData.welcome_coupon_enabled ? previewMessage : "쿠폰 기능이 비활성화되어 있습니다"}
                </p>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                실제 헤더 배너에 표시되는 모습입니다
              </p>
            </div>

            {/* 주의사항 */}
            <Alert variant="default" className="border-amber-200 bg-amber-50">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <AlertDescription className="text-amber-700 text-sm">
                <strong>주의:</strong> 변경된 설정은 <strong>신규 가입자</strong>에게만 적용됩니다.
                기존 회원의 쿠폰에는 영향을 주지 않습니다.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      {/* 저장 버튼 */}
      <div className="flex justify-end gap-3">
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isSaving}
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          초기화
        </Button>
        <Button 
          onClick={handleSave}
          disabled={isSaving}
          className="min-w-[120px]"
        >
          {isSaving ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              저장 중...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              설정 저장
            </>
          )}
        </Button>
      </div>

      {/* 쿠폰 통계 (향후 확장) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">발급 현황</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold text-primary">-</p>
              <p className="text-xs text-muted-foreground mt-1">총 발급</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold text-green-600">-</p>
              <p className="text-xs text-muted-foreground mt-1">사용 완료</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold text-orange-600">-</p>
              <p className="text-xs text-muted-foreground mt-1">만료 예정</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-4">
            * 상세 통계 기능은 추후 업데이트 예정입니다
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminCoupons;
