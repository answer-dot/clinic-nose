import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEvents } from "@/hooks/useEvents";

const MidEventBanner = () => {
  const { data: events } = useEvents();
  const [currentIndex, setCurrentIndex] = useState(0);

  // 배너 이미지가 있는 활성 이벤트만 필터링
  const bannerEvents = events?.filter(
    (event) => (event as any).banner_image_url && event.is_active
  ) || [];

  const nextSlide = useCallback(() => {
    if (bannerEvents.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % bannerEvents.length);
  }, [bannerEvents.length]);

  const prevSlide = useCallback(() => {
    if (bannerEvents.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + bannerEvents.length) % bannerEvents.length);
  }, [bannerEvents.length]);

  // Auto-slide every 4 seconds
  useEffect(() => {
    if (bannerEvents.length <= 1) return;
    const interval = setInterval(nextSlide, 4000);
    return () => clearInterval(interval);
  }, [nextSlide, bannerEvents.length]);

  // Reset index when events change
  useEffect(() => {
    if (currentIndex >= bannerEvents.length) {
      setCurrentIndex(0);
    }
  }, [bannerEvents.length, currentIndex]);

  if (bannerEvents.length === 0) {
    return null;
  }

  const currentEvent = bannerEvents[currentIndex];

  return (
    <section className="py-3">
      <div className="relative group">
        {/* Banner Container */}
        <div className="relative overflow-hidden rounded-xl mx-4">
          <Link
            to={`/events/${currentEvent.id}`}
            className="block relative aspect-[16/5]"
          >
            <img
              src={(currentEvent as any).banner_image_url}
              alt={currentEvent.title}
              className="w-full h-full object-cover"
            />
            
            {/* Gradient Overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
          </Link>

          {/* Navigation Arrows */}
          {bannerEvents.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  prevSlide();
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/50"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  nextSlide();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/50"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Pagination Indicator */}
          {bannerEvents.length > 1 && (
            <div className="absolute bottom-2 right-3 bg-black/50 backdrop-blur-sm text-white text-xs px-2 py-0.5 rounded-full">
              {String(currentIndex + 1).padStart(2, '0')} / {String(bannerEvents.length).padStart(2, '0')}
            </div>
          )}
        </div>

        {/* Dots Indicator */}
        {bannerEvents.length > 1 && (
          <div className="flex justify-center gap-1.5 mt-2">
            {bannerEvents.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  index === currentIndex
                    ? "bg-primary w-4"
                    : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default MidEventBanner;
