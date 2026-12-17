import { apiFetch } from './client';
import type { FarmEntry, FarmSeason, FarmSeasonSummary } from '../types/domain';

export function listFarmSeasons() {
  return apiFetch<{ seasons: FarmSeason[] }>('/agriculture/seasons');
}

export function createFarmSeason(payload: Partial<FarmSeason>) {
  return apiFetch<{ season: FarmSeason }>('/agriculture/seasons', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateFarmSeason(id: string, payload: Partial<FarmSeason>) {
  return apiFetch<{ season: FarmSeason }>(`/agriculture/seasons/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteFarmSeason(id: string) {
  return apiFetch<{ ok: boolean }>(`/agriculture/seasons/${id}`, { method: 'DELETE' });
}

export function getSeasonLedger(seasonId: string) {
  return apiFetch<{ season: FarmSeason; entries: FarmEntry[]; summary: FarmSeasonSummary }>(
    `/agriculture/seasons/${seasonId}/entries`
  );
}

export function createFarmEntry(payload: Partial<FarmEntry> & { season_id: string }) {
  return apiFetch<{ entry: FarmEntry }>('/agriculture/entries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateFarmEntry(id: string, payload: Partial<FarmEntry>) {
  return apiFetch<{ entry: FarmEntry }>(`/agriculture/entries/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteFarmEntry(id: string) {
  return apiFetch<{ ok: boolean }>(`/agriculture/entries/${id}`, { method: 'DELETE' });
}
