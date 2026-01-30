import { AlertTriangle } from "lucide-react";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const defaultAlcoholWarning = `경고: 지나친 음주는 간암이나 뇌졸중을 일으키며, 임신 중 음주는 기형아 출산 위험을 높입니다.

※ 본 제품은 주류로서 만 19세 미만 청소년에게 판매할 수 없습니다.
※ 부정 불법 거래 방지 및 청소년 보호를 위해 판매자가 신분증을 요구할 수 있습니다.
※ 과도한 음주는 건강에 해롭습니다.`;

const AlcoholWarning = () => {
  const { data: settings } = useSiteSettings();
  const warningText = settings?.alcohol_warning || defaultAlcoholWarning;

  return (
    <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-yellow-800 dark:text-yellow-400 mb-2">
            주류 경고 문구
          </h4>
          <p className="text-xs text-yellow-700 dark:text-yellow-300 whitespace-pre-line leading-relaxed">
            {warningText}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AlcoholWarning;
