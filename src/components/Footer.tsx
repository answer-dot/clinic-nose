import { Link } from "react-router-dom";
import { Separator } from "@/components/ui/separator";
import { useSiteSettings } from "@/hooks/useSiteSettings";
const Footer = () => {
  const {
    data: settings
  } = useSiteSettings();
  return <footer className="bg-muted/50 backdrop-blur-sm border-t border-border/50 mt-auto flex-shrink-0">
      <div className="px-4 py-8 space-y-6">
        {/* 고객센터 */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-foreground">고객센터</h3>
          {/* 전화번호 - 크고 강조된 스타일 + 클릭 시 전화 연결 */}
          <a href={`tel:${(settings?.support_phone || "1588-0000").replace(/-/g, "")}`} className="block font-bold transition-colors text-secondary-foreground text-2xl">
            {settings?.support_phone || "1588-0000"}
          </a>
          <div className="text-xs text-muted-foreground space-y-1">
            <p>
              <a href={`mailto:${settings?.support_email || "support@japanmall.co.kr"}`} className="text-foreground hover:text-primary transition-colors">
                {settings?.support_email || "support@japanmall.co.kr"}
              </a>
            </p>
            <p>{settings?.operating_hours || "평일 10:00-18:00"}</p>
            {settings?.kakao_channel_url && <p>
                <a href={settings.kakao_channel_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  카카오톡 상담
                </a>
              </p>}
          </div>
        </div>

        <Separator className="bg-border/30" />

        {/* 사업자 정보 */}
        <div className="space-y-2">
          <h3 className="font-semibold text-sm text-foreground">사업자 정보</h3>
          <div className="text-xs text-muted-foreground space-y-1 leading-relaxed">
            <p>
              상호명: <span className="text-foreground">{settings?.company_name || "JP직구"}</span> | 
              대표자: <span className="text-foreground">{settings?.ceo_name || "홍길동"}</span>
            </p>
            <p>사업자등록번호: {settings?.business_number || "123-45-67890"}</p>
            <p>통신판매업신고: {settings?.ecommerce_number || "제2024-서울강남-12345호"}</p>
            <p>주소: {settings?.address || "서울특별시 강남구 테헤란로 123"}</p>
            <p>개인정보관리책임자: {settings?.privacy_officer || "김보안"}</p>
          </div>
        </div>

        <Separator className="bg-border/30" />

        {/* 필수 약관 링크 */}
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          <Link to="/terms" className="text-muted-foreground hover:text-foreground transition-colors">
            이용약관
          </Link>
          <Link to="/privacy" className="text-foreground font-bold hover:text-primary transition-colors">
            개인정보처리방침
          </Link>
          <Link to="/support" className="text-muted-foreground hover:text-foreground transition-colors">
            이용안내
          </Link>
          <Link to="/faq" className="text-muted-foreground hover:text-foreground transition-colors">
            자주묻는질문
          </Link>
        </div>

        <Separator className="bg-border/30" />

        {/* 직구 안내 문구 */}
        <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
          본 상점은 해외 상품 구매대행 업체이며, 모든 상품은 일본 현지에서 직배송됩니다. 
          미화 $150를 초과하는 구매 건은 관세 및 부가세가 발생할 수 있습니다.
        </p>

        {/* Copyright */}
        <p className="text-[10px] text-muted-foreground/50 text-center pt-2">
          Copyright © {new Date().getFullYear()} {settings?.site_name || settings?.company_name || "JP직구"}. All rights reserved.
        </p>
      </div>
    </footer>;
};
export default Footer;