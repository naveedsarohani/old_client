import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Globe, Play,
  ArrowRight,
} from 'lucide-react';
import MainContent from '../../../components/app/MainContent.jsx';
import DashboardCard from '../../../components/common/DashboardCard.jsx';
import { getCompany, setSelectedDomainId } from '../../../features/companySlice';

const FONT = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

/* ── Domain Card (uses DashboardCard for consistent card chrome) ──────────── */
function DomainCard({ domain }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isScanned = domain.scanned_at != null;
  const label = domain.domain || domain.name || domain.id;
  const letter = label.charAt(0).toUpperCase();

  const handleViewDashboard = () => {
    dispatch(setSelectedDomainId(domain.id));
    navigate('/company/results-dashboard');
  };

  const handleRunAssessment = () => {
    dispatch(setSelectedDomainId(domain.id));
    navigate('/company/assessment');
  };

  const cardIcon = (
    <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
      {letter}
    </span>
  );

  const subtitleParts = [];
  if (domain.is_primary) subtitleParts.push('Primary');
  if (domain.scanned_at) {
    subtitleParts.push(`Last scanned: ${new Date(domain.scanned_at).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    })}`);
  } else if (domain.created_at) {
    subtitleParts.push(`Added: ${new Date(domain.created_at).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    })}`);
  }

  return (
    <DashboardCard
      cardIcon={cardIcon}
      title={label}
      subtitle={subtitleParts.join('  ·  ')}
      cursorPointer={isScanned}
      onClick={isScanned ? handleViewDashboard : undefined}
      className="h-full"
    >
      <div className="mt-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          {isScanned ? (
            <button
              onClick={handleViewDashboard}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-full text-xs font-semibold hover:opacity-90 transition-colors"
              style={FONT}
            >
              View Dashboard
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleRunAssessment}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-full text-xs font-semibold hover:opacity-90 transition-colors"
              style={FONT}
            >
              <Play className="w-3.5 h-3.5" />
              Run Assessment
            </button>
          )}
        </div>
      </div>
    </DashboardCard>
  );
}

/* ── Main Company Domains Page ────────────────────────────────────────────── */
function CompanyDomains() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { company, loading: companyLoading } = useSelector((state) => state.company);
  const { domains: backendDomains, domainsLoading } = useSelector((state) => state.domain);

  // Hydrate from backend on every mount — do NOT trust stale/incomplete local state
  useEffect(() => {
    if (company?.id) {
      dispatch(getCompany(company.id));
    }
  }, [dispatch, company?.id]);

  // Backend domain list is authoritative; fall back to company.domains only
  // while the backend fetch is still in flight.
  const domains = backendDomains?.length > 0
    ? backendDomains
    : (company?.domains || []);

  const companyName = company?.name || company?.website || 'Your Organization';
  const isLoading = companyLoading || domainsLoading;

  return (
    <MainContent
      title="Company Domains"
      description="Select a domain to view its security dashboard"
      isLoading={isLoading}
    >
      {/* ── Company header ────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold text-guardian-navy mb-1" style={FONT}>
              {companyName}
            </h2>
            <p className="text-sm text-gray-400" style={FONT}>
              {domains.length} domain{domains.length !== 1 ? 's' : ''} registered
            </p>
          </div>
          <button
            onClick={() => navigate('/company/assessment')}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-full text-xs font-semibold hover:opacity-90 transition-colors"
            style={FONT}
          >
            <Play className="w-3.5 h-3.5" />
            Run Assessment
          </button>
        </div>
      </div>

      {/* ── No domains state ──────────────────────────────────────────── */}
      {domains.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
          <div className="flex flex-col items-center py-10 text-center">
            <Globe className="w-16 h-16 text-gray-200 mb-4" />
            <p className="text-sm text-gray-400" style={FONT}>
              No domains found. Add a domain in Company Profile to begin.
            </p>
          </div>
        </div>
      )}

      {/* ── Domain grid ───────────────────────────────────────────────── */}
      {domains.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {domains.map((domain) => (
            <DomainCard
              key={domain.id}
              domain={domain}
            />
          ))}
        </div>
      )}
    </MainContent>
  );
}

export default CompanyDomains;
