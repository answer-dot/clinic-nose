import { Lock, MessageCircle, Send, Webhook, Mail, Crown, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface PremiumFeature {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  status: 'locked' | 'coming_soon' | 'inquiry';
  benefits: string[];
}

const premiumFeatures: PremiumFeature[] = [
  {
    id: 'kakao_alimtalk',
    name: '카카오 알림톡',
    description: '주문 완료, 배송 알림을 카카오톡으로 자동 발송',
    icon: MessageCircle,
    status: 'inquiry',
    benefits: [
      '주문 완료 시 자동 알림',
      '배송 시작/완료 알림',
      '맞춤 템플릿 설정',
    ],
  },
  {
    id: 'sms_auto',
    name: 'SMS 자동 발송',
    description: '주문/배송 상태 변경 시 SMS 자동 발송',
    icon: Send,
    status: 'inquiry',
    benefits: [
      '주문 확인 SMS',
      '배송 추적 정보 발송',
      '프로모션 문자 발송',
    ],
  },
  {
    id: 'webhook',
    name: '웹훅 연동',
    description: '외부 시스템과 실시간 데이터 연동',
    icon: Webhook,
    status: 'coming_soon',
    benefits: [
      'ERP 시스템 연동',
      '재고 관리 자동화',
      '커스텀 워크플로우',
    ],
  },
  {
    id: 'email_marketing',
    name: '이메일 마케팅',
    description: '자동화된 이메일 캠페인 발송',
    icon: Mail,
    status: 'coming_soon',
    benefits: [
      '장바구니 이탈 리마인더',
      '리뷰 요청 자동화',
      '프로모션 이메일',
    ],
  },
];

const PremiumFeaturesSection = () => {
  const handleInquiry = (featureName: string) => {
    toast.info(
      `'${featureName}' 기능에 대해 문의해주세요.\n\n카카오톡 채널 또는 고객센터로 연락 부탁드립니다.`,
      { duration: 5000 }
    );
  };

  const getStatusBadge = (status: PremiumFeature['status']) => {
    const baseClass = "flex-shrink-0 whitespace-nowrap text-xs px-2 py-0.5";
    switch (status) {
      case 'locked':
        return <Badge variant="secondary" className={`${baseClass} bg-gray-200 text-gray-600`}><Lock className="w-3 h-3 mr-1 flex-shrink-0" /> 잠금</Badge>;
      case 'coming_soon':
        return <Badge variant="outline" className={`${baseClass} border-blue-300 text-blue-600`}>출시 예정</Badge>;
      case 'inquiry':
        return <Badge className={`${baseClass} bg-amber-100 text-amber-700 hover:bg-amber-200`}><Crown className="w-3 h-3 mr-1 flex-shrink-0" /> 프리미엄</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
        <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
          <Crown className="w-6 h-6 text-amber-600" />
        </div>
        <div>
          <h3 className="font-bold text-lg">프리미엄 기능</h3>
          <p className="text-sm text-muted-foreground">
            비즈니스 성장을 위한 고급 기능을 활성화하세요
          </p>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {premiumFeatures.map((feature) => (
          <Card 
            key={feature.id} 
            className="relative overflow-hidden border-dashed hover:border-primary/50 transition-colors"
          >
            {/* Locked Overlay */}
            <div className="absolute inset-0 bg-background/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
              <div className="text-center p-4">
                <Lock className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p className="text-xs text-muted-foreground mb-3">이 기능은 별도 문의가 필요합니다</p>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => handleInquiry(feature.name)}
                  className="gap-2"
                >
                  <ExternalLink className="w-3 h-3" />
                  문의하기
                </Button>
              </div>
            </div>

            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                    <feature.icon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base truncate">{feature.name}</CardTitle>
                    <CardDescription className="text-xs line-clamp-2">{feature.description}</CardDescription>
                  </div>
                </div>
                {getStatusBadge(feature.status)}
              </div>
            </CardHeader>
            <CardContent>
              <ul className="text-xs text-muted-foreground space-y-1">
                {feature.benefits.map((benefit, idx) => (
                  <li key={idx} className="flex items-center gap-1.5">
                    <span className="w-1 h-1 bg-muted-foreground rounded-full" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CTA */}
      <div className="p-4 bg-muted/50 rounded-lg text-center">
        <p className="text-sm text-muted-foreground mb-2">
          프리미엄 기능에 관심이 있으신가요?
        </p>
        <Button 
          variant="default" 
          onClick={() => handleInquiry('프리미엄 기능 전체')}
          className="gap-2"
        >
          <MessageCircle className="w-4 h-4" />
          기능 문의하기
        </Button>
      </div>
    </div>
  );
};

export default PremiumFeaturesSection;
