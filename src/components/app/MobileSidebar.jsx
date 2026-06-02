import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../features/authSlice';
import Navigations from './Navigations';
import UserCard from './UserCard';
import { Fragment } from 'react';

const MobileSidebar = ({ isOpen, onClose }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { company } = useSelector((state) => state.company);
    const { domains } = useSelector((state) => state.domain);

    const anyScanned = domains.some(d => d.scanned_at != null);

    const handleLogout = async () => {
        dispatch(logout());
        navigate('/login');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <Fragment>
            <div className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" onClick={onClose}></div>

            <div className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 lg:hidden overflow-y-auto">
                <div className="p-6">
                    <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors" >
                        <svg className="w-6 h-6 text-[#0A0B77]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    <UserCard type="mobile" />

                    <div className="space-y-3 mb-6">
                        {!company && <button onClick={() => { navigate('/add-company'); onClose(); }} className="w-full bg-[#10B981] hover:bg-[#059669] text-white px-6 py-3 rounded-full font-medium text-sm transition-colors flex items-center justify-center gap-2" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                            Add New
                        </button>}

                        {company && <button onClick={() => {
                            if (anyScanned) {
                                navigate('/company/domains');
                            } else {
                                navigate('/company/assessment');
                            }
                            onClose();
                        }} className="w-full border-2 border-primary text-primary px-6 py-3 rounded-full font-medium text-sm hover:bg-primary hover:text-white transition-colors flex items-center justify-center gap-2" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                            {anyScanned ? 'My Domains' : 'Assessment'}
                        </button>}
                    </div>

                    <Navigations isMobile onItemClick={onClose} />

                    <div className="mt-6 pt-6 border-t border-gray-200">
                        <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg font-medium text-sm" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            Logout
                        </button>
                    </div>
                </div>
            </div>
        </Fragment>
    );
};

export default MobileSidebar;
