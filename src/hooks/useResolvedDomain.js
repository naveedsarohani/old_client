import { useMemo } from 'react';
import { useSelector } from 'react-redux';

/**
 * Resolve the active domain ID with this priority:
 * 1. Redux `selectedDomainId`
 * 2. Primary domain (`is_primary === true`) from company/domains
 * 3. First available domain fallback
 *
 * Returns `{ domainId, domains, selectedDomain }`.
 */
export function useResolvedDomain() {
  const selectedDomainId = useSelector((s) => s.domain.selectedDomainId);
  const companyState = useSelector((s) => s.company?.company);
  const backendDomains = useSelector((s) => s.domain.domains);

  const domains = useMemo(
    () => (backendDomains.length > 0 ? backendDomains : (companyState?.domains || [])),
    [backendDomains, companyState?.domains]
  );

  const domainId = useMemo(() => {
    // 1. Redux selected domain (global single source of truth)
    if (selectedDomainId) return selectedDomainId;
    // 2. Primary domain
    const primary = domains.find((d) => d.is_primary);
    if (primary?.id) return primary.id;
    // 3. First available domain
    return domains[0]?.id || null;
  }, [selectedDomainId, domains]);

  const selectedDomain = useMemo(
    () => domains.find((d) => d.id === domainId) || null,
    [domains, domainId]
  );

  return { domainId, domains, selectedDomain };
}

export default useResolvedDomain;
