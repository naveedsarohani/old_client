import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainContent from '../../components/app/MainContent.jsx';
import { useDispatch, useSelector } from 'react-redux';
import String from '../../utils/string.js';
import { getCompany, setSelectedDomainId } from '../../features/companySlice.js';
import DashboardCard from '../../components/common/DashboardCard.jsx';
import ResultsDashboard from './company/ResultsDashboard.jsx';

function Dashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth.user);
  const { company, loading } = useSelector((state) => state.company);
  const domains = company?.domains || [];

  useEffect(() => {
    if (!company && user?.company_id) {
      dispatch(getCompany(user.company_id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, user?.company_id]);

  // ── Conditional rendering: company exists → ResultsDashboard ────────────
  if (company?.id) {
    return <ResultsDashboard />;
  }

  const handleAddCompany = () => {
    if (!company) {
      navigate('/add-company');
    }
  };

  const handleConnectCloud = () => {
    if (company && domains[0]?.id) {
      dispatch(setSelectedDomainId(domains[0].id));
      navigate('/company/cloud-security');
    }
  };

  return (
    <MainContent title="Dashboard" description="Your personal dashboard" isLoading={loading}>
      <div className="mb-6">
        <div className="rounded-xl p-6 border shadow-sm bg-white">
          <div className="flex items-center gap-2 mb-2">
            <img src="/images/wave.gif" alt="Waving Hand" className="w-6 h-6 animate-bounce" />
            <h1 className="text-2xl font-bold text-guardian-navy">
              Welcome, {String.capEach(user?.name || 'User')}
            </h1>
          </div>
          <p className="text-gray-600 text-sm">Let's get you started in 3 steps</p>
        </div>
      </div>

      <DashboardCard isLoading={loading}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-start mb-6 gap-3">
          <h2 className="text-2xl font-bold text-guardian-navy">Get Started In 3 Steps</h2>
          <div className="hidden sm:flex items-center gap-4 text-sm font-medium">
            <span className={company ? "text-green-500" : "text-[#40407B]"}>Add Company</span>
            <span className="text-gray-300">→</span>
            <span className={company ? "text-[#40407B]" : "text-gray-400"}>Connect Cloud</span>
            <span className="text-gray-300">→</span>
            <span className="text-gray-400">Generate Report</span>
          </div>
        </div>

        <div className="flex-1 flex items-center p-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">

            <div
              onClick={handleAddCompany}
              className={`rounded-2xl p-5 text-white relative overflow-hidden transition-all flex items-center gap-4 
                ${company
                  ? "bg-gray-400 cursor-not-allowed opacity-80"
                  : "bg-[#40407B] cursor-pointer hover:-translate-y-1 group"}`}
            >
              <div className="flex-shrink-0">
                <div className="w-16 h-16 rounded-xl flex items-center justify-center">
                  <img src="/images/add.png" alt="Add" className={`w-14 h-14 ${company ? "grayscale" : ""}`} />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">
                  {company ? "Company Added" : "Add Your First Company"}
                </h3>
                <p className="text-sm text-[#E6EDFF] mt-1">
                  {company ? "Step completed successfully" : "Set up your portfolio by adding a company"}
                </p>
              </div>
              {company && (
                <div className="absolute top-2 right-2">
                  <div className="bg-green-500 rounded-full p-1">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            <div
              onClick={handleConnectCloud}
              className={`rounded-2xl p-5 border relative overflow-hidden flex items-center gap-4 transition-all
                ${company
                ? "bg-[#40407B] text-white cursor-pointer hover:-translate-y-1 shadow-md border-transparent"
                : "bg-white border-gray-200 text-gray-400"}`}
            >
              <div className="flex-shrink-0">
                <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${company ? "bg-white/10" : "bg-gray-50"}`}>
                  <img src="/images/cloud.svg" alt="Cloud" className={`w-9 h-9 ${!company ? "grayscale opacity-50" : "brightness-200"}`} />
                </div>
              </div>
              <div className="flex-1">
                <h3 className={`font-semibold text-lg ${!company ? "text-gray-400" : "text-white"}`}>
                  Connect Cloud
                </h3>
                <p className={`text-sm mt-1 ${!company ? "text-gray-400" : "text-[#E6EDFF]"}`}>
                  Connect to AWS, Azure, or GCP account
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-200 text-gray-400 relative overflow-hidden flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 bg-gray-50 rounded-xl flex items-center justify-center">
                  <img src="/images/report.png" alt="Report" className="w-9 h-9 grayscale opacity-50" />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">Generate First Report</h3>
                <p className="text-sm mt-1">Create a summary or executive report</p>
              </div>
            </div>

          </div>
        </div>
      </DashboardCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 items-stretch">

        <div className="bg-white rounded-xl h-[280px] border border-gray-200 shadow-sm p-6 flex flex-col items-center text-center">
          <h3 className="text-guardian-navy font-semibold text-lg mb-4">Portfolio Summary</h3>
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="text-4xl font-medium text-guardian-navy mb-2">{company ? 1 : 0}</div>
            <div className="text-[#6B7280] text-sm">Companies</div>
          </div>
        </div>

        <div className="bg-white rounded-xl h-[280px] border border-gray-200 shadow-sm p-6 flex flex-col items-center text-center">
          <h3 className="text-guardian-navy font-semibold text-lg mb-4">Compliance Overview</h3>
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="text-4xl font-medium text-guardian-navy mb-2">-</div>
            <div className="text-[#6B7280] text-sm">Connect To Start Tracking Compliance</div>
          </div>
        </div>

        <div className="bg-white rounded-xl h-[280px] border border-gray-200 shadow-sm p-6 flex flex-col items-center text-center">
          <h3 className="text-guardian-navy font-semibold text-lg mb-4">Risk Matrix</h3>
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="text-4xl font-medium text-guardian-navy mb-2">-</div>
            <div className="text-[#6B7280] text-sm">Add A Company To Populate Risks</div>
          </div>
        </div>

      </div>

      {!company && (
        <button
          onClick={handleAddCompany}
          className="fixed bottom-8 right-8 w-14 h-14 bg-green-500 text-white rounded-full shadow-lg hover:bg-green-600 transition-all hover:scale-110 flex items-center justify-center z-40"
        >
          <img src="/images/pointy.svg" alt="Add company" className="w-7 h-7" />
        </button>
      )}
    </MainContent>
  );
}

export default Dashboard;