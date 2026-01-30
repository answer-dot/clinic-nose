import { MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const KakaoFloatingButton = () => {
  const { data: settings } = useSiteSettings();

  const handleClick = () => {
    if (settings?.kakao_channel_url) {
      window.open(settings.kakao_channel_url, "_blank", "noopener,noreferrer");
    } else {
      window.open("https://pf.kakao.com/_example", "_blank", "noopener,noreferrer");
    }
  };

  return (
    <button
      onClick={handleClick}
      className="fixed bottom-20 right-4 z-50 w-14 h-14 rounded-full bg-[#FEE500] hover:bg-[#FDD835] shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group"
      aria-label="카카오톡 상담"
    >
      <MessageCircle 
        className="w-7 h-7 text-[#3C1E1E] group-hover:scale-110 transition-transform duration-200" 
        strokeWidth={2.5}
      />
      
      {/* Tooltip */}
      <span className="absolute right-full mr-3 px-3 py-1.5 bg-foreground/90 text-background text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
        카카오톡 상담
      </span>
    </button>
  );
};

export default KakaoFloatingButton;
