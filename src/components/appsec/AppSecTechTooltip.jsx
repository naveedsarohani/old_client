import Tooltip from "../common/ToolTip";

const SEV_COLOR = {
    safe: 'text-success',
    low: 'text-low',
    medium: 'text-medium',
    high: 'text-high',
    critical: 'text-critical',
    outdated: 'text-medium',
    healthy: 'text-success',
    missing: 'text-critical',
};

const statusColor = (key) => SEV_COLOR[key?.toLowerCase()] ?? 'text-info';

const Row = ({ label, value, colorKey }) => (
    <div className="flex justify-between items-center text-[11px]">
        <span className="text-gray-600 font-semibold">{label}</span>
        <span className={`font-bold capitalize ${statusColor(colorKey)}`}>{value}</span>
    </div>
);

const AppSecTechTooltip = ({ targetId, techCount = 0, outdatedCount = 0, cveCount = 0 }) => (
    <Tooltip targetId={targetId}>
        <div className="space-y-2.5">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                <span className="text-[12px] font-bold text-gray-700">Technology & Vulnerability Status</span>
            </div>

            <Row
                label="Technologies Detected"
                value={`${techCount} found`}
                colorKey="safe"
            />
            <Row
                label="Outdated Components"
                value={outdatedCount > 0 ? `${outdatedCount} outdated` : 'All current'}
                colorKey={outdatedCount > 0 ? 'medium' : 'safe'}
            />
            <Row
                label="Known CVEs"
                value={cveCount > 0 ? `${cveCount} CVEs` : 'None detected'}
                colorKey={cveCount > 10 ? 'critical' : cveCount > 0 ? 'high' : 'safe'}
            />

            <div className="border-t border-gray-100 pt-2 mt-1 space-y-1.5">
                <p className="text-[9px] text-gray-400 font-medium uppercase tracking-wide mb-1">Risk context</p>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                    {cveCount > 10
                        ? 'Critical CVEs detected in your stack. Patch immediately.'
                        : cveCount > 0
                            ? 'Some CVEs present. Review and patch outdated components.'
                            : 'Technology stack appears up to date.'}
                </p>
            </div>
        </div>
    </Tooltip>
);

export default AppSecTechTooltip;