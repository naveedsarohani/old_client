import DashboardCard from '../common/DashboardCard';
import DashboardCardSectionCounterBox from '../common/DashboardCardSectionCounterBox';
import Table from '../common/Table';
import Badge from '../common/Badge';

/**
 * SriCheckCard
 *
 * Column 1 — SRI Integrity Check
 * Renders Subresource Integrity audit results. Shows counter-boxes then
 * either a success message or a clickable violation table.
 *
 * Props
 * ─────
 * sriCheck     {object|null}  — raw API 06 response
 * domain       {string}       — fallback domain name
 * isLoading    {boolean}      — drives DashboardCard overlay
 * errorMsg     {string|null}  — error message if fetch failed
 * onSelectVuln {func}         — open VulnSidePanel
 */
const SriCheckCard = ({ sriCheck, domain, isLoading, errorMsg, onSelectVuln }) => (
    <DashboardCard
        title="SRI Integrity Check"
        subtitle={sriCheck
            ? `${sriCheck.total_issues} violation(s) · scanned on ${sriCheck.domain || domain}`
            : 'Subresource Integrity audit'}
        label={
            sriCheck === null ? 'Pending'
            : (sriCheck?.total_issues || 0) === 0 ? 'Safe'
            : 'Medium'
        }
        infoText="Subresource Integrity (SRI) ensures external scripts and stylesheets have not been tampered with. Missing integrity hashes allow supply-chain attacks."
        isLoading={isLoading}
    >
        {errorMsg ? (
            <p className="text-xs text-critical">{errorMsg}</p>
        ) : (
            <>
                <DashboardCardSectionCounterBox boxes={{
                    'Violations': sriCheck?.total_issues ?? '—',
                    'Status':     sriCheck?.status ?? 'checked',
                }} />

                {(sriCheck?.total_issues || 0) === 0 ? (
                    <p className="text-[12px] text-success mt-2">
                        No SRI violations detected — all external resources appear integrity-checked.
                    </p>
                ) : (
                    <Table header={['Resource', 'Issue']} maxHeight="160px">
                        {(sriCheck?.items || []).map((item, i) => (
                            <tr
                                key={i}
                                className="tr-hover"
                                onClick={() => onSelectVuln({
                                    title:          item.url,
                                    severity:       'medium',
                                    module:         'SRI',
                                    description:    `SRI integrity hash missing for: ${item.url}`,
                                    recommendation: 'Add integrity and crossorigin attributes to this resource tag.',
                                })}
                            >
                                <td className="font-mono text-[10px] break-all">{item.url}</td>
                                <td><Badge label="Missing SRI" className="medium" /></td>
                            </tr>
                        ))}
                    </Table>
                )}
            </>
        )}
    </DashboardCard>
);

export default SriCheckCard;
