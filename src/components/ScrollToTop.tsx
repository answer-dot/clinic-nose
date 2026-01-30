import { useEffect, RefObject } from "react";
import { useLocation } from "react-router-dom";

interface ScrollToTopProps {
  containerRef: RefObject<HTMLDivElement>;
}

const ScrollToTop = ({ containerRef }: ScrollToTopProps) => {
  const { pathname } = useLocation();

  useEffect(() => {
    // 라우트 변경 시 컨테이너 스크롤을 맨 위로 초기화
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant" // 즉각적으로 이동 (페이지 전환 시 자연스러움)
      });
    }
  }, [pathname, containerRef]);

  return null;
};

export default ScrollToTop;
