import { useNavigate } from "react-router-dom";
import { Globe, TriangleAlert, Clock, Target, Lock } from "lucide-react";
import DashboardCard from "../common/DashboardCard";
import ScoreBar from "../brand/ScoreBar";
import { SCORING_MODULES, selectBackendModuleScore, selectScoringByDomain } from "../../features/scoringSlice";
import { getScoreValue, getScoreTier, getOverallScoreValue } from "../../utils/scoring";
import { useSelector } from "react-redux";
import { formatDaysToYMD } from "../../utils/helpers";

const BrandProtectionWidgetResultDashboard = ({ domainId, companyId }) => {
    const navigate = useNavigate();
    const { loadingGeneration, summary, impersonations, fakeDomains, darkWeb, ipList } = useSelector((state) => state.brand);
    const scoringDomain = useSelector((state) => selectScoringByDomain(state, domainId));
    const moduleScore = useSelector((state) => selectBackendModuleScore(state, domainId, SCORING_MODULES.brand));

    const riskScore = getScoreValue(moduleScore, getOverallScoreValue(scoringDomain, 0));
    const overallRiskLevel = getScoreTier(scoringDomain, moduleScore);

    const bpItems = [
        {
            icon: <Globe size={14} />,
            label: 'Fake Domains',
            count: fakeDomains.length,
            color: 'text-[#EF3737]',
            bg: 'bg-[#EF37371F]',
        },
        {
            icon: <TriangleAlert size={14} />,
            label: 'Domain Impersonations',
            count: impersonations.length,
            color: 'text-[#FA9E15]',
            bg: 'bg-[#FA9E151F]',
        },
        {
            icon: <TriangleAlert size={14} />,
            label: `Domain Expiring in ${formatDaysToYMD(summary?.daysLeft)}`,
            count: '!',
            color: 'text-[#FA9E15]',
            bg: 'bg-[#EF37371F]',
        }, ,
        {
            icon: <Target size={14} />,
            label: 'Malicious IPs',
            count: ipList.length,
            color: 'text-[#EF3737]',
            bg: 'bg-[#EF37371F]',
        },
        {
            icon: <Lock size={14} />,
            label: 'Leaked Credentials',
            count: darkWeb.length,
            color: 'text-[#EF3737]',
            bg: 'bg-[#EF37371F]',
        },
    ];

    return (
        <DashboardCard
            cardIcon={<Globe size={20} />}
            cardIconClass='icon-globe'
            title='Brand Protection'
            onClick={() => navigate('/company/brand-protection')}
            isLoading={loadingGeneration}
            cursorPointer
        >
            <div>
                <div className="flex items-center justify-center mb-5">
                    <div className="flex items-center justify-center gap-2">
                        <ScoreBar
                            label='Brand Risk'
                            score={riskScore}
                            displayValue={riskScore}
                            riskLevel={overallRiskLevel}
                            position={{ top: '95px' }}
                        />
                    </div>
                </div>
            </div>

            <div className="border-t border-[#E6EDFF] my-[6px]" />

            <div className="space-y-2">
                {bpItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                        <span className="text-[#6B7280] w-[14px] flex justify-center shrink-0">
                            {item.icon}
                        </span>
                        <span
                            className={`inline-flex items-center justify-center rounded-md min-w-[24px] h-[18px] font-bold text-[11px] px-[5px] shrink-0 font-Roobert ${item.bg} ${item.color}`}
                        >
                            {item.count}
                        </span>
                        <span className="font-Roobert text-[12px] text-[#40407B]">{item.label}</span>
                    </div>
                ))}
            </div>

            <div className="mt-2 pt-2 flex justify-between border-t border-[#E6EDFF]">
                <span className="font-Roobert text-[11px] text-primary">
                    {impersonations.length} new impersonation domains detected today
                </span>
                <span className="font-Roobert text-[11px] text-primary cursor-pointer hover:underline">
                    Click to view complete insights
                </span>
            </div>
        </DashboardCard>
    )
}

export default BrandProtectionWidgetResultDashboard;
