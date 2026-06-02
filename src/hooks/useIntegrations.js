// =====================================================================
//  useIntegrations.js
//  Hooks for the Integrations settings page + the action-menu lookup
//  shown next to each alert.
// =====================================================================

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { IntegrationsApi, TicketsApi } from '../lib/api';

// ────────────────────────────────────────────────────────────────────
// Catalog — static metadata for all supported integrations. Cached
// indefinitely; we only refetch if the user invalidates manually.
// ────────────────────────────────────────────────────────────────────

export function useIntegrationCatalog(options = {}) {
  return useQuery({
    queryKey: ['integrations', 'catalog'],
    queryFn:  () => IntegrationsApi.catalog(),
    staleTime: 30 * 60_000,    // 30 minutes — rarely changes
    ...options,
  });
}

// ────────────────────────────────────────────────────────────────────
// Per-company connections
// ────────────────────────────────────────────────────────────────────

export function useCompanyIntegrations(companyId, options = {}) {
  return useQuery({
    queryKey: ['integrations', 'list', companyId],
    queryFn:  () => IntegrationsApi.list(companyId),
    enabled:  !!companyId,
    staleTime: 30_000,
    ...options,
  });
}

export function useCreateIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ companyId, payload }) => IntegrationsApi.create(companyId, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['integrations', 'list', vars.companyId] });
    },
  });
}

export function useUpdateIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ connectionId, payload }) => IntegrationsApi.update(connectionId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['integrations', 'list'] });
    },
  });
}

export function useTestIntegration() {
  // No invalidation — testing is read-only.
  return useMutation({
    mutationFn: (connectionId) => IntegrationsApi.test(connectionId),
  });
}

export function useDeleteIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (connectionId) => IntegrationsApi.destroy(connectionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['integrations', 'list'] });
    },
  });
}

// ────────────────────────────────────────────────────────────────────
// Per-alert integration list (powers the alert action dropdown)
// ────────────────────────────────────────────────────────────────────

export function useAlertIntegrations(alertId, options = {}) {
  return useQuery({
    queryKey: ['alerts', 'integrations', alertId],
    queryFn:  () => TicketsApi.listForAlert(alertId),
    enabled:  !!alertId,
    staleTime: 10_000,
    ...options,
  });
}

// ────────────────────────────────────────────────────────────────────
// Mutations that create tickets / send notifications. Both invalidate
// the alert detail (which carries the tickets[] / notifications[] arrays).
// ────────────────────────────────────────────────────────────────────

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, integration, options: opts }) =>
      TicketsApi.createTicket(alertId, { integration, options: opts || {} }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['alerts', 'show', vars.alertId] });
      qc.invalidateQueries({ queryKey: ['alerts', 'integrations', vars.alertId] });
    },
  });
}

export function useSendNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, integration, options: opts }) =>
      TicketsApi.sendNotification(alertId, { integration, options: opts || {} }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['alerts', 'show', vars.alertId] });
    },
  });
}

export function useFanOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, integrations, options: opts }) =>
      TicketsApi.fanOut(alertId, { integrations, options: opts || {} }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['alerts', 'show', vars.alertId] });
      qc.invalidateQueries({ queryKey: ['alerts', 'integrations', vars.alertId] });
    },
  });
}
