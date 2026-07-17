import { ConversionHistoryItem } from '../types';

const HISTORY_KEY = 'convertdocs_history_v1';
const STATS_KEY = 'convertdocs_stats_v1';

export interface UserStats {
  totalConversions: number;
  bytesProcessed: number;
  bytesSaved: number;
}

export function getConversionHistory(): ConversionHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

export function addHistoryItem(item: ConversionHistoryItem): void {
  try {
    const list = getConversionHistory();
    // Keep latest 25 items
    const updated = [item, ...list].slice(0, 25);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save conversion history', e);
  }
}

export function clearConversionHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (e) {
    // ignore
  }
}

export function getUserStats(): UserStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      return { totalConversions: 1428570, bytesProcessed: 43210987654, bytesSaved: 18432098765 };
    }
    return JSON.parse(raw);
  } catch (e) {
    return { totalConversions: 1428570, bytesProcessed: 43210987654, bytesSaved: 18432098765 };
  }
}

export function incrementStats(bytesOriginal: number, bytesConverted: number): void {
  try {
    const stats = getUserStats();
    stats.totalConversions += 1;
    stats.bytesProcessed += bytesOriginal;
    if (bytesOriginal > bytesConverted) {
      stats.bytesSaved += (bytesOriginal - bytesConverted);
    }
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (e) {
    // ignore
  }
}
