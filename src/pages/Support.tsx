import { ChevronLeft, Phone, Mail, Clock, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const Support = () => {
  const { data: settings } = useSiteSettings();
  
  const phoneNumber = settings?.support_phone || "1588-0000";
  const email = settings?.support_email || "support@jpjikgu.com";
  const operatingHours = settings?.operating_hours || "평일 09:00 - 18:00";
  const kakaoUrl = settings?.kakao_channel_url;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link to="/" className="p-1">
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-lg font-bold">고객센터</h1>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {/* Contact Info */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="font-bold text-lg mb-4">연락처</h2>
          <div className="space-y-4">
            {/* Phone - tel: link */}
            <a 
              href={`tel:${phoneNumber.replace(/-/g, "")}`}
              className="flex items-center gap-3 hover:bg-muted/50 -mx-2 px-2 py-2 rounded-lg transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Phone className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">전화 상담</p>
                <p className="font-semibold text-primary">{phoneNumber}</p>
              </div>
            </a>
            
            {/* Email - mailto: link */}
            <a 
              href={`mailto:${email}`}
              className="flex items-center gap-3 hover:bg-muted/50 -mx-2 px-2 py-2 rounded-lg transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">이메일 문의</p>
                <p className="font-semibold text-primary">{email}</p>
              </div>
            </a>

            {/* KakaoTalk */}
            {kakaoUrl && (
              <a 
                href={kakaoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 hover:bg-muted/50 -mx-2 px-2 py-2 rounded-lg transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">카카오톡 상담</p>
                  <p className="font-semibold text-yellow-600">카카오 채널</p>
                </div>
              </a>
            )}
          </div>
        </div>

        {/* Business Hours */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="font-bold text-lg mb-4">상담 시간</h2>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">{operatingHours.split("/")[0]?.trim() || "평일 09:00 - 18:00"}</p>
              <p className="text-sm text-muted-foreground">점심시간 12:00 - 13:00</p>
              <p className="text-sm text-muted-foreground">주말 및 공휴일 휴무</p>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="space-y-3">
          <Link
            to="/inquiry"
            className="block bg-primary text-primary-foreground rounded-xl p-4 text-center font-semibold hover:bg-primary/90 transition-colors"
          >
            1:1 문의하기
          </Link>
          <Link
            to="/faq"
            className="block bg-muted text-foreground rounded-xl p-4 text-center font-semibold hover:bg-muted/80 transition-colors"
          >
            자주 묻는 질문 보기
          </Link>
          <Link
            to="/usage-guide"
            className="block bg-muted text-foreground rounded-xl p-4 text-center font-semibold hover:bg-muted/80 transition-colors"
          >
            이용안내
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Support;
