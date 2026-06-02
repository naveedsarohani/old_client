import React from 'react';
import { Target, ChevronRight } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';
import Badge from '../../../common/Badge';

const ToxicCombinationsWidget = ({ data, onFindingClick, isLoading = false }) => {
  if (!isLoading && (!data || data.length === 0)) return null;
  return (
    <DashboardCard className="h-fit" cardIcon={<Target size={18} />} cardIconClass="bg-critical-secondary text-critical" title="Toxic Combinations" subtitle={`${data.length} compound risk chain${data.length > 1 ? 's' : ''} detected`} infoText="Multiple co-occurring findings that compound into real attack paths." isLoading={isLoading}>
      <div className="space-y-2 mt-3">
        {data.map(combo => (
          <div
            key={combo.id}
            className="rounded-xl bg-gray-50 border border-gray-100 shadow-sm p-3 cursor-pointer hover:bg-gray-100/80 transition-colors"
            onClick={() => onFindingClick?.({
              id: `toxic-${combo.id}`,
              title: combo.chain.join(' → '),
              severity: combo.severity === 'critical' ? 'Critical' : 'High',
              detail: combo.description,
              service: 'MULTI-SERVICE',
              tool: 'Correlation Analysis',
              remediation: combo.eta,
              resources: [],
            })}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex flex-wrap gap-1">
                {combo.chain.map((step, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <span className="rounded-md bg-white border border-gray-200 px-2 py-0.5 text-[10px] font-medium text-gray-700">{step}</span>
                    {i < combo.chain.length - 1 && <ChevronRight size={10} className="text-gray-300" />}
                  </span>
                ))}
              </div>
              <Badge className={combo.severity === 'critical' ? 'critical' : 'high'} label={combo.severity === 'critical' ? 'Critical' : 'High'} />
            </div>
            <p className="text-[11px] text-gray-600 leading-relaxed">{combo.description}</p>
            <div className="flex gap-3 mt-2 text-[10px] text-gray-400">
              <span>Effort: <span className="font-semibold text-gray-600">{combo.effort}</span></span>
              <span>·</span>
              <span>{combo.eta}</span>
            </div>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
};

export default ToxicCombinationsWidget;
