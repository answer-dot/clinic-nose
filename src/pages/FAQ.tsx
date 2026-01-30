import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useFaqs } from "@/hooks/useFaqs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import ChipSlider from "@/components/ChipSlider";

// FAQ 카테고리 정의
const FAQ_CATEGORIES = [
  { value: "all", label: "전체" },
  { value: "shipping", label: "배송/통관" },
  { value: "order", label: "주문/결제" },
  { value: "adult", label: "주류/성인인증" },
  { value: "cancel", label: "취소/반품" },
  { value: "member", label: "회원/기타" },
] as const;

// 카테고리 코드를 라벨로 변환
const getCategoryLabel = (category: string | null) => {
  const found = FAQ_CATEGORIES.find((c) => c.value === category);
  return found ? found.label : "기타";
};

// 카테고리별 배지 색상
const getCategoryColor = (category: string | null) => {
  switch (category) {
    case "shipping":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "order":
      return "bg-green-100 text-green-700 border-green-200";
    case "adult":
      return "bg-purple-100 text-purple-700 border-purple-200";
    case "cancel":
      return "bg-orange-100 text-orange-700 border-orange-200";
    case "member":
      return "bg-gray-100 text-gray-700 border-gray-200";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

// ChipSlider용 아이템 변환
const chipItems = FAQ_CATEGORIES.map(c => ({
  id: c.value,
  label: c.label,
}));

const FAQ = () => {
  const { data: faqs, isLoading } = useFaqs(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // 선택된 카테고리로 FAQ 필터링
  const filteredFaqs = faqs?.filter((faq) => {
    if (selectedCategory === "all") return true;
    return faq.category === selectedCategory;
  });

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
          <h1 className="text-lg font-bold">자주 묻는 질문</h1>
        </div>
      </div>

      {/* Category Chips - 공통 컴포넌트 사용 */}
      <div className="sticky top-[52px] bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border z-10 py-3">
        <ChipSlider
          items={chipItems}
          activeId={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </div>

      {/* Content */}
      <div className="p-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
        ) : filteredFaqs && filteredFaqs.length > 0 ? (
          <Accordion type="single" collapsible className="space-y-2">
            {filteredFaqs.map((faq) => (
              <AccordionItem
                key={faq.id}
                value={faq.id}
                className="border border-border rounded-lg px-4 bg-card"
              >
                <AccordionTrigger className="text-left hover:no-underline py-4">
                  <div className="flex flex-col items-start gap-2 pr-4">
                    <Badge
                      variant="outline"
                      className={`text-xs font-normal ${getCategoryColor(faq.category)}`}
                    >
                      {getCategoryLabel(faq.category)}
                    </Badge>
                    <span className="font-medium text-foreground">
                      Q. {faq.question}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4 whitespace-pre-wrap">
                  A. {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            {selectedCategory === "all"
              ? "등록된 FAQ가 없습니다."
              : `[${getCategoryLabel(selectedCategory)}] 카테고리에 등록된 FAQ가 없습니다.`}
          </div>
        )}
      </div>
    </div>
  );
};

export default FAQ;
