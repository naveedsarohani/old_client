import { useSelector } from 'react-redux';

/**
 * Centralized derived access state — the SINGLE source of truth for
 * onboarding gating across guards, layout, header, and navigation.
 *
 * Three states drive the entire app:
 *
 *   ┌────────────────────────┬──────────────────────────────────────┐
 *   │ State                  │ Meaning                              │
 *   ├────────────────────────┼──────────────────────────────────────┤
 *   │ !hasCompany            │ User has not created a company yet.  │
 *   │                        │ Only /dashboard + /add-company.      │
 *   ├────────────────────────┼──────────────────────────────────────┤
 *   │ isAssessmentOnlyMode   │ Company exists but no domain has     │
 *   │                        │ been scanned. Only /company/         │
 *   │                        │ assessment is reachable.             │
 *   ├────────────────────────┼──────────────────────────────────────┤
 *   │ canAccessFullPlatform  │ At least one domain has              │
 *   │                        │ scanned_at !== null. Full app.       │
 *   └────────────────────────┴──────────────────────────────────────┘
 *
 * `accessHydrated` is the gate that prevents premature redirects:
 *   - When there is no company, hydration is trivially true (no
 *     domains need to be loaded).
 *   - When a company exists, hydration is `state.domain.hydrated`,
 *     which flips to true only after `getDomains.fulfilled`.
 *
 * Consumers should EITHER show a loading placeholder while
 * !accessHydrated, OR allow the underlying page to render — but they
 * must NOT issue redirects based on the access flags until
 * accessHydrated is true, or a logout/login race can bounce the user
 * unpredictably.
 */
const useAccessState = () => {
    const user            = useSelector((s) => s.auth.user);
    const token           = useSelector((s) => s.auth.token);
    const company         = useSelector((s) => s.company.company);
    const domains         = useSelector((s) => s.domain.domains);
    const domainsHydrated = useSelector((s) => s.domain.hydrated);

    // License state — added in Pass B (Task 1 frontend). Customer-owned
    // company must have an active CompanyLicense before they can reach
    // assessment / dashboard / module surfaces. State machine extends
    // the existing onboarding flow:
    //   no company         → /dashboard + /add-company
    //   no license         → /license + /license/apply        ← NEW
    //   no scanned domain  → /company/assessment (+ profile/domains)
    //   else               → full access
    const hasLicense        = useSelector((s) => s.license.hasLicense === true);
    const licenseStatusLoaded = useSelector((s) => s.license.statusLoaded);

    const isAuthenticated   = !!token;
    const hasCompany        = !!company?.id;
    // Domains are only required when a company exists.
    const domainsAccessReady = hasCompany ? domainsHydrated : true;
    // License is only required when a company exists.
    const licenseAccessReady = hasCompany ? licenseStatusLoaded : true;
    const accessHydrated    = domainsAccessReady && licenseAccessReady;

    const hasScannedDomains = (domains || []).some((d) => d.scanned_at != null);

    const isLicenseOnlyMode     = hasCompany && accessHydrated && !hasLicense;
    const isAssessmentOnlyMode  = hasCompany && accessHydrated && hasLicense && !hasScannedDomains;
    const canAccessFullPlatform = hasCompany && accessHydrated && hasLicense && hasScannedDomains;

    return {
        user,
        company,
        isAuthenticated,
        hasCompany,
        hasLicense,
        hasScannedDomains,
        isLicenseOnlyMode,
        isAssessmentOnlyMode,
        canAccessFullPlatform,
        accessHydrated,
    };
};

export default useAccessState;
