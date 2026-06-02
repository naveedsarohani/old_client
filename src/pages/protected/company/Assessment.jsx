import React, { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainContent from '../../../components/app/MainContent.jsx';
import RotatingAssessmentStatus from '../../../components/assessment/RotatingAssessmentStatus.jsx';
import AssessmentProgress from './AssessmentProgress.jsx';
import { useDispatch, useSelector } from 'react-redux';
import {
  runFullAssessment,
  selectDomainAllModulesSuccess,
  selectAnyModuleRunning,
} from '../../../features/assessmentSlice';
import { getDomainById } from '../../../features/domainSlice';
import {
  Globe, CheckCircle, Loader2, AlertCircle, Play, ArrowRight,
} from 'lucide-react';

const FONT = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

/* ── Domain Progress Row ──────────────────────────────────────────────────── */
function DomainProgressRow({ domain, progressData, isActive }) {
  const getDomainLabel = (d) => d.name || d.domain || d.website || `Domain ${d.id}`;
  const status = progressData?.status || 'pending';
  const progress = progressData?.progress || 0;

  const isRunning   = status === 'running';
  const isCompleted = status === 'completed';
  const isFailed    = status === 'failed';

  return (
    <div
      className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-300 ${
        isActive && isRunning
          ? 'bg-white border-primary shadow-sm'
          : isCompleted
          ? 'bg-success/5 border-success/20'
          : isFailed
          ? 'bg-critical/5 border-critical/20'
          : 'bg-gray-50/60 border-gray-100'
      }`}
    >
      {/* Status icon */}
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
        isCompleted ? 'bg-success/10 text-success' :
        isFailed    ? 'bg-critical/10 text-critical' :
        isRunning   ? 'bg-primary/10 text-primary' :
        'bg-gray-100 text-gray-400'
      }`}>
        {isCompleted ? (
          <CheckCircle className="w-4 h-4" />
        ) : isFailed ? (
          <AlertCircle className="w-4 h-4" />
        ) : isRunning ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Globe className="w-4 h-4" />
        )}
      </div>

      {/* Domain name + status */}
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold text-guardian-navy truncate" style={FONT}>
          {getDomainLabel(domain)}
        </h4>
        <p className="text-[11px] text-gray-400 mt-0.5" style={FONT}>
          {isCompleted ? 'Completed' :
           isFailed    ? 'Failed' :
           isRunning   ? 'Processing...' :
           'Pending'}
        </p>
      </div>

      {/* Progress bar (compact inline) */}
      <div className="w-24 sm:w-32 flex-shrink-0">
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isCompleted ? 'bg-success' :
              isFailed    ? 'bg-critical' :
              isRunning   ? 'bg-primary' :
              'bg-gray-200'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Percentage / status badge */}
      <span className={`text-xs font-medium flex-shrink-0 ${
        isCompleted ? 'text-success' :
        isFailed    ? 'text-critical' :
        isRunning   ? 'text-primary' :
        'text-gray-400'
      }`} style={FONT}>
        {isCompleted ? '100%' :
         isFailed    ? 'Failed' :
         isRunning   ? `${progress}%` :
         '0%'}
      </span>
    </div>
  );
}

/* ── Main Assessment Page ─────────────────────────────────────────────────── */
function Assessment() {
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const [searchParams] = useSearchParams();

  const { company, loading: companyLoading } = useSelector((state) => state.company);
  const { domains, domainsLoading } = useSelector((state) => state.domain);
  const {
    isRunning, isComplete, progress, error,
    domainProgress, totalDomains, currentDomainIndex, phase,
  } = useSelector((state) => state.assessment);

  const companyId   = company?.id;
  const companyName = company?.name || company?.website || 'Your Organization';

  // ── Single-domain mode via query param ────────────────────────────────────
  const singleDomainId = searchParams.get('domainId');
  const singleDomain = singleDomainId
    ? domains.find(d => String(d.id) === singleDomainId)
    : null;

  // Strict single-domain mode: only the requested domain is visible / scannable
  const isSingleDomainMode = singleDomainId != null;

  // Display list: single domain when in single-domain mode, else all domains.
  // The full domain set is shown in the UI so users can see what was already
  // scanned vs. what's pending — but the SCAN QUEUE (below) excludes any
  // domain that already has a `scanned_at` timestamp so the orchestrator
  // never re-runs work that's already done. To re-scan a completed domain
  // the user goes through the per-domain card (single-domain mode).
  const allDomains = useMemo(
    () => isSingleDomainMode
      ? (singleDomain ? [singleDomain] : [])
      : (domains?.length > 0 ? domains : (company?.domains || [])),
    [isSingleDomainMode, singleDomain, domains, company?.domains],
  );
  const displayDomains = allDomains;
  const scannableDomains = useMemo(
    () => allDomains.filter((d) => d.scanned_at == null),
    [allDomains],
  );
  const skippedDomainsCount = allDomains.length - scannableDomains.length;

  // ── On mount: fetch single domain if query param present ─────────────────
  useEffect(() => {
    if (singleDomainId) {
      dispatch(getDomainById(singleDomainId));
    }
  }, [dispatch, singleDomainId]);

  // Pass D / Task 3a.6 — Mid-assessment reload rehydration.
  //
  // If the user reloads in the middle of an assessment (or comes back later)
  // the slice is empty and every module starts as `pending`. But the server
  // may already have valid 7-day-cached data for some modules — we don't want
  // to make the user re-run those. Probe each module slice's per-(domain)
  // hydration state and seed the per-module status grid with `success` for
  // modules that are already loaded. The remaining modules stay `pending`
  // until the user starts the run (or clicks per-module Retry).
  const sliceHydration = useSelector((s) => ({
    brand_protection:     s.brand.loadedDomainId,
    domain_security:      s.domain.loadedDomainId,
    application_security: s.webScan.loadedDomainId,
    compliance:           s.compliance.loadedDomainId,
    // network_security + scoring_engine don't expose `loadedDomainId`
    // — they have their own per-(domain) state shapes; treat them as
    // unknown on reload so the user runs them (or per-module retry).
  }));
  useEffect(() => {
    if (!domains?.length) return;
    for (const d of domains) {
      const succeeded = [];
      for (const [name, loadedId] of Object.entries(sliceHydration)) {
        if (loadedId === d.id) succeeded.push(name);
      }
      if (succeeded.length > 0) {
        dispatch({
          type: 'assessment/seedDomainModulesFromCache',
          payload: { domainId: d.id, successModules: succeeded },
        });
      }
    }
    // Intentionally limited deps: we only want this to fire when the set
    // of domains changes or the hydration state flips for an existing one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, domains?.length, sliceHydration.brand_protection, sliceHydration.domain_security, sliceHydration.application_security, sliceHydration.compliance]);

  // ── Page-load guard: redirect already-scanned single domains immediately ──
  useEffect(() => {
    if (!isSingleDomainMode || !singleDomain || !companyId) return;
    if (singleDomain.scanned_at != null) {
      navigate('/company/results-dashboard');
    }
  }, [isSingleDomainMode, singleDomain, companyId, navigate]);

  // ── Scan handler ─────────────────────────────────────────────────────────
  // Only enqueue domains that have never been scanned. Already-scanned
  // domains stay visible in the list as "Completed" but the orchestrator
  // skips them so a "Run Assessment" click after adding new domains does
  // not re-scan the existing ones from scratch.
  const handleStartScan = async () => {
    if (scannableDomains.length === 0) {
      // Everything is already scanned — jump straight to the results page.
      if (allDomains.length > 0) navigate('/company/results-dashboard');
      return;
    }
    try {
      await dispatch(runFullAssessment({
        companyId,
        domains: scannableDomains,
      })).unwrap();
    } catch (err) {
      console.error('Assessment failed:', err);
    }
  };

  // ── Auto-redirect on completion ──────────────────────────────────────────
  // Pass C / Task 3 — the auto-redirect now only fires when every module
  // for every displayed domain has reached `success` status. If any module
  // failed, the redirect is suppressed and the user sees the per-module
  // retry UI; the dashboard CTA is also disabled in that case.
  const assessmentState = useSelector((s) => s.assessment);
  const allDomainsClean = useMemo(() => {
    if (displayDomains.length === 0) return false;
    return displayDomains.every((d) => {
      const mods = assessmentState.domainProgress?.[d.id]?.modules;
      if (!mods) return false;
      return ['brand_protection','domain_security','application_security','network_security','compliance','scoring_engine']
        .every((m) => mods[m]?.status === 'success');
    });
  }, [displayDomains, assessmentState.domainProgress]);
  const anyAnyRunning = useMemo(() => {
    return displayDomains.some((d) => {
      const mods = assessmentState.domainProgress?.[d.id]?.modules;
      if (!mods) return false;
      return Object.values(mods).some((m) => m?.status === 'running');
    });
  }, [displayDomains, assessmentState.domainProgress]);

  useEffect(() => {
    if (isComplete && companyId && allDomainsClean) {
      const timer = setTimeout(() => {
        navigate('/company/results-dashboard');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isComplete, companyId, navigate, allDomainsClean]);

  const getDomainLabel = (d) => d.name || d.domain || d.website || `Domain ${d.id}`;

  // ── Render ────────────────────────────────────────────────────────────────
  // Initial-hydration loading state ONLY. Once the assessment has started
  // (isRunning) or finished (isComplete), we must NOT enter the global
  // MainContent loading state — otherwise markDomainScanned.pending,
  // which toggles state.domain.domainsLoading=true between domains, would
  // replace the entire progress UI with a spinner and look like a full-
  // page reload to the user. The progress bars + per-domain rows below
  // are the authoritative loading indicators while the orchestrator runs.
  const showPageLoader =
    (companyLoading || domainsLoading) && !isRunning && !isComplete;

  return (
    <MainContent
      title={isSingleDomainMode ? 'Domain Assessment' : 'Assessment'}
      description={isSingleDomainMode
        ? `Run your security assessment for the selected domain`
        : `Run your security assessment across all domains`}
      isLoading={showPageLoader}
    >

      {/* ── Company header ──────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold text-guardian-navy mb-1" style={FONT}>
              {companyName}
            </h2>
            <p className="text-sm text-gray-400" style={FONT}>
              {displayDomains.length} domain{displayDomains.length !== 1 ? 's' : ''} registered
            </p>
          </div>
          {singleDomainId && singleDomain && singleDomain.scanned_at != null && !isRunning && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-success/10 text-success text-xs font-medium rounded-full">
              <CheckCircle className="w-3.5 h-3.5" />
              Already Scanned
            </span>
          )}
        </div>
      </div>

      {/* ── No domains state ────────────────────────────────────────────── */}
      {displayDomains.length === 0 && !domainsLoading && (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
          <div className="flex flex-col items-center py-10 text-center">
            <Globe className="w-16 h-16 text-gray-200 mb-4" />
            <p className="text-sm text-gray-400" style={FONT}>
              No domains found. Add a domain in Company Profile to begin.
            </p>
          </div>
        </div>
      )}

      {/* ── Pre-scan: Start Assessment ──────────────────────────────────── */}
      {displayDomains.length > 0 && !isRunning && !isComplete && (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-semibold text-guardian-navy" style={FONT}>
                {singleDomain ? 'Domain Assessment' : 'Security Assessment'}
              </h3>
              <p className="text-sm text-gray-400 mt-1" style={FONT}>
                {singleDomain
                  ? `Assessing ${singleDomain.domain || singleDomain.name || 'selected domain'}...`
                  : `Assessment will scan all ${displayDomains.length} domain${displayDomains.length !== 1 ? 's' : ''} sequentially`}
              </p>
            </div>
          </div>

          {/* Domain list preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            {displayDomains.map((domain) => (
              <div
                key={domain.id}
                className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100"
                style={FONT}
              >
                <Globe className="w-5 h-5 text-primary flex-shrink-0" />
                <span className="text-sm font-medium text-guardian-navy truncate">
                  {getDomainLabel(domain)}
                </span>
                {domain.is_primary && (
                  <span className="ml-auto text-[10px] px-2 py-0.5 bg-primary/10 text-primary rounded-full flex-shrink-0">
                    Primary
                  </span>
                )}
              </div>
            ))}
          </div>

          {skippedDomainsCount > 0 && scannableDomains.length > 0 && (
            <div className="mb-4 px-4 py-2.5 bg-info-secondary border border-info/20 rounded-lg text-[12px] text-info" style={FONT}>
              <strong>{skippedDomainsCount}</strong> domain{skippedDomainsCount === 1 ? '' : 's'} already scanned — skipped automatically. The orchestrator will only run on the <strong>{scannableDomains.length}</strong> unscanned domain{scannableDomains.length === 1 ? '' : 's'}.
            </div>
          )}

          <button
            className="px-8 py-2.5 bg-primary text-white rounded-full font-medium text-sm hover:opacity-90 transition-colors disabled:opacity-50 flex items-center gap-2"
            style={FONT}
            onClick={handleStartScan}
            disabled={scannableDomains.length === 0 && allDomains.length > 0}
            title={scannableDomains.length === 0 && allDomains.length > 0 ? 'All domains already scanned' : ''}
          >
            <Play className="w-4 h-4" />
            {scannableDomains.length === 0 && allDomains.length > 0
              ? 'All Domains Scanned — View Results'
              : `Start Assessment${scannableDomains.length > 0 && scannableDomains.length !== allDomains.length ? ` (${scannableDomains.length} pending)` : ''}`}
          </button>
        </div>
      )}

      {/* ── Running: Per-domain progress cards ──────────────────────────── */}
      {isRunning && (
        <div className="mb-6">
          {/* Overall progress header */}
          <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-4">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-guardian-navy mb-2" style={FONT}>
                  Running Assessment
                </h3>
                {/*
                  Rotating contextual status — reads the active module from
                  state.assessment.phase, cycles through module-specific
                  messages (Brand Protection / Domain Security / AppSec /
                  Network / Compliance / Cloud). Replaces the previous
                  static "Processing domain X of Y" line.
                */}
                <RotatingAssessmentStatus
                  phase={phase}
                  currentDomain={currentDomainIndex + 1}
                  totalDomains={totalDomains}
                  domainLabel={getDomainLabel(displayDomains[currentDomainIndex] || {})}
                  isComplete={false}
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500 flex-shrink-0">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="font-semibold text-primary" style={FONT}>{progress}%</span>
                <span style={FONT}>Complete</span>
              </div>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out bg-primary"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Per-domain rows */}
          <div className="space-y-2">
            {displayDomains.map((domain, idx) => (
              <DomainProgressRow
                key={domain.id}
                domain={domain}
                progressData={domainProgress[domain.id]}
                isActive={idx === currentDomainIndex}
              />
            ))}
          </div>

          {/* Pass C / Task 3 — per-(domain, module) status grid with retry */}
          <div className="mt-6 space-y-3">
            {displayDomains.map((domain) => (
              <AssessmentProgress
                key={`${domain.id}-modules`}
                companyId={companyId}
                domainId={domain.id}
                label={getDomainLabel(domain)}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Completion state ────────────────────────────────────────────── */}
      {isComplete && (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
          <div className="flex flex-col items-center py-8 text-center">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
              allDomainsClean ? 'bg-success/10' : 'bg-critical/10'
            }`}>
              {allDomainsClean
                ? <CheckCircle className="w-8 h-8 text-success" />
                : <AlertCircle className="w-8 h-8 text-critical" />}
            </div>
            <h3 className="text-lg font-semibold text-guardian-navy mb-2" style={FONT}>
              {allDomainsClean ? 'Assessment Complete' : 'Assessment finished with failures'}
            </h3>
            <p className="text-sm text-gray-400 mb-6" style={FONT}>
              {allDomainsClean
                ? (singleDomain
                    ? 'Domain scanned successfully. Redirecting...'
                    : `All ${displayDomains.length} domain${displayDomains.length !== 1 ? 's' : ''} scanned successfully. Redirecting...`)
                : 'One or more modules failed. Retry the failed modules below before viewing the dashboard.'}
            </p>
            {/* Pass C / Task 3 — explicit "View Results Dashboard" CTA gated
                on every module succeeding. Kept enabled when allDomainsClean
                so the user can navigate immediately without waiting for the
                2-second auto-redirect. */}
            <button
              onClick={() => navigate('/company/results-dashboard')}
              disabled={!allDomainsClean || anyAnyRunning}
              title={!allDomainsClean ? 'Retry failed modules first' : ''}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white text-sm font-medium rounded-full hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={FONT}
            >
              View Results Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Completed domain summary */}
          <div className="space-y-2 mt-4">
            {displayDomains.map((domain) => (
              <div
                key={domain.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-success/5 border border-success/10"
              >
                <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
                <span className="text-sm font-medium text-guardian-navy" style={FONT}>
                  {getDomainLabel(domain)}
                </span>
                <span className="ml-auto text-xs text-success font-medium" style={FONT}>
                  100% Complete
                </span>
              </div>
            ))}
          </div>

          {/* Per-module retry grids shown after a complete-with-failures
              outcome so the user has a clear path back to a clean state. */}
          {!allDomainsClean && (
            <div className="mt-6 space-y-3">
              {displayDomains.map((domain) => (
                <AssessmentProgress
                  key={`${domain.id}-retry`}
                  companyId={companyId}
                  domainId={domain.id}
                  label={getDomainLabel(domain)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Error display ───────────────────────────────────────────────── */}
      {error && (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
          <div className="p-4 bg-critical/5 border border-critical/20 rounded-xl">
            <div className="flex items-center gap-2 text-critical text-sm mb-3" style={FONT}>
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span className="font-semibold">Assessment Error</span>
            </div>
            <p className="text-sm text-critical/80" style={FONT}>{error}</p>
            <button
              onClick={handleStartScan}
              className="mt-4 px-6 py-2 bg-primary text-white rounded-full text-sm font-medium hover:opacity-90 transition-colors"
              style={FONT}
            >
              Retry Assessment
            </button>
          </div>
        </div>
      )}

      {/* ── Assessment Overview — always visible ────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
        <h3 className="text-lg font-semibold text-guardian-navy mb-6" style={FONT}>
          Assessment Overview
        </h3>
        <div className="flex items-center justify-center py-4">
          {!isRunning && !isComplete ? (
            <p className="text-sm text-gray-400" style={FONT}>
              {displayDomains.length === 0
                ? 'Add domains to begin your assessment.'
                : isSingleDomainMode
                  ? 'Click "Start Assessment" to scan the selected domain.'
                  : 'Click "Start Assessment" to scan all domains.'}
            </p>
          ) : (
            <div className="w-full max-w-xl">
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-primary"
                  style={{ width: isComplete ? '100%' : `${progress}%` }}
                />
              </div>
              <div className="mt-3 flex justify-between text-xs text-gray-400" style={FONT}>
                <span>
                  {isComplete ? 'Completed' :
                   isRunning ? `Scanning ${displayDomains[currentDomainIndex]?.domain || displayDomains[currentDomainIndex]?.name || ''}...` :
                   'Ready to start'}
                </span>
                <span>
                  {isComplete ? '100%' : `${progress}%`}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

    </MainContent>
  );
}

export default Assessment;
