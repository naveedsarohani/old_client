import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import FilterPill from '../components/issues/FilterPill';
import IssueTableRow from '../components/issues/IssueTableRow';
import PaginationControls from '../components/issues/PaginationControls';
import CustomSelect from '../components/issues/CustomSelect';
import IssueDetailModal from '../components/issues/IssueDetailModal';
import BackArrowIcon from '../components/icons/BackArrowIcon';
import DownloadIcon from '../components/icons/DownloadIcon';
import ReportIcon from '../components/icons/ReportIcon';
import PlusIcon from '../components/icons/PlusIcon';
import { mockRootProps } from './IssuesMockData';
import { IssueSeverity, FilterTab } from './IssuesEnums';
import MainContent from '../components/app/MainContent.jsx';

function Issues() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(FilterTab.AllOpen);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIssues, setSelectedIssues] = useState(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSeverityPills, setActiveSeverityPills] = useState(new Set());
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const ITEMS_PER_PAGE = 11;

  const severityOptions = [
    { value: 'all', label: 'Severity' },
    { value: 'Critical', label: 'Critical' },
    { value: 'Hight', label: 'High' },
    { value: 'Medium', label: 'Medium' },
    { value: 'Low', label: 'Low' }
  ];

  const statusOptions = [
    { value: 'all', label: 'Status' },
    { value: 'Open', label: 'Open' },
    { value: 'Ignored', label: 'Ignored' },
    { value: 'Resolved', label: 'Resolved' },
    { value: 'Pending', label: 'Pending' }
  ];

  const ownerOptions = [
    { value: 'all', label: 'Owner' },
    { value: 'Ibrahim', label: 'Ibrahim' },
    { value: 'All', label: 'All' },
    { value: 'Jhon', label: 'Jhon' },
    { value: 'Scott', label: 'Scott' },
    { value: 'David', label: 'David' }
  ];

  // Filter and paginate issues
  const { filteredIssues, totalPages, totalResults } = useMemo(() => {
    let filtered = [...mockRootProps.issues];

    // Apply tab filter
    if (activeTab === FilterTab.CriticalOnly) {
      filtered = filtered.filter(issue => issue.severity === IssueSeverity.Critical);
    }

    // Apply severity dropdown filter
    if (severityFilter !== 'all') {
      filtered = filtered.filter(issue =>
        issue.severity.toLowerCase() === severityFilter.toLowerCase()
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(issue =>
        issue.status.toLowerCase() === statusFilter.toLowerCase()
      );
    }

    // Apply owner filter
    if (ownerFilter !== 'all') {
      filtered = filtered.filter(issue =>
        issue.owner.toLowerCase() === ownerFilter.toLowerCase()
      );
    }

    // Apply severity pills filter
    if (activeSeverityPills.size > 0) {
      filtered = filtered.filter(issue => activeSeverityPills.has(issue.severity));
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(issue =>
        issue.title.toLowerCase().includes(query) ||
        issue.category.toLowerCase().includes(query) ||
        issue.asset.toLowerCase().includes(query)
      );
    }

    const total = filtered.length;
    const pages = Math.ceil(total / ITEMS_PER_PAGE);

    // Paginate
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedIssues = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    return {
      filteredIssues: paginatedIssues,
      totalPages: pages || 1,
      totalResults: total
    };
  }, [mockRootProps.issues, activeTab, severityFilter, statusFilter, ownerFilter, activeSeverityPills, searchQuery, currentPage]);

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedIssues(new Set(filteredIssues.map(issue => issue.id)));
    } else {
      setSelectedIssues(new Set());
    }
  };

  const handleSelectIssue = (id) => {
    const newSelected = new Set(selectedIssues);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIssues(newSelected);
  };

  const handleIssueClick = (id) => {
    const issue = mockRootProps.issues.find(i => i.id === id);
    if (issue) {
      setSelectedIssue(issue);
      setIsModalOpen(true);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setSelectedIssue(null), 300);
  };

  const handleOwnerChange = (owner) => {
    if (selectedIssue) {
      setSelectedIssue({ ...selectedIssue, owner });
    }
  };

  const handleStatusChange = (status) => {
    if (selectedIssue) {
      setSelectedIssue({ ...selectedIssue, status });
    }
  };

  const toggleSeverityPill = (severity) => {
    const newPills = new Set(activeSeverityPills);
    if (newPills.has(severity)) {
      newPills.delete(severity);
    } else {
      newPills.add(severity);
    }
    setActiveSeverityPills(newPills);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MainContent title="Issues" description="Issue releted with your brand">
      <div className="bg-white rounded-lg p-6 mb-6 flex items-start justify-between">
        <div className="flex items-start gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm text-primary hover:text-[#0A0B77] transition-colors mt-1"
            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
          >
            <BackArrowIcon width={16} height={10} color="#6060A6" />
            Back
          </button>
          <div>
            <h1
              className="text-[22px] font-semibold text-guardian-navy mb-0"
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
              Issues
            </h1>
            <p
              className="text-sm text-[#A5A6D0] mt-0"
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
            >
              Full Inventory across portfolios, sort, filter, assign, and exports.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50 rounded transition-colors"
            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
          >
            Export CSV
            <img src="/images/export-icon.svg" alt="Download" className='w-5 h-5' />
          </button>
          <div className="w-px h-2.5 border-l border-[#DDDEEF]"></div>
          <button
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50 rounded transition-colors"
            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
          >
            Generate Reports
            <img src="/images/reports-icon.svg" alt="Download" className='w-5 h-5' />
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-[10px] p-6">
        {/* Filter Tabs and Dropdowns */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-0">
            <button
              onClick={() => setActiveTab(FilterTab.AllOpen)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === FilterTab.AllOpen
                ? 'text-primary border-b-2 border-primary'
                : 'text-primary hover:text-[#0A0B77]'
                }`}
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
              All Open
            </button>
            <div className="w-px h-2.5 border-l border-[#DDDEEF] mx-2"></div>
            <button
              onClick={() => setActiveTab(FilterTab.CriticalOnly)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === FilterTab.CriticalOnly
                ? 'text-primary border-b-2 border-primary'
                : 'text-primary hover:text-[#0A0B77]'
                }`}
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
              Critical Only
            </button>
            <div className="w-px h-2.5 border-l border-[#DDDEEF] mx-2"></div>
            <button
              onClick={() => setActiveTab(FilterTab.CloudExposure)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === FilterTab.CloudExposure
                ? 'text-primary border-b-2 border-primary'
                : 'text-primary hover:text-[#0A0B77]'
                }`}
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
              Cloud Exposure
            </button>
            <div className="w-px h-2.5 border-l border-[#DDDEEF] mx-2"></div>
            <button
              className="flex items-center gap-0.5 px-4 py-2 text-sm font-medium text-primary hover:text-[#0A0B77] transition-colors underline"
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
              Save Current
              <PlusIcon width={12} height={12} color="#6060A6" />
            </button>
          </div>

          <div className="flex items-center gap-3.5">
            <CustomSelect
              value={severityFilter}
              onChange={setSeverityFilter}
              options={severityOptions}
              placeholder="Severity"
              type="severity"
            />

            <CustomSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              placeholder="Status"
              type="status"
            />

            <CustomSelect
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={ownerOptions}
              placeholder="Owner"
              type="owner"
            />

            <button
              className="px-4 py-1.5 bg-primary text-white text-sm font-medium rounded hover:bg-[#5050A0] transition-colors"
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
              Save View
            </button>
          </div>
        </div>

        {/* Search and Severity Pills */}
        <div className="flex items-center justify-between mb-8">
          <div className="relative w-[330px]">
            <input
              type="text"
              placeholder="Search Title, assets, category...."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-4 pr-10 py-2.5 border border-[#B8B9DA] rounded-[10px] text-xs text-[#A5A6D0] placeholder-[#A5A6D0] focus:outline-none focus:border-primary"
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 500 }}
            />
            <Search
              size={12}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <FilterPill
              severity={IssueSeverity.Critical}
              active={activeSeverityPills.has(IssueSeverity.Critical)}
              onClick={() => toggleSeverityPill(IssueSeverity.Critical)}
            />
            <FilterPill
              severity={IssueSeverity.High}
              active={activeSeverityPills.has(IssueSeverity.High)}
              onClick={() => toggleSeverityPill(IssueSeverity.High)}
            />
            <FilterPill
              severity={IssueSeverity.Medium}
              active={activeSeverityPills.has(IssueSeverity.Medium)}
              onClick={() => toggleSeverityPill(IssueSeverity.Medium)}
            />
            <FilterPill
              severity={IssueSeverity.Low}
              active={activeSeverityPills.has(IssueSeverity.Low)}
              onClick={() => toggleSeverityPill(IssueSeverity.Low)}
            />
            <span
              className="text-xs font-medium text-[#A5A6D0] ml-2"
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
              {totalResults} Results
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="border-2 border-[#F1F1FA] rounded-b-[20px] overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#EDEDFD]">
              <tr>
                <th className="py-3 px-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedIssues.size === filteredIssues.length && filteredIssues.length > 0}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="w-[15px] h-[15px] rounded-[3px] border border-[#E1E1F2] cursor-pointer"
                  />
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Severity
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Category
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Title
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Asset
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Source
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Discovered
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  SLA Due
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Owner
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Impact
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Status
                </th>
                <th
                  className="py-3 px-3 text-left text-xs font-medium text-primary"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {filteredIssues.length === 0 ? (
                <tr>
                  <td colSpan="12" className="py-8 text-center text-[#A5A6D0]">
                    No issues found
                  </td>
                </tr>
              ) : (
                filteredIssues.map((issue) => (
                  <IssueTableRow
                    key={issue.id}
                    issue={issue}
                    isSelected={selectedIssues.has(issue.id)}
                    onSelect={handleSelectIssue}
                    onClick={handleIssueClick}
                  />
                ))
              )}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="px-6 pb-6 bg-white">
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </div>

      <IssueDetailModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        issue={selectedIssue}
        onOwnerChange={handleOwnerChange}
        onStatusChange={handleStatusChange}
      />
    </MainContent>
  );
}

export default Issues;
