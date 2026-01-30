import { useState, useEffect, useRef } from "react";
import { useBanners } from "@/hooks/useBanners";
import heroBanner1 from "@/assets/hero-banner-1.jpg";
import heroBanner2 from "@/assets/hero-banner-2.jpg";
// Fallback banners when no DB banners exist
const fallbackBanners = [
  {
    id: "fallback-1",
    image_url: heroBanner1,
    link_url: null,
    is_active: true,
    display_order: 1,
    title: null,
    description: null,
  },
  {
    id: "fallback-2",
    image_url: heroBanner2,
    link_url: null,
    is_active: true,
    display_order: 2,
    title: null,
    description: null,
  },
];

const HeroBanner = () => {
  const { data: dbBanners, isLoading } = useBanners();
  const [currentSlide, setCurrentSlide] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const dragStartSlide = useRef(0);

  // Use DB banners if available, otherwise fallback
  const banners = dbBanners && dbBanners.length > 0 ? dbBanners : fallbackBanners;

  useEffect(() => {
    if (banners.length <= 1) return;
    
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  // Reset slide when banners change
  useEffect(() => {
    setCurrentSlide(0);
  }, [dbBanners]);

  const hasMultipleBanners = banners.length > 1;

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!hasMultipleBanners) return;
    isDragging.current = true;
    startX.current = e.clientX;
    dragStartSlide.current = currentSlide;
    e.preventDefault();
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !hasMultipleBanners) return;
    e.preventDefault();
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!isDragging.current || !hasMultipleBanners) return;
    isDragging.current = false;
    
    const diff = startX.current - e.clientX;
    const threshold = 50; // minimum drag distance to trigger slide change
    
    if (diff > threshold) {
      // Dragged left - go to next slide
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    } else if (diff < -threshold) {
      // Dragged right - go to previous slide
      setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
    }
  };

  const handleMouseLeave = () => {
    isDragging.current = false;
  };

  // Touch handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultipleBanners) return;
    startX.current = e.touches[0].clientX;
    dragStartSlide.current = currentSlide;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultipleBanners) return;
    
    const diff = startX.current - e.changedTouches[0].clientX;
    const threshold = 50;
    
    if (diff > threshold) {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    } else if (diff < -threshold) {
      setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full aspect-square bg-muted animate-pulse" />
    );
  }


  return (
    <div 
      ref={containerRef}
      className="relative w-full overflow-hidden aspect-square cursor-grab active:cursor-grabbing select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`flex h-full ${hasMultipleBanners ? "transition-transform duration-500 ease-out" : ""}`}
        style={{ transform: hasMultipleBanners ? `translateX(-${currentSlide * 100}%)` : undefined }}
      >
        {banners.map((banner) => (
          <div key={banner.id} className="w-full flex-shrink-0 relative h-full">
            {banner.link_url ? (
              <a href={banner.link_url} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                <img
                  src={banner.image_url}
                  alt={banner.title || "배너"}
                  className="w-full h-full object-cover"
                />
              </a>
            ) : (
              <img
                src={banner.image_url}
                alt={banner.title || "배너"}
                className="w-full h-full object-cover"
              />
            )}
            
            {/* Text Overlay with Gradient */}
            {(banner.title || banner.description) && (
              <div className="absolute inset-0 pointer-events-none">
                {/* Dark gradient at bottom for text readability - extended higher */}
                <div 
                  className="absolute bottom-0 left-0 right-0 h-2/3"
                  style={{ 
                    background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 50%, transparent 100%)' 
                  }}
                />
                
                {/* Text Content - positioned higher with more padding */}
                <div className="absolute text-white text-left px-6" style={{ bottom: '18%' }}>
                  {banner.title && (
                    <h2 className="text-xl sm:text-2xl font-bold drop-shadow-lg leading-tight mb-3">
                      {banner.title}
                    </h2>
                  )}
                  {banner.description && (
                    <p className="text-sm sm:text-base drop-shadow-md opacity-90">
                      {banner.description}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      
      
      {/* Pagination Dots - Bottom Center */}
      {hasMultipleBanners && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                currentSlide === index
                  ? "bg-background w-6"
                  : "bg-background/50 hover:bg-background/70"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Slide Counter */}
      {hasMultipleBanners && (
        <div className="absolute bottom-4 right-6 bg-foreground/60 text-background text-xs px-2 py-1 rounded-full font-medium">
          {currentSlide + 1}/{banners.length}
        </div>
      )}
    </div>
  );
};

export default HeroBanner;
