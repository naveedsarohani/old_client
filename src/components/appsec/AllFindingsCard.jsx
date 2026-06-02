import { ShieldIcon } from '../common/Icons';
import DashboardCard from '../common/DashboardCard';
import Table from '../common/Table';
import Badge from '../common/Badge';

/**
 * AllFindingsCard
 *
 * Column 2 — All Findings
 * Aggregated view of every security finding across all web scan modules,
 * sorted by severity. Each row opens VulnSidePanel on click.
 *
 * Props
 * ─────
 * allFindings  {Array}   — from buildAllFindings() in webScanUtils.js
 * isLoading    {boolean} — drives DashboardCard overlay
 * onSelectVuln {func}    — open VulnSidePanel
 */
const AllFindingsCard = ({ allFindings, isLoading, onSelectVuln }) => (
    <DashboardCard
        cardIcon={<ShieldIcon />}
        cardIconClass="icon-shield"
        title="All Findings"
        infoText="Every security finding from all web scan modules. Click a row for full details, impact, and remediation guidance."
        textLabel={`${allFindings.length} total`}
        className="target-findings-card"
        isLoading={isLoading}
    >
        {allFindings.length === 0 ? (
            <p className="text-xs text-success py-2">No findings detected — security posture looks clean.</p>
        ) : (
            <Table header={['Module', 'Check', 'IP / Host', 'Status', 'Severity']} maxHeight="400px">
                {allFindings.map((f, i) => (
                    <tr key={i} className="tr-hover" onClick={() => onSelectVuln(f)}>
                        <td><span className="bp-domain-pill">{f.module}</span></td>
                        <td className="text-xs">{f.title || f.check}</td>
                        <td className="text-[11px] font-mono text-gray-400">{f.ip || '—'}</td>
                        <td className="text-[11px] text-gray-500">{f.status}</td>
                        <td><Badge label={f.severity} /></td>
                    </tr>
                ))}
            </Table>
        )}
    </DashboardCard>
);

export default AllFindingsCard;
