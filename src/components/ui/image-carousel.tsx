
import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

interface ImageCarouselProps {
  images: string[];
  alt: string;
  onImageClick?: (imageUrl: string, imageIndex: number) => void;
  className?: string;
  height?: string;
}

export const ImageCarousel = ({ images, alt, onImageClick, className, height = "h-40" }: ImageCarouselProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  if (!images || images.length === 0) {
    return null;
  }

  // Se só há uma imagem, exibe diretamente
  if (images.length === 1) {
    return (
      <div className="relative overflow-hidden rounded-xl">
        <img
          ref={imageRef}
          src={images[0]}
          alt={alt}
          className={cn(`w-full ${height} object-contain bg-gray-50 cursor-pointer hover:scale-105 transition-transform duration-300 rounded-xl`, className)}
          onClick={() => onImageClick?.(images[0], 0)}
          onError={(e) => {
            e.currentTarget.src = 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=400&h=400&fit=crop';
          }}
          tabIndex={0}
        />
      </div>
    );
  }

  const nextImage = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const previousImage = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  // Touch gesture handling for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStartX || !touchEndX) return;
    
    const distance = touchStartX - touchEndX;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe && images.length > 1) {
      nextImage();
    }
    if (isRightSwipe && images.length > 1) {
      previousImage();
    }
    
    setTouchStartX(null);
    setTouchEndX(null);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        previousImage();
      } else if (e.key === 'ArrowRight') {
        nextImage();
      }
    };

    if (imageRef.current) {
      imageRef.current.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      if (imageRef.current) {
        imageRef.current.removeEventListener('keydown', handleKeyDown);
      }
    };
  }, []);

  return (
    <div 
      className="relative group overflow-hidden rounded-xl"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <img
        ref={imageRef}
        src={images[currentIndex]}
        alt={`${alt} - Image ${currentIndex + 1}`}
        className={cn(`w-full ${height} object-contain bg-gray-50 cursor-pointer hover:scale-105 transition-transform duration-300 rounded-xl`, className)}
        onClick={() => onImageClick?.(images[currentIndex], currentIndex)}
        onError={(e) => {
          e.currentTarget.src = 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=400&h=400&fit=crop';
        }}
        tabIndex={0}
      />
      
      {/* Navigation buttons - Enhanced for mobile */}
      {images.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="sm"
            className="absolute left-2 top-1/2 -translate-y-1/2 w-12 h-12 p-0 bg-black/80 hover:bg-black/95 text-white rounded-full transition-all duration-200 shadow-xl border border-white/20 backdrop-blur-sm z-10 active:scale-95 touch-manipulation"
            onClick={(e) => {
              e.stopPropagation();
              previousImage();
            }}
            aria-label="Previous image"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-12 p-0 bg-black/80 hover:bg-black/95 text-white rounded-full transition-all duration-200 shadow-xl border border-white/20 backdrop-blur-sm z-10 active:scale-95 touch-manipulation"
            onClick={(e) => {
              e.stopPropagation();
              nextImage();
            }}
            aria-label="Next image"
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </>
      )}
      
      {/* Image indicators - Enhanced for mobile */}
      {images.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 bg-black/60 px-4 py-2 rounded-full backdrop-blur-sm">
          {images.map((_, index) => (
            <button
              key={index}
              className={cn(
                "w-3 h-3 rounded-full transition-all duration-200 border border-white/30 touch-manipulation",
                index === currentIndex 
                  ? "bg-white scale-125 shadow-sm" 
                  : "bg-white/60 hover:bg-white/80 active:scale-110"
              )}
              onClick={(e) => {
                e.stopPropagation();
                setCurrentIndex(index);
              }}
              aria-label={`Go to image ${index + 1}`}
            />
          ))}
        </div>
      )}
      
      {/* Image counter for multiple images */}
      {images.length > 1 && (
        <div className="absolute top-3 right-3 bg-black/60 text-white text-sm px-2 py-1 rounded-full backdrop-blur-sm">
          {currentIndex + 1}/{images.length}
        </div>
      )}
    </div>
  );
};
