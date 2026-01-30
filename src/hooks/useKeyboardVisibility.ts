import { useState, useEffect, useCallback } from 'react';

/**
 * 모바일 키보드 활성화 상태를 감지하는 훅
 * visualViewport API를 사용하여 키보드가 올라오면 감지
 */
export const useKeyboardVisibility = () => {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  const handleResize = useCallback(() => {
    if (!window.visualViewport) return;
    
    // visualViewport 높이가 window 높이보다 작으면 키보드가 올라온 것
    const viewportHeight = window.visualViewport.height;
    const windowHeight = window.innerHeight;
    const threshold = windowHeight * 0.75; // 75% 이하로 줄어들면 키보드가 올라온 것으로 판단
    
    setIsKeyboardVisible(viewportHeight < threshold);
  }, []);

  useEffect(() => {
    // visualViewport API 지원 확인
    if (!window.visualViewport) {
      // 폴백: focus/blur 이벤트 사용
      const handleFocusIn = (e: FocusEvent) => {
        const target = e.target as HTMLElement;
        if (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable
        ) {
          setIsKeyboardVisible(true);
        }
      };

      const handleFocusOut = () => {
        setIsKeyboardVisible(false);
      };

      document.addEventListener('focusin', handleFocusIn);
      document.addEventListener('focusout', handleFocusOut);

      return () => {
        document.removeEventListener('focusin', handleFocusIn);
        document.removeEventListener('focusout', handleFocusOut);
      };
    }

    // visualViewport API 사용
    window.visualViewport.addEventListener('resize', handleResize);
    window.visualViewport.addEventListener('scroll', handleResize);

    // 초기 상태 확인
    handleResize();

    return () => {
      window.visualViewport?.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('scroll', handleResize);
    };
  }, [handleResize]);

  return isKeyboardVisible;
};
