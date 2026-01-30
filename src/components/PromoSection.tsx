import { Truck, Shield, Clock, MessageCircle } from "lucide-react";

const benefits = [
  { id: 1, icon: Truck, title: "빠른 배송", desc: "평균 5-7일 배송" },
  { id: 2, icon: Shield, title: "100% 정품", desc: "일본 공식 제품만" },
  { id: 3, icon: Clock, title: "24시간 상담", desc: "언제든 문의 가능" },
  { id: 4, icon: MessageCircle, title: "친절 CS", desc: "한국어 지원" },
];

const PromoSection = () => {
  return (
    <section className="px-4 py-10 bg-secondary/30">
      <div className="grid grid-cols-4 gap-2">
        {benefits.map((benefit) => {
          const IconComponent = benefit.icon;
          return (
            <div key={benefit.id} className="flex flex-col items-center text-center gap-1">
              <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center shadow-sm">
                <IconComponent className="w-5 h-5 text-primary" />
              </div>
              <span className="text-[10px] font-medium text-foreground">{benefit.title}</span>
              <span className="text-[9px] text-muted-foreground">{benefit.desc}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default PromoSection;
