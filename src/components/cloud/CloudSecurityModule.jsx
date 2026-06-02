import React, { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import {
  Cloud, KeyRound, Copy, Check, ChevronRight, ChevronLeft,
  ExternalLink, Loader2, AlertTriangle, X, RefreshCw, ArrowUpRight,
  Lock, Sparkles, Plus, Info, ShieldAlert, Layers,
  CircleCheck, CircleX, Database, Download,
  Zap, Clock, ShieldCheck, Globe, Users, HardDrive,
  TrendingDown, MapPin, Network as NetworkIcon, Target, GitBranch,
} from "lucide-react";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell, PieChart, Pie, AreaChart, Area, Legend,
} from 'recharts';

import { useNavigate } from 'react-router-dom';

import toast from 'react-hot-toast';
import {
  startCloudScan, getCloudScan,
  fetchCloudScans, fetchCloudConnections,
} from '../../features/cloudSlice';
import { fetchModuleScoring, SCORING_MODULES, selectBackendModuleScore, selectModuleScoring, selectModuleScoringLoading, selectModuleHistory } from '../../features/scoringSlice';
import { getOverallScoreValue, getScoreTier, getScoreValue, getTrendSource } from '../../utils/scoring';
import ScoreBar from '../brand/ScoreBar';
import TrendIndicator from '../common/TrendIndicator';
import DashboardCard from '../common/DashboardCard';
import SidePanel from '../common/SidePanel';
import Badge from '../common/Badge';
import { CONFIG } from './cloudConstants';
import CloudHeader from './sub-components/CloudHeader';
import CloudHistorySelector from './sub-components/CloudHistorySelector';
import CloudOnboardingForm from './sub-components/CloudOnboardingForm';
import CloudAnalyticsGrid from './sub-components/CloudAnalyticsGrid';

/* ------------------------------------------------------------------ */
/*  CloudFindingSidePanel                                             */
/* ------------------------------------------------------------------ */
const CloudFindingSidePanel = ({ finding, onClose }) => {
  if (!finding) return null;
  const sevKey = finding.severity?.toLowerCase();
  const sevColors = {
    critical: 'bg-red-50 text-red-600',
    high: 'bg-orange-50 text-orange-600',
    medium: 'bg-amber-50 text-amber-600',
    low: 'bg-sky-50 text-sky-700',
  };
  const iconClass = sevColors[sevKey] ?? 'bg-gray-100 text-gray-500';
  return (
    <SidePanel title="Cloud Finding" subtitle={finding.title} onClose={onClose}>
      <div className="p-4 space-y-5">
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg ${iconClass}`}>
              <ShieldAlert size={16} />
            </div>
            <div>
              <div className="text-[14px] font-bold text-gray-900">{finding.title}</div>
              <div className="text-[11px] text-gray-500 font-medium">{finding.service} · {finding.tool === 'prowler' ? 'Security Scan' : finding.tool === 'scoutsuite' ? 'Compliance' : finding.tool}</div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
              <span className="text-[12px] text-gray-500">Severity</span>
              <Badge label={finding.severity} />
            </div>
            {finding.eventCode && (
              <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                <span className="text-[12px] text-gray-500">Check ID</span>
                <code className="font-mono text-[11px] text-gray-700">{finding.eventCode}</code>
              </div>
            )}
            {finding.resources?.length > 0 && (
              <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                <span className="text-[12px] text-gray-500">Affected Resources</span>
                <span className="text-[12px] font-semibold text-gray-800">{finding.resources.length}</span>
              </div>
            )}
          </div>
        </div>

        {finding.description && (
          <div>
            <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Info size={13} /> Description
            </h3>
            <div className="bg-white border border-gray-100 rounded-lg p-3">
              <p className="text-[13px] text-gray-700 leading-relaxed m-0">{finding.description}</p>
            </div>
          </div>
        )}

        {finding.detail && (
          <div>
            <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <AlertTriangle size={13} /> Detail / Remediation
            </h3>
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3">
              <p className="text-[12px] text-emerald-800 leading-relaxed m-0">{finding.detail}</p>
            </div>
          </div>
        )}

        {finding.resources?.length > 0 && (
          <div>
            <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3">Affected Resources</h3>
            <div className="space-y-2">
              {finding.resources.map((r, i) => {
                let consoleUrl = null;
                if (finding.provider === 'aws' || r.uid?.includes('arn:aws:')) {
                  consoleUrl = `https://console.aws.amazon.com/go/view?arn=${encodeURIComponent(r.uid)}`;
                } else if (finding.provider === 'azure' || r.uid?.includes('subscriptions/')) {
                  consoleUrl = `https://portal.azure.com/#@/resource/${encodeURIComponent(r.uid)}`;
                }

                return (
                  <div key={i} className="bg-white border border-gray-100 rounded-lg p-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <code className="font-mono text-xs text-guardian-navy font-semibold truncate max-w-[200px]">{r.name}</code>
                        {r.region && r.region !== "—" && (
                          <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded shrink-0">{r.region}</span>
                        )}
                      </div>
                      {consoleUrl && (
                        <a href={consoleUrl} target="_blank" rel="noreferrer" className="text-[10px] text-primary hover:underline font-semibold flex items-center gap-1 shrink-0">
                          Console <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                    <code className="font-mono text-[10px] text-gray-400 break-all">{r.uid}</code>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {finding.compliance?.length > 0 && (
          <div>
            <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3">Compliance Mappings</h3>
            <div className="flex flex-wrap gap-1.5">
              {finding.compliance.map((c, i) => (
                <span key={i} className="text-[11px] bg-[#EDEDFD] text-primary border border-[#A5A6D0] px-2 py-0.5 rounded">
                  {c.name || c.Name} {c.reference || c.Reference}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <SidePanel.Footer>
        <button
          className="flex-1 p-[9px_6px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors"
          onClick={onClose}
        >
          Close
        </button>
        <button
          className="flex-1 p-[9px_6px] bg-primary text-white rounded-lg text-[12px] font-bold hover:bg-[#40407B] transition-colors"
          onClick={() => navigator.clipboard.writeText(JSON.stringify(finding.raw ?? finding, null, 2))}
        >
          Copy as JSON
        </button>
      </SidePanel.Footer>
    </SidePanel>
  );
};

/* ------------------------------------------------------------------ */
/*  Main Module                                                       */
/* ------------------------------------------------------------------ */
export default function CloudSecurityModule({ companyId }) {
  const { token, loading: authLoading } = useSelector((state) => state.auth);
  const {
    scanData,
    scans,
    scansLoading,
    connections,
  } = useSelector((state) => state.cloud);
  const dispatch = useDispatch();
  const { selectedDomainId } = useSelector((state) => state.company);
  const domainId = selectedDomainId ?? companyId;

  const moduleRecord    = useSelector((state) => selectModuleScoring(state, domainId, SCORING_MODULES.cloud));
  const moduleScore     = useSelector((state) => selectBackendModuleScore(state, domainId, SCORING_MODULES.cloud));
  const historyRecords  = useSelector((state) => selectModuleHistory(state, domainId, SCORING_MODULES.cloud));
  const scoringLoading  = useSelector((state) => selectModuleScoringLoading(state, domainId, SCORING_MODULES.cloud));
  const riskScore       = getScoreValue(moduleScore, getOverallScoreValue(moduleRecord, 0));
  const riskLevel       = getScoreTier(moduleRecord, moduleScore);

  const initialProvider = scanData?.provider || 'aws';
  const [activeTab, setActiveTab] = useState(initialProvider);
  const [scanCache, setScanCache] = useState({});
  const [selectedScanId, setSelectedScanId] = useState({});
  const [isRescanning, setIsRescanning] = useState(false);
  const [rescanProgress, setRescanProgress] = useState({ phase: '', elapsed: 0 });
  const [selectedFinding, setSelectedFinding] = useState(null);
  const [error, setError] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Preload existing Redux scanData into cache
  useEffect(() => {
    if (scanData && scanData.provider && !scanCache[scanData.provider]) {
      setScanCache(prev => ({
        ...prev,
        [scanData.provider]: {
          provider: scanData.provider,
          data: scanData,
          timestamp: new Date().toLocaleString(),
          cached: scanData.cached || false,
          source: scanData.source,
        },
      }));
    }
  }, [scanData]); // eslint-disable-line

  // Fetch scan history and connections on mount
  useEffect(() => {
    if (companyId) {
      dispatch(fetchCloudScans(companyId));
      dispatch(fetchCloudConnections(companyId));
    }
  }, [companyId, dispatch]);

  // Fetch backend scoring
  useEffect(() => {
    if (domainId && companyId) {
      dispatch(fetchModuleScoring({ domainId, moduleName: SCORING_MODULES.cloud }));
    }
  }, [dispatch, domainId, companyId]);

  // Auto-load latest scan for each provider when scans list updates
  useEffect(() => {
    if (!scans?.length) return;
    const providers = ['aws', 'azure', 'gcp'];
    providers.forEach(async (p) => {
      if (scanCache[p]) return;
      const providerScans = scans.filter(s => s.provider === p && s.status === 'completed');
      if (providerScans.length === 0) return;
      const latest = providerScans.sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))[0];
      try {
        const action = await dispatch(getCloudScan(latest.scan_id));
        if (getCloudScan.fulfilled.match(action)) {
          const data = action.payload;
          setScanCache(prev => ({
            ...prev,
            [p]: {
              provider: p,
              data,
              timestamp: new Date().toLocaleString(),
              cached: data.cached || false,
              source: data.source,
            },
          }));
        }
      } catch (e) {
        console.error(`Failed to load scan for ${p}`, e);
      }
    });
  }, [scans, dispatch]); // eslint-disable-line

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    setShowOnboarding(false);
  }, []);

  const handleSelectScan = useCallback(async (scanId) => {
    setHistoryLoading(true);
    setSelectedScanId(prev => ({ ...prev, [activeTab]: scanId }));
    const action = await dispatch(getCloudScan(scanId));
    if (getCloudScan.fulfilled.match(action)) {
      const data = action.payload;
      setScanCache(prev => ({
        ...prev,
        [activeTab]: {
          provider: activeTab,
          data,
          timestamp: new Date().toLocaleString(),
          cached: data.cached || false,
          source: data.source,
        },
      }));
    }
    setHistoryLoading(false);
  }, [activeTab, dispatch]);

  const handleScanComplete = useCallback(({ provider, data }) => {
    if (data.status === 'failed') {
      setError(data.error || 'Scan failed. Please check your credentials and try again.');
      return;
    }
    setScanCache(prev => ({
      ...prev,
      [provider]: {
        provider,
        data,
        timestamp: new Date().toLocaleString(),
        cached: data.cached || false,
        source: data.source,
      },
    }));
    setSelectedScanId(prev => ({ ...prev, [provider]: data.scan_id }));
    setShowOnboarding(false);
    if (companyId) dispatch(fetchCloudScans(companyId));
  }, [companyId, dispatch]);

  const handleSyncNow = useCallback(async () => {
    const currentScan = scanCache[activeTab];
    const connectionId = currentScan?.data?.connection_id;
    if (!connectionId) {
      toast.error('Unable to refresh: connection not found for this scan');
      return;
    }
    setIsRescanning(true);
    setRescanProgress({ phase: 'Authenticating with cloud provider…', elapsed: 0 });

    const action = await dispatch(startCloudScan({ connectionId, refresh: true }));

    if (startCloudScan.rejected.match(action)) {
      setIsRescanning(false);
      toast.error(action.payload || 'Failed to start scan');
      return;
    }

    const scanId = action.payload?.scan_id;
    if (!scanId) {
      setIsRescanning(false);
      return;
    }

    const startTime = Date.now();
    const elapsedTimer = setInterval(() => {
      setRescanProgress(p => ({ ...p, elapsed: Math.floor((Date.now() - startTime) / 1000) }));
    }, 1000);

    const phases = [
      'Authenticating with cloud provider…',
      'Enumerating subscriptions and regions…',
      'Scanning identity and access management…',
      'Evaluating storage and database services…',
      'Checking network security configurations…',
      'Running compliance benchmark (CIS)…',
      'Aggregating findings…',
    ];
    let phaseIdx = 0;
    const phaseTimer = setInterval(() => {
      phaseIdx = Math.min(phaseIdx + 1, phases.length - 1);
      setRescanProgress(p => ({ ...p, phase: phases[phaseIdx] }));
    }, 18000);

    const doPoll = async () => {
      const pollAction = await dispatch(getCloudScan(scanId));
      if (getCloudScan.rejected.match(pollAction)) {
        setTimeout(doPoll, CONFIG.POLL_INTERVAL_MS);
        return;
      }
      const data = pollAction.payload;
      if (data?.status === 'completed') {
        clearInterval(elapsedTimer);
        clearInterval(phaseTimer);
        const finalAction = await dispatch(getCloudScan(scanId));
        const finalData = getCloudScan.fulfilled.match(finalAction) ? finalAction.payload : data;
        setIsRescanning(false);
        setScanCache(prev => ({
          ...prev,
          [activeTab]: {
            provider: activeTab,
            data: finalData,
            timestamp: new Date().toLocaleString(),
            cached: finalData.cached || false,
            source: finalData.source,
          },
        }));
        if (finalData.scan_id) setSelectedScanId(prev => ({ ...prev, [activeTab]: finalData.scan_id }));
        toast.success('Scan completed — dashboard refreshed with latest findings');
        if (companyId) dispatch(fetchCloudScans(companyId));
        return;
      }
      if (data?.status === 'failed') {
        clearInterval(elapsedTimer);
        clearInterval(phaseTimer);
        setIsRescanning(false);
        toast.error(data?.error || 'Scan failed');
        return;
      }
      setTimeout(doPoll, CONFIG.POLL_INTERVAL_MS);
    };

    setTimeout(doPoll, CONFIG.POLL_INTERVAL_MS);
  }, [activeTab, scanCache, companyId, dispatch]);


  if (authLoading && !token) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 size={28} className="text-primary animate-spin" />
      </div>
    );
  }

  const providerScans = (scans || []).filter(s => s.provider === activeTab && s.status === 'completed');
  const currentScan = scanCache[activeTab];

  return (
    <div>
      {selectedFinding && (
        <CloudFindingSidePanel
          finding={selectedFinding}
          onClose={() => setSelectedFinding(null)}
        />
      )}

      {error && (
        <div className="mb-4">
          <div className="flex items-start gap-3 px-4 py-3 border rounded-lg bg-red-50 border-red-200 text-red-900">
            <div className="flex-1 text-sm">
              <div className="font-semibold mb-1">Scan failed</div>
              <div>{error}</div>
            </div>
            <button onClick={() => setError(null)}><X size={14} className="opacity-60 hover:opacity-100" /></button>
          </div>
        </div>
      )}

      <CloudHeader
        activeTab={activeTab}
        onTabChange={handleTabChange}
        connections={connections}
      />

      {showOnboarding ? (
        <CloudOnboardingForm
          provider={activeTab}
          companyId={companyId}
          onComplete={handleScanComplete}
          onCancel={() => setShowOnboarding(false)}
        />
      ) : !currentScan ? (
        providerScans.length > 0 || scansLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={28} className="text-primary animate-spin" />
          </div>
        ) : (
          <CloudOnboardingForm
            provider={activeTab}
            companyId={companyId}
            onComplete={handleScanComplete}
            onCancel={() => setShowOnboarding(false)}
          />
        )
      ) : (
        <>
          <CloudHistorySelector
            provider={activeTab}
            scans={providerScans}
            selectedScanId={selectedScanId[activeTab] || providerScans[0]?.scan_id}
            onSelect={handleSelectScan}
          />
          <CloudAnalyticsGrid
            scan={currentScan}
            onFindingClick={setSelectedFinding}
            isRescanning={isRescanning}
            rescanProgress={rescanProgress}
            onSyncNow={handleSyncNow}
            isLoading={historyLoading}
            providerScans={providerScans}
            activeScanId={selectedScanId[activeTab] || providerScans[0]?.scan_id}
            historyRecords={historyRecords}
          />
        </>
      )}

    </div>
  );
}

