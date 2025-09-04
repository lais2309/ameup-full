
import React, { useEffect, useState } from "react";

interface WaitingScreenProps {
  onComplete: () => Promise<void>;
  timeoutMs?: number;
  message?: string;
}

const WaitingScreen: React.FC<WaitingScreenProps> = ({
  onComplete,
  timeoutMs = 2000,
  message = "Aguarde enquanto preparamos suas recomendações..."
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    const endTime = startTime + timeoutMs;
    
    const updateProgress = () => {
      const currentTime = Date.now();
      const newProgress = Math.min(100, ((currentTime - startTime) / timeoutMs) * 100);
      setProgress(newProgress);
      
      if (currentTime < endTime) {
        requestAnimationFrame(updateProgress);
      } else {
        // When the timeout is complete, call onComplete
        // Make sure to handle the Promise correctly
        onComplete().catch(error => {
          console.error("Error in onComplete:", error);
        });
      }
    };
    
    const animationId = requestAnimationFrame(updateProgress);
    
    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [timeoutMs, onComplete]);

  return (
    <div className="flex flex-col items-center justify-center p-12">
      <div className="w-24 h-24 border-t-4 border-primary border-solid rounded-full animate-spin mb-6"></div>
      <h3 className="text-xl font-medium text-center mb-4">{message}</h3>
      <div className="w-full max-w-md h-2 bg-gray-200 rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary transition-all duration-300 ease-in-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

export default WaitingScreen;
