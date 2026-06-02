import { Database } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';

/**
 * EvidenceSourcesCard
 *
 * Column 1 — Evidence Sources
 * Lists exactly what was scanned, how data was collected, and what signals
 * were used to power every finding on the Application Security page.
 *
 * Props
 * ─────
 * evidenceSources {string[]} — from buildEvidenceSources() in webScanUtils.js
 */
const EvidenceSourcesCard = ({ evidenceSources }) => (
    <DashboardCard
        cardIcon={<Database />}
        title="Evidence Sources"
        infoText="Lists what was scanned, how data was collected, and what signals were used to generate the findings on this page."
    >
        {evidenceSources.length === 0 ? (
            <div className="space-y-2">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-8 bg-gray-100 rounded-lg animate-pulse" />
                ))}
            </div>
        ) : (
            <div className="space-y-1.5 mt-1">
                {evidenceSources.map((note, i) => (
                    <div key={i} className="flex items-start gap-2 text-[11px] text-gray-500 px-2.5 py-1.5 bg-gray-50 rounded-lg">
                        <span className="text-primary font-bold shrink-0">•</span>
                        <span>{note}</span>
                    </div>
                ))}
            </div>
        )}
    </DashboardCard>
);

export default EvidenceSourcesCard;
