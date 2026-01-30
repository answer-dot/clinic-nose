import { cn } from "@/lib/utils";

interface ImageUploadGuideProps {
  variant: "thumbnail" | "detail" | "banner";
  className?: string;
}

/**
 * 공통 이미지 업로드 가이드 컴포넌트
 * 반반 레이아웃 최적화 기준으로 통일된 가이드를 제공합니다.
 * 
 * @param variant - "thumbnail" (일반 상품 썸네일용), "detail" (상세페이지용), "banner" (배너용 16:9)
 */
export const ImageUploadGuide = ({ variant, className }: ImageUploadGuideProps) => {
  const getContent = () => {
    switch (variant) {
      case "thumbnail":
        return {
          label: "일반 상품 썸네일",
          desc: "한 줄에 2개(Grid) 노출되므로, 가로 400~500px의 1:1 정방형을 권장합니다.",
        };
      case "banner":
        return {
          label: "배너 이미지",
          desc: "한 줄에 1개(Full Width) 노출되므로, 가로 800px / 세로 450px (16:9 비율)을 권장합니다.",
        };
      case "detail":
      default:
        return {
          label: "상세페이지 이미지",
          desc: "한 줄에 1개(Full Width) 노출되므로, 가로 800px의 세로가 긴 형태를 권장합니다.",
        };
    }
  };

  const content = getContent();

  return (
    <div className={cn(
      "p-2.5 bg-muted/50 rounded-lg border border-border/50 w-full overflow-hidden",
      className
    )}>
      <p className="text-xs leading-relaxed text-muted-foreground break-words whitespace-normal">
        <span className="text-foreground font-medium block mb-1">💡 이미지 가이드</span>
        <span className="font-medium">▶ {content.label}:</span>{" "}
        <span className="break-words">{content.desc}</span>
      </p>
    </div>
  );
};

export default ImageUploadGuide;
