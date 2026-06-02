import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ShieldCheck, Mail, Lock, Globe } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import ScoreBar from '../brand/ScoreBar';
import Badge from '../common/Badge';
import { SCORING_MODULES, selectBackendModuleScore, selectScoringByDomain } from '../../features/scoringSlice';
import { getScoreValue, getScoreTier, getOverallScoreValue } from '../../utils/scoring';

const DomainSecurityWidgetResultDashboard = ({ domainId, companyId }) => {
    const navigate = useNavigate();
    const { spf, dkim, dmarc, mts, ssl, mxRecords, mailProvider, loading } = useSelector((state) => state.domain);
    const scoringDomain = useSelector((state) => selectScoringByDomain(state, domainId));
    const moduleScore = useSelector((state) => selectBackendModuleScore(state, domainId, SCORING_MODULES.domain));

    // Backend scoring — single source of truth
    const riskScore = getScoreValue(moduleScore, getOverallScoreValue(scoringDomain, 0));
    const riskLevel = getScoreTier(scoringDomain, moduleScore);

    const isLoading = Object.values(loading).some(Boolean);

    const spfStatus   = spf?.result?.status;
    const spfFlags    = spf?.result?.flags ?? {};
    const dkimStatus  = dkim?.result?.status;
    const dmarcPolicy = dmarc?.result?.policy;
    const sslStatus   = ssl?.result?.status;
    const mtaStatus   = mts?.result?.posture?.mta_sts_status;

    const indicators = [
        {
            icon: <Mail size={14} />,
            label: 'SPF',
            ok: spf?.result && spfStatus !== 'missing' && !spfFlags.is_softfail,
        },
        {
            icon: <Mail size={14} />,
            label: 'DKIM',
            ok: ['likely_configured', 'confirmed'].includes(dkimStatus),
        },
        {
            icon: <ShieldCheck size={14} />,
            label: 'DMARC',
            ok: ['quarantine', 'reject'].includes(dmarcPolicy),
        },
        {
            icon: <Lock size={14} />,
            label: 'SSL / TLS',
            ok: sslStatus === 'healthy',
        },
        {
            icon: <Globe size={14} />,
            label: 'MTA-STS',
            ok: mtaStatus !== 'missing' && mtaStatus !== '—',
        },
    ];

    const issueCount = indicators.filter((i) => !i.ok).length;

    return (
        <DashboardCard
            cardIcon={<ShieldCheck size={20} />}
            cardIconClass="icon-shield"
            title="Domain Security"
            onClick={() => navigate('/company/domain-security')}
            cursorPointer
            isLoading={isLoading}
        >
            {/* Score gauge — same layout as Brand Protection widget */}
            <div className="flex items-center justify-center mb-5">
                <ScoreBar
                    label="Domain Risk"
                    score={riskScore}
                    displayValue={riskScore}
                    riskLevel={riskLevel}
                    position={{ top: '95px' }}
                />
            </div>

            <div className="border-t border-[#E6EDFF] my-[6px]" />

            {/* Check indicators — Badge for status, same row pattern as BP widget */}
            <div className="space-y-2">
                {indicators.map(({ icon, label, ok }) => (
                    <div key={label} className="flex items-center gap-2">
                        <span className="text-info w-[14px] flex justify-center shrink-0">
                            {icon}
                        </span>
                        <Badge label={ok ? 'safe' : 'critical'} className={ok ? 'safe' : 'critical'} />
                        <span className="text-[12px] text-[#6B7280]">
                            {label} — {ok ? 'Configured' : 'Issue Detected'}
                        </span>
                    </div>
                ))}
            </div>

            {/* Footer */}
            <div className="mt-2 pt-2 flex justify-between border-t border-[#E6EDFF] text-[11px]">
                <span className="text-primary">
                    {issueCount} check{issueCount !== 1 ? 's' : ''} need attention
                </span>
                <span className="text-primary hover:underline">
                    Click to view complete insights
                </span>
            </div>
        </DashboardCard>
    );
};

export default DomainSecurityWidgetResultDashboard;
