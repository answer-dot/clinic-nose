import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Lock, LogIn, X } from "lucide-react";

interface AdultLoginPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
}

/**
 * 성인 상품 로그인 유도 모달
 * 비로그인 사용자가 성인 상품을 클릭했을 때 표시
 */
const AdultLoginPromptModal = ({ isOpen, onClose, onLogin }: AdultLoginPromptModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[calc(100%-40px)] sm:max-w-sm mx-auto rounded-2xl shadow-2xl z-[70] p-0 overflow-hidden">
        {/* 상단 헤더 - 빨간색 그라데이션 */}
        <div className="bg-gradient-to-br from-red-500 to-red-600 py-8 px-6">
          <div className="flex flex-col items-center justify-center text-center gap-3">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg">
              <Lock className="w-10 h-10 text-white" />
            </div>
            <DialogHeader className="text-center space-y-2">
              <DialogTitle className="text-2xl font-bold text-white tracking-tight">
                성인 인증이 필요합니다
              </DialogTitle>
              <DialogDescription className="text-red-100 text-base">
                이 상품은 만 19세 이상만 구매할 수 있습니다
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        {/* 본문 영역 - 중앙 정렬 */}
        <div className="flex flex-col items-center text-center px-6 py-6 space-y-5">
          {/* 안내 문구 */}
          <p className="text-muted-foreground text-sm leading-relaxed">
            로그인 후 성인 인증을 진행해주세요.
          </p>

          {/* 19+ Badge - 중앙 정렬 */}
          <div className="inline-flex items-center gap-3 px-5 py-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md">
              19
            </div>
            <span className="text-base text-red-700 dark:text-red-400 font-semibold">
              19세 미만 판매금지
            </span>
          </div>

          {/* 버튼 영역 - 동일 너비로 나란히 */}
          <div className="flex gap-3 w-full pt-2">
            <Button 
              variant="outline" 
              onClick={onClose} 
              className="flex-1 h-12 text-base rounded-xl"
            >
              <X className="w-5 h-5 mr-2" />
              닫기
            </Button>
            <Button 
              onClick={onLogin} 
              className="flex-1 h-12 text-base rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 shadow-lg"
            >
              <LogIn className="w-5 h-5 mr-2" />
              로그인하기
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdultLoginPromptModal;
