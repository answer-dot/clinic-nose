import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useMemo } from "react";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { PRIVACY_POLICY_TEMPLATE, processTemplate } from "@/utils/legalTemplates";

const Privacy = () => {
  const navigate = useNavigate();
  const { data: settings, isLoading } = useSiteSettings();

  // 사이트 설정과 연동된 개인정보처리방침 - 즉시 표시
  const processedPrivacy = useMemo(() => {
    return processTemplate(PRIVACY_POLICY_TEMPLATE, {
      site_name: settings?.site_name || "JP직구",
      company_name: settings?.company_name || "[상호명]",
      ceo_name: settings?.ceo_name || "[대표자명]",
      business_number: settings?.business_number || "[사업자등록번호]",
      ecommerce_number: settings?.ecommerce_number || "[통신판매업신고번호]",
      address: settings?.address || "[주소]",
      support_email: settings?.support_email || "[이메일]",
      support_phone: settings?.support_phone || "[전화번호]",
      privacy_officer: settings?.privacy_officer || "[개인정보관리책임자]",
    });
  }, [settings]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="flex items-center gap-3 px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-muted rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-lg">개인정보처리방침</h1>
        </div>
      </header>

      <div className="p-4">
        {isLoading ? (
          <div className="space-y-4">
            <div className="h-6 bg-muted animate-pulse rounded" />
            <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
            <div className="h-4 bg-muted animate-pulse rounded" />
            <div className="h-4 bg-muted animate-pulse rounded w-5/6" />
          </div>
        ) : (
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <div className="whitespace-pre-wrap text-sm text-foreground leading-relaxed">
              {processedPrivacy}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Privacy;
