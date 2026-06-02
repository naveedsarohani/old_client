import React from 'react';
import { ShieldAlert, Database, Cloud, Layers } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';
import Badge from '../../../common/Badge';
import CollapsibleTechDetail from '../../../common/CollapsibleTechDetail';

const ICON_MAP = { ShieldAlert, Database, Cloud, Layers };

const CategoryCardWidget = ({ cat, onFindingClick, isLoading = false }) => {
  const Icon = ICON_MAP[cat.iconKey] || ShieldAlert;
  return (
    <DashboardCard
      className={`h-fit ${cat.id}`}
      cardIcon={<Icon size={18} />}
      cardIconClass={cat.iconClass}
      title={cat.name}
      subtitle={`${cat.findings.length} findings across ${cat.services.length} services`}
      label={cat.findings.length === 0 ? 'Safe' : cat.topSev}
      infoText={cat.description}
      isLoading={isLoading}
    >
      <div className="mt-3 mb-3">
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-xs text-gray-500">High+ Risk Exposure</span>
          <span className={`text-sm font-bold ${cat.highPct >= 50 ? 'text-critical' : cat.highPct >= 20 ? 'text-medium' : 'text-success'}`}>
            {cat.highPct}%
          </span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${cat.highPct >= 50 ? 'bg-critical-secondary' : cat.highPct >= 20 ? 'bg-medium-secondary' : 'bg-success-secondary'}`}
            style={{ width: `${cat.highPct}%` }}
          />
        </div>
      </div>
      <div className="space-y-1.5 mb-2">
        {cat.findings.length === 0 && (
          <p className="text-xs text-gray-400 italic text-center py-2">No findings detected</p>
        )}
        {cat.findings.slice(0, 3).map(f => (
          <div
            key={f.id}
            onClick={() => onFindingClick?.(f)}
            className="flex items-center justify-between px-2.5 py-1.5 bg-gray-50 rounded-lg cursor-pointer border border-transparent hover:border-primary/30 transition-colors"
          >
            <span className="text-xs truncate flex-1 mr-2">{f.title}</span>
            <Badge label={f.severity} />
          </div>
        ))}
      </div>
      {cat.findings.length > 3 && (
        <CollapsibleTechDetail label={`View all ${cat.findings.length} findings`}>
          <div className="space-y-1.5 mt-2">
            {cat.findings.slice(3).map(f => (
              <div
                key={f.id}
                onClick={() => onFindingClick?.(f)}
                className="flex items-center justify-between px-2.5 py-1.5 bg-gray-50 rounded-lg cursor-pointer border border-transparent hover:border-primary/30 transition-colors"
              >
                <span className="text-xs truncate flex-1 mr-2">{f.title}</span>
                <Badge label={f.severity} />
              </div>
            ))}
          </div>
        </CollapsibleTechDetail>
      )}
    </DashboardCard>
  );
};

export default CategoryCardWidget;
