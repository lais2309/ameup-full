import { SimulationCacheData } from './sessionStorage';

interface CacheState {
  isActive: boolean;
  lastUpdate: number;
  version: number;
}

class OnDemandCacheManager {
  private cacheKey = 'simulation_cache_data';
  private stateKey = 'cache_state';
  private lockKey = 'cache_lock';
  private version = 1;

  // Get current cache state
  private getCacheState(): CacheState {
    try {
      const state = sessionStorage.getItem(this.stateKey);
      return state ? JSON.parse(state) : {
        isActive: false,
        lastUpdate: 0,
        version: this.version
      };
    } catch {
      return {
        isActive: false,
        lastUpdate: 0,
        version: this.version
      };
    }
  }

  // Set cache state
  private setCacheState(state: CacheState): void {
    try {
      sessionStorage.setItem(this.stateKey, JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to save cache state:', error);
    }
  }

  // Check if cache is locked (preventing infinite loops)
  private isCacheLocked(): boolean {
    try {
      const lock = sessionStorage.getItem(this.lockKey);
      if (!lock) return false;
      
      const lockTime = parseInt(lock);
      const now = Date.now();
      
      // Lock expires after 5 seconds
      if (now - lockTime > 5000) {
        sessionStorage.removeItem(this.lockKey);
        return false;
      }
      
      return true;
    } catch {
      return false;
    }
  }

  // Set cache lock
  private setCacheLock(): void {
    try {
      sessionStorage.setItem(this.lockKey, Date.now().toString());
    } catch (error) {
      console.warn('Failed to set cache lock:', error);
    }
  }

  // Clear cache lock
  private clearCacheLock(): void {
    try {
      sessionStorage.removeItem(this.lockKey);
    } catch (error) {
      console.warn('Failed to clear cache lock:', error);
    }
  }

  // Enable on-demand caching
  enableCache(): void {
    console.log('📦 OnDemandCache: Habilitando cache');
    const state = this.getCacheState();
    state.isActive = true;
    state.version = this.version;
    this.setCacheState(state);
  }

  // Disable on-demand caching
  disableCache(): void {
    console.log('📦 OnDemandCache: Desabilitando cache');
    const state = this.getCacheState();
    state.isActive = false;
    this.setCacheState(state);
  }

  // Check if caching is enabled
  isCacheEnabled(): boolean {
    const state = this.getCacheState();
    return state.isActive && state.version === this.version;
  }

  // Save data to cache (only if enabled and not locked)
  saveToCache(data: Partial<SimulationCacheData>, trigger: string): boolean {
    if (!this.isCacheEnabled()) {
      console.log('📦 OnDemandCache: Cache desabilitado, ignorando salvamento');
      return false;
    }

    if (this.isCacheLocked()) {
      console.log('📦 OnDemandCache: Cache bloqueado, ignorando salvamento');
      return false;
    }

    try {
      this.setCacheLock();
      
      const existing = this.loadFromCache();
      const merged = { ...existing, ...data };
      
      // Add metadata
      (merged as any).lastUpdated = new Date().toISOString();
      (merged as any).sessionId = merged.sessionId || this.generateSessionId();
      
      sessionStorage.setItem(this.cacheKey, JSON.stringify(merged));
      
      const state = this.getCacheState();
      state.lastUpdate = Date.now();
      this.setCacheState(state);
      
      console.log(`📦 OnDemandCache: Dados salvos (trigger: ${trigger})`);
      
      // Clear lock after a short delay
      setTimeout(() => this.clearCacheLock(), 100);
      
      return true;
    } catch (error) {
      console.error('📦 OnDemandCache: Erro ao salvar:', error);
      this.clearCacheLock();
      return false;
    }
  }

  // Load data from cache
  loadFromCache(): Partial<SimulationCacheData> {
    try {
      const data = sessionStorage.getItem(this.cacheKey);
      if (!data) return {};
      
      const parsed = JSON.parse(data);
      
      // Check expiration (24 hours)
      if (parsed.lastUpdated) {
        const lastUpdate = new Date(parsed.lastUpdated);
        const now = new Date();
        const hoursDiff = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);
        
        if (hoursDiff > 24) {
          console.log('📦 OnDemandCache: Cache expirado, limpando');
          this.clearCache();
          return {};
        }
      }
      
      console.log('📦 OnDemandCache: Dados carregados do cache');
      return parsed;
    } catch (error) {
      console.error('📦 OnDemandCache: Erro ao carregar:', error);
      return {};
    }
  }

  // Clear cache
  clearCache(): void {
    try {
      sessionStorage.removeItem(this.cacheKey);
      sessionStorage.removeItem(this.stateKey);
      sessionStorage.removeItem(this.lockKey);
      console.log('📦 OnDemandCache: Cache limpo');
    } catch (error) {
      console.error('📦 OnDemandCache: Erro ao limpar cache:', error);
    }
  }

  // Check if cache has data
  hasData(): boolean {
    try {
      const data = sessionStorage.getItem(this.cacheKey);
      return !!data;
    } catch {
      return false;
    }
  }

  // Get cache statistics
  getStats(): { hasData: boolean; isEnabled: boolean; isLocked: boolean; lastUpdate: number } {
    const state = this.getCacheState();
    return {
      hasData: this.hasData(),
      isEnabled: this.isCacheEnabled(),
      isLocked: this.isCacheLocked(),
      lastUpdate: state.lastUpdate
    };
  }

  private generateSessionId(): string {
    return 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
  }
}

// Export singleton instance
export const onDemandCache = new OnDemandCacheManager();