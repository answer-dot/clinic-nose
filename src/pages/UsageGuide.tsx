import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import ChipSlider from "@/components/ChipSlider";

const GUIDE_TABS = [
  { id: "terms", label: "이용약관" },
  { id: "privacy", label: "개인정보처리방침" },
  { id: "shipping", label: "배송안내" },
  { id: "refund", label: "교환/환불" },
];

const UsageGuide = () => {
  const [activeTab, setActiveTab] = useState("terms");
  const { data: settings, isLoading } = useSiteSettings();

  // Default content for each section
  const getContent = () => {
    switch (activeTab) {
      case "terms":
        return settings?.terms_of_service || DEFAULT_TERMS;
      case "privacy":
        return settings?.privacy_policy || DEFAULT_PRIVACY;
      case "shipping":
        return settings?.shipping_guide || DEFAULT_SHIPPING;
      case "refund":
        return settings?.refund_guide || DEFAULT_REFUND;
      default:
        return "";
    }
  };

  return (
    <div 
      className="h-full bg-background overflow-y-auto"
      style={{ 
        touchAction: 'pan-y',
        WebkitOverflowScrolling: 'touch',
        overscrollBehavior: 'contain'
      }}
    >
      {/* Header */}
      <div className="sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link to="/" className="p-1">
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-lg font-bold">이용안내</h1>
        </div>
      </div>

      {/* Category Chips - 공통 컴포넌트 사용 */}
      <div className="sticky top-[52px] bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border z-10 py-3">
        <ChipSlider
          items={GUIDE_TABS}
          activeId={activeTab}
          onSelect={setActiveTab}
        />
      </div>

      {/* Content */}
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
              {getContent()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Default content templates (Korean e-commerce standard)
const DEFAULT_TERMS = `제1조 (목적)
이 약관은 주식회사 JPJIKGU(이하 "회사")가 운영하는 인터넷 쇼핑몰에서 제공하는 서비스(이하 "서비스")를 이용함에 있어 회사와 이용자의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.

제2조 (정의)
① "몰"이란 회사가 재화 또는 용역을 이용자에게 제공하기 위하여 컴퓨터 등 정보통신설비를 이용하여 재화 등을 거래할 수 있도록 설정한 가상의 영업장을 말합니다.
② "이용자"란 "몰"에 접속하여 이 약관에 따라 "몰"이 제공하는 서비스를 받는 회원 및 비회원을 말합니다.
③ "회원"이란 "몰"에 개인정보를 제공하여 회원등록을 한 자로서, "몰"의 정보를 지속적으로 제공받으며, "몰"이 제공하는 서비스를 계속적으로 이용할 수 있는 자를 말합니다.

제3조 (약관의 명시와 개정)
① 회사는 이 약관의 내용과 상호, 영업소 소재지, 대표자의 성명, 사업자등록번호, 연락처 등을 이용자가 알 수 있도록 사이트 초기화면에 게시합니다.
② 회사는 관련법을 위반하지 않는 범위에서 이 약관을 개정할 수 있습니다.
③ 개정된 약관은 적용일자 7일 전부터 공지하며, 이용자에게 불리한 변경의 경우 30일 전부터 공지합니다.

제4조 (서비스의 제공 및 변경)
① 회사는 다음과 같은 서비스를 제공합니다.
  1. 재화 또는 용역에 대한 정보 제공 및 구매계약의 체결
  2. 구매계약이 체결된 재화 또는 용역의 배송
  3. 기타 회사가 정하는 업무
② 회사는 재화의 품절 또는 기술적 사양의 변경 등의 경우에는 장차 체결되는 계약에 의해 제공할 재화 등의 내용을 변경할 수 있습니다.

제5조 (서비스의 중단)
회사는 천재지변, 전쟁, 정전, 시스템 장애 등 불가항력적 사유가 발생한 경우 서비스 제공을 일시적으로 중단할 수 있습니다.

제6조 (회원가입)
① 이용자는 회사가 정한 가입 양식에 따라 회원정보를 기입한 후 이 약관에 동의한다는 의사표시를 함으로써 회원가입을 신청합니다.
② 회사는 위 신청에 대하여 승낙함을 원칙으로 합니다.

제7조 (개인정보보호)
회사는 이용자의 개인정보를 보호하기 위하여 개인정보처리방침을 수립하고 이를 준수합니다.`;

const DEFAULT_PRIVACY = `개인정보처리방침

주식회사 JPJIKGU(이하 "회사")는 개인정보보호법에 따라 이용자의 개인정보 보호 및 권익을 보호하고 개인정보와 관련한 이용자의 고충을 원활하게 처리할 수 있도록 다음과 같은 처리방침을 두고 있습니다.

1. 개인정보의 처리목적
회사는 다음의 목적을 위하여 개인정보를 처리합니다. 처리하고 있는 개인정보는 다음의 목적 이외의 용도로는 이용되지 않습니다.
- 회원 가입의사 확인, 회원제 서비스 제공
- 재화 또는 서비스 제공, 계약서・청구서 발송, 본인인증
- 마케팅 및 광고에의 활용

2. 개인정보의 처리 및 보유기간
① 회사는 법령에 따른 개인정보 보유・이용기간 또는 정보주체로부터 개인정보를 수집시에 동의받은 개인정보 보유・이용기간 내에서 개인정보를 처리・보유합니다.
② 각각의 개인정보 처리 및 보유 기간은 다음과 같습니다.
- 회원가입 정보: 회원탈퇴 시까지
- 거래정보: 5년 (전자상거래법)
- 소비자 불만 또는 분쟁처리 기록: 3년 (전자상거래법)

3. 개인정보의 제3자 제공
회사는 이용자의 개인정보를 원칙적으로 외부에 제공하지 않습니다. 다만, 아래의 경우에는 예외로 합니다.
- 이용자들이 사전에 동의한 경우
- 법령의 규정에 의거하거나, 수사 목적으로 법령에 정해진 절차와 방법에 따라 수사기관의 요구가 있는 경우

4. 개인정보처리의 위탁
회사는 원활한 개인정보 업무처리를 위하여 다음과 같이 개인정보 처리업무를 위탁하고 있습니다.
- 배송업무: 택배사
- 결제처리: PG사

5. 정보주체의 권리・의무 및 행사방법
이용자는 개인정보주체로서 다음과 같은 권리를 행사할 수 있습니다.
- 개인정보 열람 요구
- 개인정보 정정・삭제 요구
- 개인정보 처리정지 요구

6. 개인정보의 안전성 확보조치
회사는 개인정보의 안전성 확보를 위해 다음과 같은 조치를 취하고 있습니다.
- 관리적 조치: 내부관리계획 수립・시행, 정기적 직원 교육
- 기술적 조치: 개인정보처리시스템 등의 접근권한 관리, 보안프로그램 설치
- 물리적 조치: 전산실, 자료보관실 등의 접근통제

7. 개인정보 보호책임자
회사는 개인정보 처리에 관한 업무를 총괄해서 책임지고, 개인정보 처리와 관련한 정보주체의 불만처리 및 피해구제 등을 위하여 아래와 같이 개인정보 보호책임자를 지정하고 있습니다.
- 개인정보 보호책임자: 대표이사
- 연락처: support@jpjikgu.com`;

const DEFAULT_SHIPPING = `배송 안내

1. 배송 방법
- 해외직구 상품: 항공배송 (EMS, 특송)
- 국내 상품: 택배배송

2. 배송 기간
- 해외직구 상품: 결제 완료 후 영업일 기준 7-14일 소요
- 국내 상품: 결제 완료 후 영업일 기준 2-3일 소요
※ 주문 폭주, 기상악화, 통관 지연 등의 사유로 배송이 지연될 수 있습니다.

3. 배송비
- 해외직구 상품: 상품별 배송비 별도 (상품 페이지에서 확인)
- 국내 상품: 50,000원 이상 구매 시 무료배송
- 도서산간 지역: 추가 배송비 발생

4. 통관 안내
- 개인통관고유부호가 필요합니다.
- 관세청 홈페이지에서 발급 가능합니다.
- 구매한도(US$150, 미국 US$200)를 초과할 경우 관세가 부과될 수 있습니다.

5. 배송 추적
- 발송 후 문자/이메일로 운송장 번호를 안내해 드립니다.
- 마이페이지 > 주문내역에서 배송 현황을 확인할 수 있습니다.`;

const DEFAULT_REFUND = `교환/환불 안내

1. 교환・환불이 가능한 경우
- 상품 수령 후 7일 이내 (전자상거래법 제17조)
- 상품이 파손・하자가 있는 경우
- 상품이 주문 내용과 다른 경우

2. 교환・환불이 불가능한 경우
- 고객님의 책임 있는 사유로 상품이 훼손된 경우
- 포장 개봉 후 사용한 경우
- 시간 경과로 재판매가 곤란할 정도로 상품가치가 감소한 경우
- 복제가 가능한 상품의 포장을 훼손한 경우

3. 교환・환불 절차
① 고객센터(1588-0000) 또는 1:1 문의를 통해 접수
② 접수 승인 후 상품 반송
③ 반송 상품 검수
④ 교환 상품 발송 또는 환불 처리

4. 환불 기간
- 신용카드 결제: 카드사 영업일 기준 3-5일
- 실시간 계좌이체: 영업일 기준 3-5일

5. 반품 배송비
- 단순 변심: 고객 부담 (왕복 배송비)
- 상품 하자: 회사 부담

6. 문의처
- 고객센터: 1588-0000
- 운영시간: 평일 09:00 - 18:00 (점심 12:00 - 13:00)
- 이메일: support@jpjikgu.com`;

export default UsageGuide;
