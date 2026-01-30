import { useRef, useState, useCallback } from "react";
import { cn } from "@/lib/utils";

interface ChipItem {
  id: string;
  label: string;
}

interface ChipSliderProps {
  items: ChipItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}

/**
 * 공통 칩 슬라이더 컴포넌트
 * 사이트 전체에서 동일한 탭/칩 디자인을 유지하기 위해 사용
 * - 카테고리 페이지
 * - 메인 페이지 인기상품
 * - FAQ 페이지
 * - 이용안내 페이지
 */
const ChipSlider = ({ items, activeId, onSelect, className }: ChipSliderProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
    scrollRef.current.style.cursor = 'grabbing';
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollRef.current.scrollLeft = scrollLeft - walk;
  }, [isDragging, startX, scrollLeft]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    if (scrollRef.current) {
      scrollRef.current.style.cursor = 'grab';
    }
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!scrollRef.current) return;
    if (e.deltaY !== 0) {
      e.preventDefault();
      scrollRef.current.scrollLeft += e.deltaY * 0.4;
    }
  }, []);

  return (
    <div className={cn("overflow-hidden", className)}>
      <div 
        ref={scrollRef}
        className="flex scrollbar-hide select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{
          display: 'flex',
          gap: '8px',
          paddingLeft: '16px',
          paddingRight: '16px',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          scrollSnapType: 'x proximity',
          scrollBehavior: 'smooth',
          scrollPaddingLeft: '16px',
          touchAction: 'pan-x',
          overscrollBehaviorX: 'contain',
          cursor: 'grab',
        }}
      >
        {items.map((item) => {
          const isActive = activeId === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => !isDragging && onSelect(item.id)}
              className={cn(
                "flex-shrink-0 px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-all border",
                isActive
                  ? "bg-[#1a1a1a] text-white border-[#1a1a1a]"
                  : "bg-white text-[#666666] border-[#e5e5e5] hover:border-[#999999]"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ChipSlider;
