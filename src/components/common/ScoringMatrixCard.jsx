import DashboardCard from './DashboardCard';
import RiskMatrix from './RiskMatrix';
import { getMatrixCells, getMatrixSummary } from '../../utils/scoring';

function ScoringMatrixCard({ scoring, isLoading }) {
    const cells = getMatrixCells(scoring);
    const summary = getMatrixSummary(scoring);

    if (!cells.length && !isLoading) return null;

    return (
        <DashboardCard
            title="Risk Priority Matrix"
            subtitle="Asset Value × Severity"
            infoText="Findings are positioned from backend-provided matrix_cell severity and asset value data."
            isLoading={isLoading}
        >
            <RiskMatrix cells={cells} summary={summary} />
        </DashboardCard>
    );
}

export default ScoringMatrixCard;
