// =====================================================================
//  useAlerts.js
//  TanStack Query hooks for the alerts page + alert detail drawer.
//
//  Why hooks (not raw fetch in the components):
//   - Caching: opening a drawer doesn't refetch the list
//   - Invalidation: a transition() automatically refreshes the list
//   - Optimistic updates: status changes feel instant
//   - Background refetch: the page stays current without manual reload
//
//  Query keys follow the convention ['alerts', companyId, params] /
//  ['alerts', 'show', alertId] / etc. so invalidations are precise.
// =====================================================================

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertsApi } from '../lib/api';

// ────────────────────────────────────────────────────────────────────
// Lists & detail (queries)
// ────────────────────────────────────────────────────────────────────

export function useAlertsList(companyId, params, options = {}) {
  return useQuery({
    queryKey: ['alerts', 'list', companyId, params],
    queryFn:  () => AlertsApi.list(companyId, params),
    enabled:  !!companyId,
    staleTime: 30_000,
    keepPreviousData: true,   // smooth pagination — don't blank the table
    ...options,
  });
}

export function useAlertsStats(companyId, options = {}) {
  return useQuery({
    queryKey: ['alerts', 'stats', companyId],
    queryFn:  () => AlertsApi.stats(companyId),
    enabled:  !!companyId,
    staleTime: 30_000,
    ...options,
  });
}

export function useAlert(alertId, options = {}) {
  return useQuery({
    queryKey: ['alerts', 'show', alertId],
    queryFn:  () => AlertsApi.show(alertId),
    enabled:  !!alertId,
    staleTime: 15_000,
    ...options,
  });
}

// ────────────────────────────────────────────────────────────────────
// Mutations — every mutation invalidates the relevant lists so the
// UI updates without the caller having to remember.
// ────────────────────────────────────────────────────────────────────

export function useAlertTransition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, toStatus, reason, note }) =>
      AlertsApi.transition(alertId, { to_status: toStatus, reason, note }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['alerts', 'show', vars.alertId] });
      qc.invalidateQueries({ queryKey: ['alerts', 'list']  });
      qc.invalidateQueries({ queryKey: ['alerts', 'stats'] });
    },
  });
}

export function useAlertAssign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, userId, team }) =>
      AlertsApi.assign(alertId, { user_id: userId, team }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['alerts', 'show', vars.alertId] });
      qc.invalidateQueries({ queryKey: ['alerts', 'list'] });
    },
  });
}

export function useAlertAddNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, note }) => AlertsApi.addNote(alertId, { note }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['alerts', 'show', vars.alertId] });
    },
  });
}
