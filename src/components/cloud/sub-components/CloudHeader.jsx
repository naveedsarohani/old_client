import React from 'react';
import { Cloud } from 'lucide-react';

const PROVIDER_TABS = [
  { id: 'aws', name: 'Amazon Web Services', icon: Cloud },
  { id: 'azure', name: 'Microsoft Azure', icon: Cloud },
  { id: 'gcp', name: 'Google Cloud Platform', icon: Cloud },
];

const CloudHeader = ({ activeTab, onTabChange, connections }) => {
  const getConnectionStatus = (provider) => {
    const conn = connections?.[provider];
    if (!conn) return { status: 'unconnected' };
    if (conn.status === 'connected') return { status: 'connected' };
    return { status: 'error' };
  };

  return (
    <div className="mb-6">
      <div className="mb-4">
        <h1 className="text-[32px] text-guardian-navy leading-tight font-bold">Cloud Security</h1>
        <p className="text-sm text-gray-500 mt-1">Continuous posture management for AWS, Azure, and GCP</p>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {PROVIDER_TABS.map((tab) => {
            const connStatus = getConnectionStatus(tab.id);
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm transition ${isActive ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
              >
                <div className="flex items-center gap-2">
                  <tab.icon size={16} />
                  {tab.name}
                  {connStatus.status === 'connected' && <div className="w-2 h-2 rounded-full bg-emerald-500" />}
                  {connStatus.status === 'error' && <div className="w-2 h-2 rounded-full bg-red-500" />}
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default CloudHeader;
