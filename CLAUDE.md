# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server with HMR
npm run build     # Production build (outputs to dist/)
npm run lint      # Run ESLint
npm run preview   # Preview production build locally
```

ESLint note: `no-unused-vars` ignores identifiers matching `^[A-Z_]` (PascalCase / SCREAMING_SNAKE_CASE). Useful for intentionally retained components, constants, or type-shaped placeholders.

## Architecture Overview

**Guardian Gaze** is a security compliance and brand protection SaaS dashboard built with React 19 + Vite. It monitors domain security, brand protection (phishing/typosquatting/dark web), network security, cloud security, application security, compliance, and security findings for managed companies.

No TypeScript — plain JavaScript/JSX throughout.

### State Management - CRITICAL

Redux Toolkit with feature slices in `src/features/`:

| Slice | Purpose |
|-------|---------|
| **authSlice** | Login, register, OTP, password reset; stores `user` and `token` |
| **companySlice** | Company CRUD + selected/default company (use `getCompany(id)` — `getCompanies` is removed) |
| **brandSlice** | Brand protection findings (typosquatting, dark web, domain abuse, WHOIS) |
| **domainSlice** | Per-check loading/error state for domain security checks (SPF, DKIM, DMARC, MX, SSL, MTS) |
| **webScanSlice** | Web/application scan results and findings |
| **networkSlice** | Network scan results, port scans, service vulnerabilities |
| **complianceSlice** | Compliance frameworks, controls, and scores |
| **cloudSlice** | Cloud security findings and configuration checks |
| **adminSlice** | Admin dashboard stats, companies, users, scan trends |
| **assessmentSlice** | Company assessment flow state and results |
| **scoringSlice** | Aggregated scoring engine output across modules |
| **aggregateSlice** | Cross-module aggregated data for dashboards |
| **portfolioSlice** | Portfolio-level company rollups |
| **alertsSlice** | Alerts and notifications feed |
| **integrationsSlice** | Third-party integrations state |
| **mitreSlice** | MITRE ATT&CK mappings and references |

⚠️ ALWAYS use Redux Toolkit thunks for ALL API calls inside `src/features/`
⚠️ `src/services/api.js` is OLD approach — DEPRECATED. Never use it directly in components or new code.
⚠️ API calls flow: Component → dispatch(thunk) → `axiosInstance` → API

### Routing & Guards

Routes are defined in `src/routes/index.jsx`. Five route guards in `src/components/routes/`:
1. **AuthGuard** — blocks already-authenticated users from auth pages
2. **ProtectedGuard** — redirects unauthenticated users to `/login`
3. **ScanGuard** — blocks access to results pages if company hasn't been scanned yet
4. **AlreadyScannedGuard** — blocks access to assessment if company already scanned
5. **AdminGuard** — blocks non-admin users from admin routes

Route patterns:
- Auth pages: `/login`, `/register`, `/2fa`, `/forgot-password`, `/reset-password`
- Protected app: `/dashboard`, `/issues`, `/portfolio`, `/compliance`, `/add-company`, `/company-profile`
- Company assessment: `/company/:domainId/assessment`, `/company/:domainId/assessment-results`, `/company/:domainId/results-dashboard`
- Security modules: `/company/:domainId/brand-protection`, `/company/:domainId/domain-security`, `/company/:domainId/application-security`, `/company/:domainId/network-security`, `/company/:domainId/cloud-security`, `/company/:domainId/subdomain/:subdomain`
- Admin: `/admin`, `/admin/companies`, `/admin/users`, `/admin/issues`, `/admin/scan-trends`

### API Layer

- **`src/utils/axiosInstance.js`** — Axios instance with auth interceptors, 401 auto-logout, CSRF cookie support, and optional toast notifications per request. Use this in thunks only.
- **`src/services/api.js`** — ⚠️ DEPRECATED / OLD PATTERN. Do not use in new code.
- Base URL configured via `VITE_API_BASE_URL` environment variable (falls back to `http://20.102.97.203:8000/api`)

### Layouts

- **`AuthLayout`** — wrapper for unauthenticated pages
- **`MainLayout`** — protected pages layout with header, nav sidebar, and mobile sidebar
- **`AdminLayout`** — admin pages layout with admin sidebar nav

### Styling

Tailwind CSS v3 with a custom theme in `tailwind.config.js`:
- Primary brand: `guardian-navy` (#1a1f4e)
- Severity colors: `critical` (red), `high` (dark red), `medium` (yellow), `low` (green), `info` (gray), `success` (green)
- Additional custom styles in `src/assets/style.css` and `src/assets/brandprotection.css`

### Key Directories

| Path | Purpose |
|------|---------|
| `src/features/` | Redux slices + thunks — ALL new features go here |
| `src/services/api.js` | ⚠️ DEPRECATED — do not use in new code |
| `src/utils/axiosInstance.js` | HTTP client config — use in thunks only |
| `src/utils/storage.js` | localStorage JSON helpers |
| `src/utils/helpers.js` | `getCookie`, `readError`, `parseJSON` |
| `src/utils/domainRiskScore.js` | Domain risk score calculation logic |
| `src/utils/networkRiskScore.js` | Network risk score calculation logic |
| `src/utils/networkUtils.js` | Network scan utilities |
| `src/utils/webScanUtils.js` | Web scan utilities and formatting |
| `src/utils/insightGenerator.js` | Security insight text generation |
| `src/utils/criticalFunctionalityKeywords.js` | AppSec critical functionality keywords |
| `src/utils/contants.js` | App-wide constants |
| `src/configs/environments.js` | Environment variable exports |
| `src/components/routes/` | Route guard components |
| `src/components/common/` | Reusable UI (Modal, SidePanel, Table, Badge, LoadingState, InsightBanner, ScoreDrivers, etc.) |
| `src/components/app/` | App shell components (Header, Navigations, UserCard, Notifications, MobileSidebar, ModulesDropdown) |
| `src/components/domain/` | Domain security UI components (FindingSidePanel, DomainScoreTooltip, EmailAuthTooltip, etc.) |
| `src/components/brand/` | Brand protection UI components (ScoreBar, StatBadge, IPReputationSidePanel, etc.) |
| `src/components/appsec/` | Application security components (AllFindingsCard, SubdomainCard, TechAndCveCard, VulnSidePanel, etc.) |
| `src/components/network/` | Network security components (NetworkFindingSidePanel, PortDistributionChart, NetworkScanStatus, etc.) |
| `src/components/compliance/` | Compliance components (ComplianceScoreTooltip, ComplianceControlsTooltip, etc.) |
| `src/components/cloud/` | Cloud security components (CloudSecurityModule) |
| `src/components/issues/` | Issues page components (IssueTableRow, IssueDetailModal, SeverityBadge, StatusBadge, FilterPill, etc.) |
| `src/components/admin/` | Admin components (AdminStatCard, SeverityBar, SeverityHeatmap, ScanTrendChart, ConfirmModal) |
| `src/components/auth/` | Auth UI components (AuthContent) |
| `src/components/widgets/` | Dashboard widgets (BrandProtectionWidgetResultDashboard, DomainSecurityWidgetResultDashboard, DarkWebWidgetResultDashboard) |
| `src/components/icons/` | Custom SVG icon components |
| `src/pages/auth/` | Auth pages (Login, Register, TwoFactorAuth, ForgotPassword, PasswordReset) |
| `src/pages/protected/` | Top-level protected pages (Dashboard, Portfolio, Compliance, Issues) |
| `src/pages/protected/company/` | Company-specific pages (AddCompany, Assessment, AssessmentResults, ResultsDashboard, BrandProtection, DomainSecurity, ApplicationSecurity, NetworkSecurity, CloudSecurity, CompanyProfile, SubdomainDetail) |
| `src/pages/protected/admin/` | Admin pages (AdminOverview, AdminCompanies, AdminUsers, AdminIssues, AdminScanTrends) |
| `src/data/` | Mock data files |

### Environment Variables

```
VITE_API_BASE_URL=<backend URL>
VITE_APP_ENV=development
VITE_MOCK_MODE=false         # Set to true to use mock data
VITE_MAPBOX_TOKEN=<token>
```

## Project Rules - MUST ALWAYS FOLLOW

### Before Writing Any New Code - CHECK FIRST
- `src/components/common/` — reuse existing reusable UI components
- `src/components/app/` — reuse app shell components
- `src/components/domain/` — reuse domain security components
- `src/components/brand/` — reuse brand protection components
- `src/components/appsec/` — reuse application security components
- `src/components/network/` — reuse network security components
- `src/components/compliance/` — reuse compliance components
- `src/components/cloud/` — reuse cloud security components
- `src/components/issues/` — reuse issues page components
- `src/components/admin/` — reuse admin components
- `src/components/widgets/` — reuse widget components
- `src/components/icons/` — reuse icon components
- `src/utils/` — reuse existing utility/helper functions

### File Placement Rules
- New feature → `src/features/[featureName]Slice.js` (slice + thunks)
- New page → `src/pages/protected/` or `src/pages/protected/company/` or `src/pages/protected/admin/`
- New reusable component → `src/components/common/`
- New feature-specific component → `src/components/[featureName]/`
- New utility function → `src/utils/`
- New mock data → `src/data/`

### DRY & Modularity
- One component per file, always
- No business logic in pages — pages only compose components
- No API calls in components — always through Redux thunks
- Reuse existing components before creating new ones
- If a utility function is needed, add it to `src/utils/` for future reuse

### Scalability
- Code must support 50+ future modules cleanly
- Every new module follows same folder pattern as existing features
- Naming conventions must stay consistent throughout

## Color System - ALWAYS USE THESE TAILWIND CLASSES

### Brand Colors
- `guardian-navy` #1a1f4e — main brand, use for headers/sidebar/navbar
- `primary` DEFAULT #6060A6
- `primary` secondary rgba(96, 96, 166, 0.1)

### Severity Colors
- `critical` DEFAULT #b91c1c | secondary #fee2e2
- `high` DEFAULT #c13737 | secondary #fee2e2
- `medium` DEFAULT #ca8a04 | secondary #fef9c3
- `low` DEFAULT #84cc16 | secondary #f7fee7
- `info` DEFAULT #6b7280 | secondary #f3f4f6
- `success` DEFAULT #16a34a | secondary #dcfce7

### Color Usage Rules
- NEVER use hardcoded hex colors in components
- ALWAYS use Tailwind classes: `bg-critical`, `text-high`, `border-medium` etc.
- Severity badges/indicators must always use these exact colors
- All new components must match this color palette

## Sacred Rules - NEVER VIOLATE

- Never touch already working modules
- Never put everything in one file — always modular, always separate files
- New features = new files only
- Always match guardian-navy theme throughout
- Always follow severity color system strictly
- Always use icons from lucide-react
- Enterprise-level code: scalable, maintainable, readable by any developer