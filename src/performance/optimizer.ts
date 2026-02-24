export interface PerformanceMetrics {
  totalFiles: number;
  totalEdges: number;
  processingTime: number;
  memoryUsage: {
    heapUsed: number;
    heapTotal: number;
    external: number;
  };
  cacheHitRate: number;
}

class AnalysisCache {
  private cache = new Map<string, any>();
  private hits = 0;
  private misses = 0;

  set(key: string, value: any): void {
    this.cache.set(key, value);
  }

  get(key: string): any {
    if (this.cache.has(key)) {
      this.hits++;
      return this.cache.get(key);
    }
    this.misses++;
    return null;
  }

  clear(): void {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
  }

  getHitRate(): number {
    const total = this.hits + this.misses;
    return total === 0 ? 0 : (this.hits / total) * 100;
  }
}

export const analysisCache = new AnalysisCache();

export function getPerformanceMetrics(
  fileCount: number,
  edgeCount: number,
  processingTimeMs: number
): PerformanceMetrics {
  const memUsage = process.memoryUsage();

  return {
    totalFiles: fileCount,
    totalEdges: edgeCount,
    processingTime: processingTimeMs,
    memoryUsage: {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      external: Math.round(memUsage.external / 1024 / 1024),
    },
    cacheHitRate: analysisCache.getHitRate(),
  };
}