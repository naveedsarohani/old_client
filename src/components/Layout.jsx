import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/authSlice';

function Layout({ children }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
    const [showModulesDropdown, setShowModulesDropdown] = useState(false);
      const [mobileModulesOpen, setMobileModulesOpen] = useState(false);
  const location = window.location.pathname;

  const isActive = (path) => location === path;


  // useEffect(() => {
  //   const fetchUserProfile = async () => {
  //     try {
  //       const response = await userAPI.getProfile();
  //       const userData = response.data?.data || response.data;
  //       setUserProfile(userData);
  //     } catch (error) {
  //       console.error('Error fetching user profile:', error);
  //       // If unauthorized, redirect to login
  //       if (error.response?.status === 401) {
  //         navigate('/login');
  //       }
  //       // Set default profile on error
  //       setUserProfile({
  //         name: 'User',
  //         email: '',
  //         role: 'user',
  //         initials: 'U'
  //       });
  //     }
  //   };

  //   fetchUserProfile();
  // }, [navigate]);

  // useEffect(() => {
  //   const fetchNotifications = async () => {
  //     try {
  //       const response = await userAPI.getNotifications();
  //       const notificationsData = response.data?.data || response.data;
  //       setNotifications(notificationsData.notifications || []);
  //       setUnreadCount(notificationsData.unreadCount || 0);
  //     } catch (error) {
  //       console.error('Error fetching notifications:', error);
  //       setNotifications([]);
  //       setUnreadCount(0);
  //     }
  //   };

  //   fetchNotifications();
  // }, []);

  const handleLogout = async () => {
    setShowUserMenu(false)
    dispatch(logout());
  };

  const handleMarkNotificationRead = async (notificationId) => {
    // try {
    //   await userAPI.markNotificationRead(notificationId);
    //   // Update local state
    //   setNotifications(prev =>
    //     prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    //   );
    //   setUnreadCount(prev => Math.max(0, prev - 1));
    // } catch (error) {
    //   console.error('Error marking notification as read:', error);
    // }
  };

  const handleMarkAllRead = async () => {
    // try {
    //   await userAPI.markAllNotificationsRead();
    //   setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    //   setUnreadCount(0);
    // } catch (error) {
    //   console.error('Error marking all notifications as read:', error);
    // }
  };

  // const formatTimeAgo = (timestamp) => {
  //   const now = new Date();
  //   const time = new Date(timestamp);
  //   const diffMs = now - time;
  //   const diffMins = Math.floor(diffMs / 60000);
  //   const diffHours = Math.floor(diffMins / 60);
  //   const diffDays = Math.floor(diffHours / 24);

  //   if (diffMins < 60) return `${diffMins}m ago`;
  //   if (diffHours < 24) return `${diffHours}h ago`;
  //   return `${diffDays}d ago`;
  // };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50';
      case 'high': return 'text-orange-600 bg-orange-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-primary bg-[#6060A61A]';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="min-h-screen">
      <>
        {/* Top Navigation Bar */}
        <div className="bg-white border-b border-gray-200">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16 sm:h-20">
              {/* Left Section - Logo and Search */}
              <div className="flex items-center gap-4 sm:gap-6">
                <img
                  src="/images/Guardian-Gaze-Logo.svg"
                  alt="GuardianGaze Logo"
                  className="h-8 sm:h-10 w-auto cursor-pointer"
                  onClick={() => navigate('/dashboard')}
                />
                <div className="hidden md:flex items-center">
                  <div className="relative">
                    <img
                      src="/images/search.svg"
                      alt="Search"
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 opacity-50"
                    />
                    <input
                      type="text"
                      placeholder="Search..."
                      className="pl-10 pr-4 py-2 w-48 lg:w-64 bg-transparent border-0 text-sm text-[#0A0B77] placeholder-[#BCBABA] focus:outline-none focus:border focus:border-gray-300 focus:rounded-lg transition-all"
                      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                    />
                  </div>
                </div>
              </div>

              {/* Right Section - Buttons and Profile */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Mobile Menu Button */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg className="w-6 h-6 text-[#0A0B77]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>

                {/* Desktop Buttons */}
                <button
                  onClick={() => navigate('/add-company')}
                  className="hidden lg:flex bg-[#10B981] hover:bg-[#059669] text-white px-4 lg:px-6 py-2 lg:py-2.5 rounded-full font-medium text-sm transition-colors items-center gap-2"
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                  Add New
                </button>

                <button className="hidden lg:flex border-2 border-primary text-primary px-4 lg:px-6 py-2 lg:py-2.5 rounded-full font-medium text-sm hover:bg-primary hover:text-white transition-colors items-center gap-2" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                  My Company
                  <img src="/images/blue-arrow-down.svg" alt="" className="w-3 h-3" />
                </button>

                <div className="hidden lg:block w-px h-8 bg-gray-300 mx-2"></div>

                {/* Notifications Bell */}
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="hidden sm:block relative p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <img src="/images/bell-icon.svg" alt="Notifications" className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Notifications Dropdown */}
                  {showNotifications && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowNotifications(false)}
                      />
                      <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-lg border border-gray-200 z-20 max-h-96 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                          <h3 className="font-semibold text-[#0A0B77]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                            Notifications
                          </h3>
                          {unreadCount > 0 && (
                            <button
                              onClick={handleMarkAllRead}
                              className="text-xs text-primary hover:text-[#40407B]"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        <div className="overflow-y-auto max-h-80">
                          {notifications.length === 0 ? (
                            <div className="p-8 text-center text-gray-500">
                              <p>No notifications</p>
                            </div>
                          ) : (
                            notifications.map((notification) => (
                              <div
                                key={notification.id}
                                className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${!notification.read ? 'bg-[#6060A61A]' : ''
                                  }`}
                                onClick={() => handleMarkNotificationRead(notification.id)}
                              >
                                <div className="flex items-start gap-3">
                                  <div className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(notification.severity)}`}>
                                    {notification.severity}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-[#0A0B77] truncate">
                                      {notification.title}
                                    </p>
                                    <p className="text-xs text-gray-600 mt-1">
                                      {notification.message}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-1">
                                      {notification.timestamp}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* User Profile Menu */}
                <div className="relative">
                  <div
                    className="hidden sm:flex items-center gap-2 lg:gap-3 cursor-pointer"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                  >
                    <div className="hidden lg:block text-right">
                      <p className="text-sm font-semibold text-[#0A0B77] leading-tight" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                        {user?.name || 'Loading...'}
                      </p>
                      <p className="text-xs text-[#BCBABA] leading-tight" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                        {user?.role || 'User'}
                      </p>
                    </div>

                    {/* Profile Image or Initials */}
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt="Profile"
                        className="w-8 h-8 lg:w-10 lg:h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm">
                        {user?.initials || user?.name?.substring(0, 2).toUpperCase() || 'U'}
                      </div>
                    )}

                    <img src="/images/blue-arrow-down.svg" alt="" className="w-3 h-3" />
                  </div>

                  {/* User Menu Dropdown */}
                  {showUserMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowUserMenu(false)}
                      />
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 z-20">
                        <div className="p-2">
                          <button
                            onClick={() => {
                              setShowUserMenu(false);
                              navigate('/profile');
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-[#0A0B77] hover:bg-gray-50 rounded-lg transition-colors"
                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                          >
                            Profile Settings
                          </button>
                          {/* <button
                            onClick={() => {
                              setShowUserMenu(false);
                              navigate('/settings');
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-[#0A0B77] hover:bg-gray-50 rounded-lg transition-colors"
                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                          >
                            Account Settings
                          </button> */}
                          <div className="border-t border-gray-200 my-2"></div>
                          <button
                            onClick={handleLogout}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                          >
                            Logout
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Navigation */}
                <div className="hidden lg:block bg-white border-b border-gray-200 overflow-visible">
          <div className="px-6 lg:px-8">
            <div className="flex items-center justify-between h-14 overflow-visible">
              {/* Left Navigation Items */}
              <div className="flex items-center gap-6 lg:gap-8 overflow-visible">
                <button
                  onClick={() => navigate('/dashboard')}
                  className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/dashboard') ? 'border-b-2 border-[#40407B]' : ''}`}
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/dashboard') ? '600' : '500' }}
                >
                  <img src="/images/dashboard.svg" alt="" className="w-4 h-4" />
                  Dashboard
                </button>
                <button
                  onClick={() => navigate('/issues')}
                  className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/issues') ? 'border-b-2 border-[#40407B]' : ''}`}
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/issues') ? '600' : '500' }}
                >
                  <img src="/images/Issues.svg" alt="" className="w-4 h-4" />
                  Issues
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/portfolio')}
                  className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/portfolio') ? 'border-b-2 border-[#40407B]' : ''}`}
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/portfolio') ? '600' : '500' }}
                >
                  <img src="/images/Portfolio.svg" alt="" className="w-4 h-4" />
                  Portfolio
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/reports')}
                  className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/reports') ? 'border-b-2 border-[#40407B]' : ''}`}
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/reports') ? '600' : '500' }}
                >
                  <img src="/images/Reports.svg" alt="" className="w-4 h-4" />
                  Reports
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/integrations')}
                  className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/integrations') ? 'border-b-2 border-[#40407B]' : ''}`}
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/integrations') ? '600' : '500' }}
                >
                  <img src="/images/integration.svg" alt="" className="w-4 h-4" />
                  Integrations
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/compliance')}
                  className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/compliance') ? 'border-b-2 border-[#40407B]' : ''}`}
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/compliance') ? '600' : '500' }}
                >
                  <img src="/images/compliance.svg" alt="" className="w-4 h-4" />
                  Compliance
                </button>
                <button
                  onClick={() => navigate('/alerts')}
                  className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/alerts') ? 'border-b-2 border-[#40407B]' : ''}`}
                  style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/alerts') ? '600' : '500' }}
                >
                  <img src="/images/alerts.svg" alt="" className="w-4 h-4" />
                  Alerts
                </button>
                 <div
                  className="relative h-14 flex items-center"
                  onMouseEnter={() => setShowModulesDropdown(true)}
                  onMouseLeave={() => setShowModulesDropdown(false)}
                >
                  <button
                    className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-colors ${isActive('/brand-protection') ? 'border-b-2 border-[#40407B]' : ''}`}
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: isActive('/brand-protection') ? '600' : '500' }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                    Modules
                    <ChevronDown className="w-4 h-4" />
                  </button>

                  {showModulesDropdown && (
                    <div className="absolute top-full left-0 w-52 bg-white rounded-xl shadow-lg border border-gray-200 z-50 py-1">
                      <button
                        onClick={() => { navigate('/brand-protection'); setShowModulesDropdown(false); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#40407B] hover:bg-[#F5F8FF] transition-colors"
                        style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                      >
                        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        Brand Protection
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Sidebar Menu */}
        {mobileMenuOpen && (
          <>
            {/* Overlay */}
            <div
              className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            ></div>

            {/* Sidebar */}
            <div className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 lg:hidden overflow-y-auto">
              <div className="p-6">
                {/* Close Button */}
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <svg className="w-6 h-6 text-[#0A0B77]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>

                {/* Profile Section */}
                <div className="flex items-center gap-3 mb-6 pt-8">
                  {userProfile?.avatar ? (
                    <img
                      src={userProfile.avatar}
                      alt="Profile"
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-semibold">
                      {userProfile?.initials || 'U'}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#0A0B77]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                      {userProfile?.name || 'User'}
                    </p>
                    <p className="text-xs text-[#BCBABA]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                      {userProfile?.role || 'User'}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3 mb-6">
                  <button
                    onClick={() => {
                      navigate('/add-company');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full bg-[#10B981] hover:bg-[#059669] text-white px-6 py-3 rounded-full font-medium text-sm transition-colors flex items-center justify-center gap-2"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    Add New
                  </button>

                  <button className="w-full border-2 border-primary text-primary px-6 py-3 rounded-full font-medium text-sm hover:bg-primary hover:text-white transition-colors flex items-center justify-center gap-2" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                    My Company
                    <img src="/images/blue-arrow-down.svg" alt="" className="w-3 h-3" />
                  </button>
                </div>

                {/* Navigation Links */}
                <nav className="space-y-1">
                  <button
                    onClick={() => {
                      navigate('/dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm ${isActive('/dashboard') ? 'text-[#0A0B77] bg-[#F5F8FF]' : 'text-[#BCBABA] hover:bg-gray-50'
                      }`}
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <img src="/images/dashboard.svg" alt="" className="w-5 h-5" />
                    Dashboard
                  </button>
                  <button
                    onClick={() => {
                      navigate('/issues');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[#BCBABA] hover:bg-gray-50 rounded-lg font-medium text-sm"                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <img src="/images/issues.svg" alt="" className="w-5 h-5" />
                    Issues
                  </button>
                  <button
                    onClick={() => {
                      navigate('/portfolio');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[#BCBABA] hover:bg-gray-50 rounded-lg font-medium text-sm"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <img src="/images/Portfolio.svg" alt="" className="w-5 h-5" />
                    Portfolio
                  </button>
                  <button
                    onClick={() => {
                      navigate('/reports');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[#BCBABA] hover:bg-gray-50 rounded-lg font-medium text-sm"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <img src="/images/Reports.svg" alt="" className="w-5 h-5" />
                    Reports
                  </button>
                  <button
                    onClick={() => {
                      navigate('/integrations');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[#BCBABA] hover:bg-gray-50 rounded-lg font-medium text-sm"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <img src="/images/integration.svg" alt="" className="w-5 h-5" />
                    Integrations
                  </button>
                  <button
                    onClick={() => {
                      navigate('/compliance');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[#BCBABA] hover:bg-gray-50 rounded-lg font-medium text-sm"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <img src="/images/compliance.svg" alt="" className="w-5 h-5" />
                    Compliance
                  </button>
                  <button
                    onClick={() => {
                      navigate('/alerts');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[#BCBABA] hover:bg-gray-50 rounded-lg font-medium text-sm"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <img src="/images/alerts.svg" alt="" className="w-5 h-5" />
                    Alerts
                  </button>
                    {/* Modules - Mobile */}
                  <div>
                    <button
                      onClick={() => setMobileModulesOpen(!mobileModulesOpen)}
                      className="w-full flex items-center justify-between px-4 py-3 text-[#BCBABA] hover:bg-gray-50 rounded-lg font-medium text-sm"
                      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                    >
                      <div className="flex items-center gap-3">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                        </svg>
                        Modules
                      </div>
                      <ChevronDown className={`w-4 h-4 transition-transform ${mobileModulesOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {mobileModulesOpen && (
                      <div className="ml-4 mt-1 space-y-1">
                        <button
                          onClick={() => { navigate('/brand-protection'); setMobileMenuOpen(false); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-[#40407B] hover:bg-[#F5F8FF] rounded-lg text-sm"
                          style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                        >
                          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                          </svg>
                          Brand Protection
                        </button>
                      </div>
                    )}
                  </div>
                </nav>

                {/* Logout Button */}
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg font-medium text-sm"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </>

      {/* Main Content */}
      {/* <div className="main-content" style={{ background: 'linear-gradient(180deg, #E8E7FF 0%, #F5F8FF 50%, #FFFFFF 100%)' }}> */}
      <div className="main-content">
        {children}
      </div>
    </div>
  );
}

export default Layout;

