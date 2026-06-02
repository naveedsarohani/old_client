import React from 'react';
import { GitBranch } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';

const ComplianceImpactWidget = ({ data, isLoading = false }) => {
  return (
    <DashboardCard className="h-fit" cardIcon={<GitBranch size={18} />} cardIconClass="bg-primary-secondary text-primary" title="Compliance Impact" subtitle="Framework findings summary" infoText="Pass/fail count per compliance framework based on mapped service findings." isLoading={isLoading}>
      <div className="space-y-3 mt-3">
        {data.map(fw => (
          <div key={fw.name}>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[12px] font-semibold text-gray-700">{fw.name}</span>
              <span className={`text-[12px] font-bold ${fw.failed === 0 ? 'text-success' : fw.failed <= 2 ? 'text-medium' : 'text-critical'}`}>{fw.failed === 0 ? 'Clean' : `${fw.failed} issues`}</span>
            </div>
            <div className="flex justify-between mt-0.5">
              <span className="text-[10px] text-gray-400">{fw.passed} passed · {fw.failed} failed</span>
              <span className="text-[10px] text-gray-400">{fw.total} checks</span>
            </div>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
};

export default ComplianceImpactWidget;
