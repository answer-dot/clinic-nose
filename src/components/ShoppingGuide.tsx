import { Package, Shield, Clock, AlertCircle } from "lucide-react";

const ShoppingGuide = () => {
  const guides = [
    {
      icon: Package,
      title: "배송 안내",
      content: "일본에서 직접 배송되며, 평균 5-7일 소요됩니다. 통관 상황에 따라 지연될 수 있습니다.",
    },
    {
      icon: Shield,
      title: "정품 보장",
      content: "모든 상품은 일본 공식 매장에서 구매한 100% 정품입니다.",
    },
    {
      icon: Clock,
      title: "교환/반품",
      content: "상품 수령 후 7일 이내 교환/반품 가능합니다. 단, 개봉 후에는 불가합니다.",
    },
    {
      icon: AlertCircle,
      title: "관부가세 안내",
      content: "미화 $150 초과 시 관세 및 부가세가 부과될 수 있습니다.",
    },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-primary rounded-full" />
        <h3 className="text-lg font-bold text-foreground">쇼핑 안내</h3>
      </div>

      <div className="space-y-4">
        {guides.map((guide, index) => (
          <div key={index} className="flex gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
              <guide.icon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground">{guide.title}</h4>
              <p className="text-xs text-muted-foreground mt-0.5">{guide.content}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ShoppingGuide;
