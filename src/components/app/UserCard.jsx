import { Fragment, useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../features/authSlice";
import { useDispatch, useSelector } from "react-redux";
import String from "../../utils/string";

const UserCard = ({ type = "desktop", onCloseMobileMenu }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const user = useSelector((state) => state.auth.user);
    const [showUserMenu, setShowUserMenu] = useState(false);

    const handleLogout = async () => {
        dispatch(logout());
        navigate('/login');
        onCloseMobileMenu();
    };

    if (type === "mobile") {
        return (
            <div className="flex items-center gap-3 mb-6 pt-8">
                {user?.avatar ? (
                    <img src={user.avatar}  alt="Profile" className="w-12 h-12 rounded-full object-cover" />
                ) : (
                    <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-lg">
                        {String.identifiers(user?.name || "User")}
                    </div>
                )}

                <div>
                    <p className="text-sm font-semibold text-[#0A0B77]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                        {String.capEach(user?.name || "User")}
                    </p>
                    <p className="text-xs text-[#BCBABA]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                        {user?.type === 1 ? 'User' : 'Admin'}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative" style={{zIndex: 100}}>
            <div className="hidden sm:flex items-center gap-2 lg:gap-3 cursor-pointer" onClick={() => setShowUserMenu(!showUserMenu)}>
                <div className="hidden lg:block text-right">
                    <p className="text-sm font-semibold text-[#0A0B77] leading-tight" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                        {String.capEach(user?.name || "User")}
                    </p>
                    <p className="text-xs text-[#BCBABA] leading-tight" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                        {user?.type === 1 ? 'User' : 'Admin'}
                    </p>
                </div>

                {user?.avatar ? (
                    <img src={user.avatar} alt="Profile" className="w-8 h-8 lg:w-10 lg:h-10 rounded-full object-cover" />
                ) : (
                    <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm">
                        {String.identifiers(user?.name || "U")}
                    </div>
                )}

                <img src="/images/blue-arrow-down.svg" alt="" className="w-3 h-3" />
            </div>

            {showUserMenu && (
                <Fragment>
                    <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
                    
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 z-20">
                        <div className="p-2">
                            <button onClick={() => { navigate('/profile'); setShowUserMenu(false); }} className="w-full text-left px-4 py-2 text-sm text-[#0A0B77] hover:bg-gray-50 rounded-lg transition-colors" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                Profile Settings
                            </button>
                            {user?.company_id && (
                                <button onClick={() => { navigate('/company-profile'); setShowUserMenu(false); }} className="w-full text-left px-4 py-2 text-sm text-[#0A0B77] hover:bg-gray-50 rounded-lg transition-colors" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                    Company Profile
                                </button>
                            )}
                            {user?.company_id && (
                                <button onClick={() => { navigate('/license'); setShowUserMenu(false); }} className="w-full text-left px-4 py-2 text-sm text-[#0A0B77] hover:bg-gray-50 rounded-lg transition-colors" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                    License
                                </button>
                            )}
                            <div className="border-t border-gray-200 my-2"></div>
                            <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                Logout
                            </button>
                        </div>
                    </div>
                </Fragment>
            )}
        </div>
    );
};

export default UserCard;
