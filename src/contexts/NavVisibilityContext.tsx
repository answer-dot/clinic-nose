import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";

interface NavVisibilityContextType {
  isNavVisible: boolean;
  setScrollContainer: (container: HTMLElement | null) => void;
  scrollContainer: HTMLElement | null;
}

const NavVisibilityContext = createContext<NavVisibilityContextType>({
  isNavVisible: true,
  setScrollContainer: () => {},
  scrollContainer: null,
});

export const useNavVisibility = () => useContext(NavVisibilityContext);

interface NavVisibilityProviderProps {
  children: React.ReactNode;
}

export const NavVisibilityProvider: React.FC<NavVisibilityProviderProps> = ({ children }) => {
  const [isNavVisible, setIsNavVisible] = useState(true);
  const [scrollContainer, setScrollContainerState] = useState<HTMLElement | null>(null);
  const scrollContainerRef = useRef<HTMLElement | null>(null);
  const lastScrollY = useRef(0);
  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);
  const threshold = 8;

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const currentScrollY = container.scrollTop;
    const scrollDelta = currentScrollY - lastScrollY.current;

    // Clear existing timeout
    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current);
    }

    // Determine visibility based on scroll direction
    if (scrollDelta > threshold) {
      // Scrolling down - hide nav
      setIsNavVisible(false);
    } else if (scrollDelta < -threshold) {
      // Scrolling up - show nav
      setIsNavVisible(true);
    }

    lastScrollY.current = currentScrollY;

    // Show nav when scroll stops
    scrollTimeout.current = setTimeout(() => {
      setIsNavVisible(true);
    }, 1500);
  }, []);

  const setScrollContainer = useCallback((container: HTMLElement | null) => {
    // Remove listener from previous container
    if (scrollContainerRef.current) {
      scrollContainerRef.current.removeEventListener("scroll", handleScroll);
    }

    scrollContainerRef.current = container;
    setScrollContainerState(container); // Update state for context consumers

    // Add listener to new container
    if (container) {
      container.addEventListener("scroll", handleScroll, { passive: true });
      lastScrollY.current = container.scrollTop;
    }
  }, [handleScroll]);

  useEffect(() => {
    return () => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.removeEventListener("scroll", handleScroll);
      }
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }
    };
  }, [handleScroll]);

  return (
    <NavVisibilityContext.Provider value={{ isNavVisible, setScrollContainer, scrollContainer }}>
      {children}
    </NavVisibilityContext.Provider>
  );
};
