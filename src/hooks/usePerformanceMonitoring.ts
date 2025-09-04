import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';

interface PerformanceMetrics {
  pageLoadTime: number;
  firstContentfulPaint: number;
  firstInputDelay: number;
  cumulativeLayoutShift: number;
  timeToInteractive: number;
  memoryUsage: number;
  connectionType: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
}

interface PerformanceAlert {
  id: string;
  type: 'slow_load' | 'high_memory' | 'poor_connection' | 'layout_shift';
  severity: 'low' | 'medium' | 'high';
  message: string;
  timestamp: number;
  metrics: Partial<PerformanceMetrics>;
}

interface PerformanceThresholds {
  pageLoadTime: number; // ms
  firstContentfulPaint: number; // ms
  firstInputDelay: number; // ms
  cumulativeLayoutShift: number; // score
  memoryUsage: number; // MB
}

// Performance thresholds for alerts
const DEFAULT_THRESHOLDS: PerformanceThresholds = {
  pageLoadTime: 3000, // 3 seconds
  firstContentfulPaint: 1800, // 1.8 seconds
  firstInputDelay: 100, // 100ms
  cumulativeLayoutShift: 0.1, // CLS score
  memoryUsage: 100, // 100MB
};

export const usePerformanceMonitoring = (customThresholds?: Partial<PerformanceThresholds>) => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  
  const thresholds = useMemo(() => ({
    ...DEFAULT_THRESHOLDS,
    ...customThresholds
  }), [customThresholds]);

  // Get device type
  const getDeviceType = useCallback((): 'mobile' | 'tablet' | 'desktop' => {
    const width = window.innerWidth;
    if (width < 768) return 'mobile';
    if (width < 1024) return 'tablet';
    return 'desktop';
  }, []);

  // Get connection information
  const getConnectionType = useCallback((): string => {
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    return connection?.effectiveType || 'unknown';
  }, []);

  // Collect performance metrics
  const collectMetrics = useCallback((): Promise<PerformanceMetrics> => {
    return new Promise((resolve) => {
      // Wait for performance entries to be available
      setTimeout(() => {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        const paint = performance.getEntriesByType('paint');
        
        const firstContentfulPaint = paint.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0;
        const pageLoadTime = navigation?.loadEventEnd - navigation?.fetchStart || 0;
        
        // Get memory usage if available
        const memoryInfo = (performance as any).memory;
        const memoryUsage = memoryInfo ? memoryInfo.usedJSHeapSize / 1024 / 1024 : 0; // Convert to MB
        
        // Get CLS from layout shift entries
        let cumulativeLayoutShift = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.entryType === 'layout-shift' && !(entry as any).hadRecentInput) {
              cumulativeLayoutShift += (entry as any).value;
            }
          }
        });
        
        try {
          observer.observe({ entryTypes: ['layout-shift'] });
          // Stop observing after 5 seconds
          setTimeout(() => observer.disconnect(), 5000);
        } catch (e) {
          // Layout shift API not supported
        }

        const metrics: PerformanceMetrics = {
          pageLoadTime,
          firstContentfulPaint,
          firstInputDelay: 0, // Will be updated by FID observer
          cumulativeLayoutShift,
          timeToInteractive: pageLoadTime, // Simplified approximation
          memoryUsage,
          connectionType: getConnectionType(),
          deviceType: getDeviceType(),
        };

        resolve(metrics);
      }, 1000);
    });
  }, [getConnectionType, getDeviceType]);

  // Generate alerts based on metrics
  const generateAlerts = useCallback((metrics: PerformanceMetrics): PerformanceAlert[] => {
    const newAlerts: PerformanceAlert[] = [];
    
    if (metrics.pageLoadTime > thresholds.pageLoadTime) {
      newAlerts.push({
        id: `slow_load_${Date.now()}`,
        type: 'slow_load',
        severity: metrics.pageLoadTime > thresholds.pageLoadTime * 2 ? 'high' : 'medium',
        message: `Página carregou em ${(metrics.pageLoadTime / 1000).toFixed(1)}s (limite: ${(thresholds.pageLoadTime / 1000).toFixed(1)}s)`,
        timestamp: Date.now(),
        metrics: { pageLoadTime: metrics.pageLoadTime },
      });
    }

    if (metrics.firstContentfulPaint > thresholds.firstContentfulPaint) {
      newAlerts.push({
        id: `fcp_${Date.now()}`,
        type: 'slow_load',
        severity: 'medium',
        message: `Primeiro conteúdo visível em ${(metrics.firstContentfulPaint / 1000).toFixed(1)}s`,
        timestamp: Date.now(),
        metrics: { firstContentfulPaint: metrics.firstContentfulPaint },
      });
    }

    if (metrics.memoryUsage > thresholds.memoryUsage) {
      newAlerts.push({
        id: `memory_${Date.now()}`,
        type: 'high_memory',
        severity: metrics.memoryUsage > thresholds.memoryUsage * 2 ? 'high' : 'medium',
        message: `Uso de memória elevado: ${metrics.memoryUsage.toFixed(1)}MB`,
        timestamp: Date.now(),
        metrics: { memoryUsage: metrics.memoryUsage },
      });
    }

    if (metrics.cumulativeLayoutShift > thresholds.cumulativeLayoutShift) {
      newAlerts.push({
        id: `cls_${Date.now()}`,
        type: 'layout_shift',
        severity: 'medium',
        message: `Mudanças de layout detectadas (CLS: ${metrics.cumulativeLayoutShift.toFixed(2)})`,
        timestamp: Date.now(),
        metrics: { cumulativeLayoutShift: metrics.cumulativeLayoutShift },
      });
    }

    if (metrics.connectionType === 'slow-2g' || metrics.connectionType === '2g') {
      newAlerts.push({
        id: `connection_${Date.now()}`,
        type: 'poor_connection',
        severity: 'low',
        message: `Conexão lenta detectada: ${metrics.connectionType}`,
        timestamp: Date.now(),
        metrics: { connectionType: metrics.connectionType },
      });
    }

    return newAlerts;
  }, [thresholds]);

  // Start monitoring
  const startMonitoring = useCallback(async () => {
    if (isMonitoring) return;
    
    setIsMonitoring(true);
    
    try {
      const collectedMetrics = await collectMetrics();
      setMetrics(collectedMetrics);
      
      const newAlerts = generateAlerts(collectedMetrics);
      setAlerts(prev => [...prev, ...newAlerts]);
      
      // Set up FID monitoring
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'first-input') {
            const fidEntry = entry as any; // Cast to access processingStart
            const fid = fidEntry.processingStart - entry.startTime;
            setMetrics(prev => prev ? { ...prev, firstInputDelay: fid } : null);
            
            if (fid > thresholds.firstInputDelay) {
              const alert: PerformanceAlert = {
                id: `fid_${Date.now()}`,
                type: 'slow_load',
                severity: 'medium',
                message: `Atraso na primeira interação: ${fid.toFixed(1)}ms`,
                timestamp: Date.now(),
                metrics: { firstInputDelay: fid },
              };
              setAlerts(prev => [...prev, alert]);
            }
          }
        }
      });
      
      try {
        observer.observe({ entryTypes: ['first-input'] });
      } catch (e) {
        // FID API not supported
      }
      
    } catch (error) {
      console.error('Error starting performance monitoring:', error);
    }
  }, [isMonitoring, collectMetrics, generateAlerts, thresholds]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    setIsMonitoring(false);
  }, []);

  // Clear alerts
  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  // Clear specific alert
  const dismissAlert = useCallback((alertId: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  }, []);

  // Get performance score (0-100)
  const performanceScore = useMemo(() => {
    if (!metrics) return null;
    
    let score = 100;
    
    // Page load time (30% weight)
    if (metrics.pageLoadTime > thresholds.pageLoadTime) {
      score -= Math.min(30, (metrics.pageLoadTime / thresholds.pageLoadTime - 1) * 30);
    }
    
    // FCP (25% weight)
    if (metrics.firstContentfulPaint > thresholds.firstContentfulPaint) {
      score -= Math.min(25, (metrics.firstContentfulPaint / thresholds.firstContentfulPaint - 1) * 25);
    }
    
    // FID (20% weight)
    if (metrics.firstInputDelay > thresholds.firstInputDelay) {
      score -= Math.min(20, (metrics.firstInputDelay / thresholds.firstInputDelay - 1) * 20);
    }
    
    // CLS (15% weight)
    if (metrics.cumulativeLayoutShift > thresholds.cumulativeLayoutShift) {
      score -= Math.min(15, (metrics.cumulativeLayoutShift / thresholds.cumulativeLayoutShift - 1) * 15);
    }
    
    // Memory usage (10% weight)
    if (metrics.memoryUsage > thresholds.memoryUsage) {
      score -= Math.min(10, (metrics.memoryUsage / thresholds.memoryUsage - 1) * 10);
    }
    
    return Math.max(0, Math.round(score));
  }, [metrics, thresholds]);

  // Auto-start monitoring on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Start monitoring after a short delay to allow page to settle
      const timer = setTimeout(() => {
        startMonitoring();
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [startMonitoring]);

  return {
    metrics,
    alerts,
    isMonitoring,
    performanceScore,
    thresholds,
    startMonitoring,
    stopMonitoring,
    clearAlerts,
    dismissAlert,
  };
};