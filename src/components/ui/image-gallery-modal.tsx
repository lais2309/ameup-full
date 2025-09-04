
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';

interface ImageGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: string[];
  initialIndex?: number;
  alt: string;
}

export const ImageGalleryModal = ({ isOpen, onClose, images, initialIndex = 0, alt }: ImageGalleryModalProps) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const isMobile = useIsMobile();

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          previousImage();
          break;
        case 'ArrowRight':
          e.preventDefault();
          nextImage();
          break;
      }
    };

    const handleBodyScroll = () => {
      if (isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = 'unset';
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      handleBodyScroll();
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !images || images.length === 0) return null;

  const nextImage = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const previousImage = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const startX = touch.clientX;
    
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      const endX = touch.clientX;
      const deltaX = startX - endX;

      if (Math.abs(deltaX) > 50) { // Minimum swipe distance
        if (deltaX > 0) {
          nextImage();
        } else {
          previousImage();
        }
      }

      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };

    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);
  };

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 animate-fade-in"
      onClick={onClose}
    >
      <div className="relative max-w-[90vw] max-h-[80vh] w-full p-4">
        {/* Close button */}
        <Button
          variant="ghost"
          size="sm"
          className="absolute -top-2 -right-2 z-10 bg-black/20 hover:bg-black/40 text-white rounded-full w-8 h-8 p-0"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>

        {/* Navigation buttons */}
        {images.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-black/20 hover:bg-black/40 text-white rounded-full w-10 h-10 p-0"
              onClick={(e) => {
                e.stopPropagation();
                previousImage();
              }}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-black/20 hover:bg-black/40 text-white rounded-full w-10 h-10 p-0"
              onClick={(e) => {
                e.stopPropagation();
                nextImage();
              }}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </>
        )}
        
        {/* Main image */}
        <img
          src={images[currentIndex]}
          alt={`${alt} - Image ${currentIndex + 1} of ${images.length}`}
          className="max-w-full max-h-full object-contain rounded-lg animate-scale-in mx-auto"
          style={{ maxWidth: '90vw', maxHeight: '80vh' }}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={handleTouchStart}
          onError={(e) => {
            e.currentTarget.src = 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=800&h=800&fit=crop';
          }}
        />

        {/* Image counter and thumbnails */}
        {images.length > 1 && (
          <>
            {/* Counter */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
              {currentIndex + 1} / {images.length}
            </div>

            {/* Thumbnail navigation */}
            <div className={cn(
              "absolute bottom-16 left-1/2 -translate-x-1/2 flex bg-black/30 rounded-lg overflow-x-auto transition-all duration-300",
              isMobile ? "gap-3 p-3 max-w-sm" : "gap-2 p-2 max-w-xs"
            )}>
              {images.slice(0, isMobile ? 4 : 5).map((image, index) => (
                <button
                  key={index}
                  className={cn(
                    "flex-shrink-0 rounded border-2 overflow-hidden transition-all duration-200 shadow-sm",
                    isMobile ? "w-14 h-14" : "w-12 h-12",
                    index === currentIndex 
                      ? "border-white shadow-lg scale-105" 
                      : "border-transparent opacity-70 hover:opacity-90 hover:scale-102"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentIndex(index);
                  }}
                >
                  <img
                    src={image}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=100&h=100&fit=crop';
                    }}
                  />
                </button>
              ))}
              {images.length > (isMobile ? 4 : 5) && (
                <div className={cn(
                  "flex-shrink-0 rounded border-2 border-transparent bg-black/50 flex items-center justify-center text-white text-xs font-medium",
                  isMobile ? "w-14 h-14" : "w-12 h-12"
                )}>
                  +{images.length - (isMobile ? 4 : 5)}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
