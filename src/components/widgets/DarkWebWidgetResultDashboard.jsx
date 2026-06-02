import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ShieldIcon } from '../common/Icons';
import DashboardCard from '../common/DashboardCard';
import Badge from '../common/Badge';
import { maskEmail } from '../../utils/helpers';

const normalizeRisk = (risk) => {
    const r = risk?.toLowerCase();
    if (r === 'high' || r === 'severe' || r === 'critical') return 'high';
    if (r === 'medium' || r === 'moderate') return 'medium';
    return 'low';
};

const DarkWebWidgetResultDashboard = ({ domainId, companyId }) => {
    const navigate = useNavigate();
    const { darkWeb, loadingDarkWeb } = useSelector((state) => state.brand);

    const displayItems = darkWeb.slice(0, 3);
    const uniqueSources = [...new Set(darkWeb.map((i) => i.source))].length;

    return (
        <DashboardCard
            cardIcon={<ShieldIcon />}
            cardIconClass="icon-shield"
            title="Dark Web Intelligence"
            onClick={() => navigate('/company/brand-protection')}
            cursorPointer
            isLoading={loadingDarkWeb}
        >
            {/* Legend — uses same global color tokens as Badge */}
            <div className="flex items-center gap-3 text-xs text-info mb-4 mt-1">
                <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-success rounded-sm inline-block" />
                    <span>Low</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-medium rounded-sm inline-block" />
                    <span>Medium</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-high rounded-sm inline-block" />
                    <span>High</span>
                </div>
            </div>

            {/* Credential entries */}
            <div className="space-y-3 mb-4">
                {displayItems.length === 0 && !loadingDarkWeb ? (
                    <p className="text-xs text-info italic">No leaked credentials detected.</p>
                ) : (
                    displayItems.map((item, i) => (
                        <div key={i} className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 truncate">
                                    {maskEmail(item.email)}
                                </p>
                                <p className="text-xs text-info truncate">{item.source}</p>
                            </div>
                            <Badge label={normalizeRisk(item.risk)} />
                        </div>
                    ))
                )}
            </div>

            {/* Footer */}
            <div className="mt-2 pt-2 flex justify-between border-t border-[#E6EDFF] text-[11px]">
                <span className="text-info">
                    <strong className="text-gray-900">{darkWeb.length}</strong> Exposed &middot;{' '}
                    <strong className="text-gray-900">{uniqueSources}</strong> Sources
                </span>
                <span className="text-primary hover:underline">
                    Click to view complete insights
                </span>
            </div>
        </DashboardCard>
    );
};

export default DarkWebWidgetResultDashboard;
