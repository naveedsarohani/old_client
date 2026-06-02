import { useEffect } from 'react';
import { X } from 'lucide-react';
import CustomSelect from './CustomSelect';
import SeverityBadge from './SeverityBadge';
import DetailRow from './DetailRow';
import ActionButton from './ActionButton';
import DownloadIcon from '../icons/DownloadIcon';
import ReportIcon from '../icons/ReportIcon';

const IssueDetailModal = ({ isOpen, onClose, issue, onOwnerChange, onStatusChange }) => {
  // Close on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!issue) return null;

  const ownerOptions = [
    { value: 'Ibrahim', label: 'Ibrahim' },
    { value: 'Jhon', label: 'Jhon' },
    { value: 'Scott', label: 'Scott' },
    { value: 'David', label: 'David' },
    { value: 'Unassigned', label: 'Unassigned' }
  ];

  const statusOptions = [
    { value: 'Open', label: 'Open' },
    { value: 'Ignored', label: 'Ignored' },
    { value: 'Resolved', label: 'Resolved' },
    { value: 'Pending', label: 'Pending' }
  ];

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-black transition-opacity duration-300 z-40 ${
          isOpen ? 'opacity-30' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={`fixed top-0 left-0 h-full w-full max-w-6xl bg-white shadow-2xl z-50 overflow-y-auto transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <style>{`
          .modal-content::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        <div className="p-8 modal-content">
          {/* Header */}
          <div className="flex items-start justify-between mb-8">
            <div className="flex-1">
              <h2 
                className="text-[22px] font-semibold text-guardian-navy mb-1"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
              >
                {issue.title}
              </h2>
              <p 
                className="text-sm text-[#A5A6D0]"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
              >
                {issue.subtitle || `${issue.category} - ${issue.source}`}
              </p>
            </div>

            <div className="flex items-center gap-2.5 ml-4">
              <button 
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50 rounded transition-colors"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
              >
                Export CSV
          <img className="mt-0.5 w-5 h-5" src="/images/export-icon.svg" alt="Download" />
              </button>
              <div className="w-px h-2.5 border-l border-[#DDDEEF]"></div>
              <button 
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50 rounded transition-colors"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
              >
                Generate Reports
                <img className="mt-0.5 w-5 h-5" src="/images/reports-icon.svg" alt="Download" />
                </button>
              <button
                onClick={onClose}
                className="ml-2 p-2 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X size={20} color="#6B7280" />
              </button>
            </div>
          </div>

          {/* Filter Controls */}
          <div className="flex items-center justify-between mb-7 rounded-lg p-4" style={{ backgroundColor: 'rgba(245, 245, 255, 1)' }}>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <span 
                  className="text-sm text-[#A5A6D0]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
                >
                  Owner:
                </span>
                <div 
                  className="px-4 py-2 bg-[#F5F5FF] border border-primary rounded-full text-sm text-primary shadow-sm"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
                >
                  {issue.owner}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span 
                  className="text-sm text-[#A5A6D0]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
                >
                  Status:
                </span>
                <div 
                  className="px-4 py-2 bg-[#F5F5FF] border border-primary rounded-full text-sm text-primary shadow-sm"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
                >
                  {issue.status}
                </div>
              </div>
            </div>

            <button
              className="px-4 py-1.5 bg-primary text-white text-sm font-medium rounded hover:bg-[#5050A0] transition-colors"
            >
              Save View
            </button>
          </div>

          {/* Details Table */}
          <div className="bg-white rounded-lg border border-[#E1E1F2]">
            <div className="grid grid-cols-2 border-b border-[#E1E1F2]">
              <div className="py-6 px-6 border-r border-[#E1E1F2]">
                <h3 
                  className="text-base font-medium text-guardian-navy"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Issue Name
                </h3>
              </div>
              <div className="py-6 px-6">
                <h3 
                  className="text-base font-medium text-guardian-navy"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Detail
                </h3>
              </div>
            </div>

            <div>
              <DetailRow label="Severity:">
                <SeverityBadge severity={issue.severity} />
              </DetailRow>

              <DetailRow label="Asset:">
                <span 
                  className="text-sm font-medium text-[#40407B]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  {issue.asset}
                </span>
              </DetailRow>

              <DetailRow label="Discovered:">
                <span 
                  className="text-sm font-medium text-[#40407B]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  {issue.discovered}
                </span>
              </DetailRow>

              <DetailRow label="SLA Due:">
                <span 
                  className="text-sm font-medium text-[#40407B]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  {issue.slaDue}
                </span>
              </DetailRow>

              <DetailRow label="Impact:">
                <span 
                  className="text-sm font-medium text-[#40407B]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  +{issue.impact}
                </span>
              </DetailRow>

              <DetailRow label="CWE:">
                <span 
                  className="text-sm font-medium text-[#40407B]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  {issue.cwe || 'N/A'}
                </span>
              </DetailRow>

              <DetailRow label="OWASP:">
                <span 
                  className="text-sm font-medium text-[#40407B]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  {issue.owasp || 'N/A'}
                </span>
              </DetailRow>

              <DetailRow label="Description:">
                <p 
                  className="text-sm font-medium text-[#40407B]"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  {issue.description || 'No description available.'}
                </p>
              </DetailRow>

              <DetailRow label="Evidence:">
                <a 
                  href="#" 
                  className="text-sm font-medium text-[#40407B] hover:underline"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  {issue.evidence || 'Sample - Link'}
                </a>
              </DetailRow>

              <DetailRow label="Remediation Plan:">
                <div className="space-y-3">
                  {issue.remediationPlan && issue.remediationPlan.length > 0 ? (
                    issue.remediationPlan.map((item, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-[#B8B9DA] mt-1.5 flex-shrink-0"></div>
                        <span 
                          className="text-sm font-medium text-[#40407B]"
                          style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                        >
                          {item}
                        </span>
                      </div>
                    ))
                  ) : (
                    <span 
                      className="text-sm font-medium text-[#40407B]"
                      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                    >
                      No remediation plan available.
                    </span>
                  )}
                </div>
              </DetailRow>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 mt-9">
            <button
              onClick={() => console.log('Create Jira')}
              className="flex items-center gap-2 px-6 py-3 rounded-full hover:opacity-80 transition-opacity"
              style={{ 
                backgroundColor: 'rgba(38, 132, 255, 0.1)',
                border: '2px solid rgba(38, 132, 255, 1)'
              }}
            >
              <img src="/images/jira-logo.png" alt="Jira" className="w-6 h-6" />
              <span 
                className="text-xs font-medium text-[#40407B]"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
              >
                Create Jira
              </span>
            </button>
            <button
              onClick={() => console.log('Create ServiceNow')}
              className="flex items-center gap-2 px-6 py-3 rounded-full hover:opacity-80 transition-opacity"
              style={{ 
                backgroundColor: 'rgba(98, 216, 78, 0.1)',
                border: '2px solid rgba(98, 216, 78, 1)'
              }}
            >
              <img src="/images/servicenow-logo.png" alt="ServiceNow" className="w-6 h-6" />
              <span 
                className="text-xs font-medium text-[#40407B]"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
              >
                Create ServiceNow
              </span>
            </button>
            <button
              onClick={() => console.log('Notify Slack')}
              className="flex items-center gap-2 px-6 py-3 rounded-full hover:opacity-80 transition-opacity"
              style={{ 
                backgroundColor: 'rgba(236, 178, 46, 0.1)',
                border: '2px solid rgba(236, 178, 46, 1)'
              }}
            >
              <img src="/images/slack-logo.png" alt="Slack" className="w-6 h-6" />
              <span 
                className="text-xs font-medium text-[#40407B]"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
              >
                Notify Slack
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default IssueDetailModal;
