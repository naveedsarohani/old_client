import axios from 'axios';
import { getStorageItem } from '../utils/storage'

// Vite wala tarika
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://20.102.97.203:8000/api';
const MOCK_MODE = import.meta.env.VITE_MOCK_MODE === 'true';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    // Add CSRF token from cookie
    let csrfToken = getCookie('csrfToken');
    if (csrfToken) {
      csrfToken = csrfToken.replace(/^"|"$/g, '');
      config.headers['X-CSRF-Token'] = csrfToken;
    }

    const token = getStorageItem('access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    console.error('❌ API Error:', {
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data
    });

    // if (error.response?.status === 401 && !originalRequest._retry) {

    //   // Don't redirect if we're already on login or 2FA page
    //   if (window.location.pathname === '/login' || window.location.pathname === '/2fa') {
    //     return Promise.reject(error);
    //   }

    //   originalRequest._retry = true;

    //   console.log('🔄 Got 401, attempting token refresh...');

    //   try {
    //     // Try to refresh token
    //     const refreshResponse = await api.post('/refresh');

    //     console.log('✅ Token refreshed successfully');

    //     // Retry the original request
    //     return api(originalRequest);
    //   } catch (refreshError) {
    //     console.error('❌ Token refresh failed, logging out');

    //     // Clear everything and redirect to login
    //     localStorage.removeItem('user');
    //     localStorage.removeItem('access_token');
    //     localStorage.removeItem('refresh_token');
    //     window.location.href = '/login';

    //     return Promise.reject(refreshError);
    //   }
    // }

    return Promise.reject(error);
  }
);

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
}

const mockDelay = () => new Promise(resolve => setTimeout(resolve, 500));

export const authAPI = {
  // ... keep all your existing authAPI methods exactly as they are
  login: async (credentials) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Login successful',
          data: {
            user: { id: '1', email: credentials.email, name: 'Test User', role: 'user' }
          }
        }
      };
    }
    return api.post('/login', credentials);
  },

  verifyOTP: async (email, otp) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'OTP verified',
          data: { user: { id: '1', name: 'Test User', email: email } }
        }
      };
    }
    return api.post('/verify-otp', { email: email, otp: otp });
  },

  resendOTP: async (email) => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true, message: 'OTP sent' } };
    }
    return api.post('/resend-otp', { email: email });
  },

  refreshToken: async () => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true } };
    }
    return api.post('/refresh');
  },

  forgotPassword: async (email) => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true, message: 'Reset email sent' } };
    }
    return api.post('/forgot-password', { email });
  },

  resetPassword: async (token, newPassword) => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true, message: 'Password reset successful' } };
    }
    return api.post('/reset-password', {
      token,
      new_password: newPassword
    });
  }
};

export const organizationAPI = {
  create: async (orgData) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Organization created successfully',
          data: {
            id: 'org-' + Date.now(),
            name: orgData.name,
            website: orgData.website || orgData.domain,
            domain: orgData.domain || orgData.website,
            industry: orgData.industry,
            size: orgData.size,
            status: 'active',
            grade: 'C',
            rating: 0,
            complianceRating: 0,
            numberOfAccounts: 0,
            securityScore: 0,
            lastScan: null,
            createdAt: new Date().toISOString()
          }
        }
      };
    }
    return api.post('/company', {
      name: orgData.name,
      domain: orgData.website || orgData.domain,
      industry: orgData.industry,
      tags: orgData.tags || orgData.size
    });
  },

  list: async (filters = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          pagination: { total: 2, pages: 1, page: 1, limit: 10 },
          count: 2,
          data: [
            {
              id: '1',
              name: 'Microsoft',
              website: 'microsoft.com',
              domain: 'microsoft.com',
              industry: 'Technology',
              size: '500+',
              grade: 'B',
              rating: 3.8,
              complianceRating: 75,
              securityScore: 75,
              status: 'active',
              numberOfAccounts: 150,
              lastScan: new Date().toISOString()
            },
            {
              id: '2',
              name: 'Amazon',
              website: 'amazon.com',
              domain: 'amazon.com',
              industry: 'E-commerce',
              size: '500+',
              grade: 'A',
              rating: 4.2,
              complianceRating: 88,
              securityScore: 88,
              status: 'active',
              numberOfAccounts: 250,
              lastScan: new Date().toISOString()
            }
          ]
        }
      };
    }
    return api.get('/companies', { params: filters });
  },

  get: async (orgId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            id: orgId,
            name: 'Microsoft',
            website: 'microsoft.com',
            domain: 'microsoft.com',
            industry: 'Technology',
            size: '500+',
            description: 'Leading technology company',
            location: 'Redmond, Washington',
            grade: 'B',
            rating: 3.8,
            complianceRating: 75,
            status: 'active',
            securityScore: 75,
            numberOfAccounts: 150,
            lastScan: null,
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
          }
        }
      };
    }
    return api.get(`/company/${orgId}`);
  },

  update: async (orgId, updates) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Organization updated successfully',
          data: { id: orgId, ...updates }
        }
      };
    }
    return api.put(`/company/${orgId}`, updates);
  },

  delete: async (orgId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Organization deleted successfully'
        }
      };
    }
    return api.delete(`/company/${orgId}`);
  },

  getOverview: async (orgId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            id: orgId,
            name: 'Microsoft',
            industry: 'Technology',
            grade: 'B',
            rating: 3.8,
            complianceRating: 75,
            securityScore: 75,
            lastUpdated: new Date().toISOString()
          }
        }
      };
    }
    return api.get(`/company/${orgId}/overview`);
  },

  getAlerts: async (orgId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            total: 45,
            bySeverity: {
              Critical: 5,
              High: 12,
              Medium: 18,
              Low: 8,
              Info: 2
            },
            byStatus: {
              open: 30,
              in_progress: 10,
              resolved: 5
            }
          }
        }
      };
    }
    return api.get(`/company/${orgId}/alerts`);
  },

  getAlertsTrend: async (orgId, days = 30) => {
    if (MOCK_MODE) {
      await mockDelay();
      const trends = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        trends.push({
          date: date.toISOString().split('T')[0],
          open: Math.floor(Math.random() * 10),
          resolved: Math.floor(Math.random() * 5)
        });
      }
      return {
        data: {
          success: true,
          data: trends
        }
      };
    }
    return api.get(`/company/${orgId}/alerts/trend`, { params: { days } });
  },

  search: async (query) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          count: 1,
          data: [
            {
              id: '1',
              name: 'Microsoft',
              industry: 'Technology',
              grade: 'B',
              rating: 3.8
            }
          ]
        }
      };
    }
    return api.get('/companies/search', { params: { query } });
  },

  filter: async (filters) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          pagination: { total: 1, pages: 1, page: 1, limit: 10 },
          count: 1,
          data: []
        }
      };
    }
    return api.get('/companies/filter', { params: filters });
  },

  updateStatus: async (orgId, status) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: { id: orgId, status }
        }
      };
    }
    return api.put(`/company/${orgId}/status`, { status });
  },

  getColumns: async () => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: [
            { id: 'name', label: 'Name', required: true },
            { id: 'industry', label: 'Industry', required: true },
            { id: 'grade', label: 'Grade', required: false },
            { id: 'rating', label: 'Rating', required: false }
          ]
        }
      };
    }
    return api.get('/companies/columns');
  }
};

export const companyAPI = organizationAPI;

export const scanAPI = {
  startPortScan: async (target, company_id = null) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Comprehensive security scan started',
          data: {
            task_id: 'scan-' + Date.now(),
            status: 'PENDING',
            progress: 0
          }
        }
      };
    }
    return api.post('/port-scan', { company_id: company_id || '', target });
  },

  startSSHScan: async (target, ports = [22]) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'SSH scan started',
          data: {
            vulnerabilities: [
              { id: '20022', name: 'SSH Server CBC Mode Ciphers Enabled', data: 'aes128-cbc, aes192-cbc' },
              { id: '20025', name: 'SSH Weak MAC Algorithms Enabled', data: 'hmac-md5, hmac-sha1-96' }
            ]
          }
        }
      };
    }
    return api.post('/scans/ssh', { target, ports });
  },

  startSubdomainScan: async (domain, company_id = null) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Subdomain scan started',
          data: []
        }
      };
    }
    return api.post('/security/subdomain-scan', { company_id: company_id || '', domain });
  },

  startSMTPScan: async (target) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'SMTP scan started',
          data: {
            vulnerabilities: []
          }
        }
      };
    }
    return api.post('/scans/smtp', { target });
  },

  startSNMPScan: async (target) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'SNMP scan started',
          data: {
            vulnerabilities: []
          }
        }
      };
    }
    return api.post('/scans/snmp', { target });
  },

  startContentDiscovery: async (company_id = null) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Content discovery scan started',
          data: {
            endpoints: []
          }
        }
      };
    }
    return api.post('/security/content-discovery', { company_id: company_id || '' });
  },

  startActivityDiscovery: async (target) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Activity discovery scan started',
          data: {
            totalPaths: 0,
            totalCss: 0,
            totalJs: 0
          }
        }
      };
    }
    return api.post('/scans/activity-discovery', { target });
  },

  startMySQLScan: async (target) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'MySQL scan started',
          data: {
            vulnerabilities: []
          }
        }
      };
    }
    return api.post('/scans/mysql', { target });
  },

  startSSLScan: async (target, company_id = null) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'SSL scan started',
          data: {
            sslVersion: 'TLSv1.2',
            ciphers: ['AES256-GCM-SHA384'],
            vulnerabilities: []
          }
        }
      };
    }
    return api.post('/security/ssl-scan', { company_id: company_id || '', target });
  },

  startTechDiscovery: async (targets) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Technology discovery started',
          data: targets.map(target => ({
            target,
            technologies: [
              { name: 'Nginx', version: '1.21.0', category: 'Web Server' },
              { name: 'WordPress', version: '6.0', category: 'CMS' }
            ]
          }))
        }
      };
    }
    return api.post('/scans/technology-discovery', { targets });
  },

  checkSecurityHeaders: async (target, company_id = null) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Security headers check completed',
          data: {
            missing: ['X-Frame-Options', 'Content-Security-Policy'],
            present: ['X-Content-Type-Options']
          }
        }
      };
    }
    return api.post('/security/security-headers', { company_id: company_id || '', target });
  },

  scanExposedSecrets: async (urls, company_id = null) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Exposed secrets scan completed',
          data: urls.map(url => ({
            url,
            secrets: []
          }))
        }
      };
    }
    return api.post('/security/exposed-secrets', { company_id: company_id || '', urls });
  },

  startCVEDetection: async (services, company_id = null) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'CVE detection started',
          data: []
        }
      };
    }
    return api.post('/cve-detection', { company_id: company_id || '', services });
  },

  startCompleteScan: async (company_id) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Complete scan started',
          data: {
            task_id: 'scan-' + Date.now(),
            status: 'PENDING',
            progress: 0
          }
        }
      };
    }
    return api.post('/complete-scan', { company_id: company_id || '' });
  },

  getStatus: async (scanId) => {
    if (MOCK_MODE) {
      await mockDelay();
      const progress = Math.min(Math.floor(Math.random() * 100) + 20, 100);
      const messages = [
        'Initializing scan...',
        'Discovering subdomains...',
        'Scanning ports...',
        'Running vulnerability checks...',
        'Analyzing SSL/TLS configurations...',
        'Checking security headers...',
        'Scanning for exposed secrets...',
        'Generating report...',
        'Finalizing results...'
      ];
      const messageIndex = Math.floor(progress / 12);

      return {
        data: {
          success: true,
          data: {
            task_id: scanId,
            progress: progress,
            status: progress >= 100 ? 'completed' : 'running',
            message: progress >= 100 ? 'Scan completed successfully' : messages[messageIndex]
          }
        }
      };
    }
    return api.get(`/scans/status/${scanId}`);
  },

  getResults: async (scanId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            scanId: scanId,
            completedAt: new Date().toISOString(),
            portScan: {
              openPorts: [80, 443, 22],
              closedPorts: [],
              filteredPorts: []
            },
            subdomains: [
            ],
            vulnerabilities: {
              critical: 2,
              high: 5,
              medium: 8,
              low: 12,
              info: 15
            },
            sslScan: {
              version: 'TLSv1.2',
              ciphers: ['AES256-GCM-SHA384'],
              vulnerabilities: []
            },
            securityHeaders: {
              missing: ['X-Frame-Options', 'Content-Security-Policy'],
              present: ['X-Content-Type-Options', 'Strict-Transport-Security']
            },
            technologies: [
              { name: 'Nginx', version: '1.21.0', category: 'Web Server' },
              { name: 'PHP', version: '8.0', category: 'Programming Language' }
            ]
          }
        }
      };
    }
    return api.get(`/scans/results/${scanId}`);
  },

  list: async (organizationId, filters = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          count: 1,
          data: [
            {
              id: 'scan-1',
              name: 'Security Assessment',
              organizationId: organizationId,
              type: 'comprehensive',
              status: 'completed',
              progress: 100,
              createdAt: new Date().toISOString(),
              completedAt: new Date().toISOString()
            }
          ]
        }
      };
    }
    return api.get('/scans', { params: { organizationId, ...filters } });
  },

  get: async (scanId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            id: scanId,
            name: 'Security Assessment',
            type: 'comprehensive',
            status: 'completed',
            progress: 100,
            createdAt: new Date().toISOString(),
            completedAt: new Date().toISOString()
          }
        }
      };
    }
    return api.get(`/scans/${scanId}`);
  }
};

export const userAPI = {
  getProfile: async () => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            id: '1',
            email: 'user@example.com',
            name: 'Test User',
            role: 'user',
            organizationId: null,
            status: 'active',
            createdAt: new Date().toISOString(),
            initials: 'TU',
            avatar: null
          }
        }
      };
    }
    return api.get('/user');
  },

  updateProfile: async (updates) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Profile updated successfully',
          data: updates
        }
      };
    }
    return api.patch('/user', updates);
  },

  getNotifications: async (unreadOnly = false) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            notifications: [
              {
                id: '1',
                type: 'security',
                title: 'Critical vulnerability detected',
                message: 'A critical vulnerability was found in your system',
                timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
                read: false,
                severity: 'critical',
                icon: 'alert-circle'
              }
            ],
            unreadCount: 1,
            total: 1
          }
        }
      };
    }
    return api.get('/users/me/notifications', { params: { unreadOnly } });
  },

  markNotificationRead: async (notificationId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true } };
    }
    return api.patch(`/users/me/notifications/${notificationId}/read`);
  },

  markAllNotificationsRead: async () => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true } };
    }
    return api.patch('/users/me/notifications/read-all');
  },

  changePassword: async (passwordData) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Password changed successfully'
        }
      };
    }
    return api.post('/users/me/change-password', passwordData);
  },

  list: async (filters = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          count: 1,
          data: [
            {
              id: '1',
              email: 'user@example.com',
              name: 'Test User',
              role: 'user',
              status: 'active'
            }
          ]
        }
      };
    }
    return api.get('/users', { params: filters });
  },

  get: async (userId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            id: userId,
            email: 'user@example.com',
            name: 'Test User',
            role: 'user',
            status: 'active'
          }
        }
      };
    }
    return api.get(`/users/${userId}`);
  },

  update: async (userId, updates) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'User updated successfully',
          data: { id: userId, ...updates }
        }
      };
    }
    return api.patch(`/users/${userId}`, updates);
  },

  delete: async (userId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'User deleted successfully'
        }
      };
    }
    return api.delete(`/users/${userId}`);
  }
};

export const notificationAPI = {
  list: async (unreadOnly = false) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: [
            {
              id: '1',
              title: 'New vulnerability detected',
              message: 'Critical vulnerability found in SSL configuration',
              type: 'alert',
              read: false,
              createdAt: new Date().toISOString()
            }
          ]
        }
      };
    }
    return api.get('/users/me/notifications', { params: { unreadOnly } });
  },

  markAsRead: async (notificationId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true } };
    }
    return api.patch(`/users/me/notifications/${notificationId}/read`);
  },

  markAllAsRead: async () => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true } };
    }
    return api.post('/users/me/notifications/mark-all-read');
  },

  delete: async (notificationId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return { data: { success: true } };
    }
    return api.delete(`/users/me/notifications/${notificationId}`);
  }
};

export const alertAPI = {
  list: async (companyId, params = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          pagination: { total: 2, pages: 1, page: 1, limit: 10 },
          count: 2,
          data: [
            {
              id: '1',
              title: 'Outdated SSL/TLS Configuration',
              description: 'Server supports outdated TLS versions',
              severity: 'High',
              status: 'open',
              type: 'vulnerability',
              createdAt: new Date().toISOString()
            },
            {
              id: '2',
              title: 'Missing Security Headers',
              description: 'X-Frame-Options header not set',
              severity: 'Medium',
              status: 'open',
              type: 'misconfig',
              createdAt: new Date().toISOString()
            }
          ]
        }
      };
    }
    return api.get(`/companies/${companyId}/alerts?${new URLSearchParams(params)}`);
  },

  get: async (alertId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            id: alertId,
            title: 'Outdated SSL/TLS Configuration',
            description: 'Server supports outdated TLS versions',
            severity: 'High',
            status: 'open',
            type: 'vulnerability',
            createdAt: new Date().toISOString()
          }
        }
      };
    }
    return api.get(`/alerts/${alertId}`);
  },

updateStatus: async (alertId, status, reason = '', note = '') => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: { id: alertId, status }
        }
      };
    }
    return api.post(`/alerts/${alertId}/transition`, { to_status: status, reason, note });
  },

  resolve: async (alertId, resolution = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Alert resolved successfully'
        }
      };
    }
    return api.post(`/alerts/${alertId}/transition`, {
      to_status: 'resolved',
      reason: resolution.reason || 'Resolved via dashboard interface',
      note: resolution.comment || ''
    });
  },

  dismiss: async (alertId, reason) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Alert dismissed successfully'
        }
      };
    }
    return api.post(`/alerts/${alertId}/transition`, {
      to_status: 'dismissed',
      reason: reason || 'Dismissed via dashboard interface'
    });
  }
};

export const issueAPI = {
  list: async (company_id, filters = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: []
        }
      };
    }
    return api.get('/issues', { params: { company_id, ...filters } });
  },

  get: async (issueId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {}
        }
      };
    }
    return api.get(`/issue/${issueId}`);
  },

  updateStatus: async (issueId, status, reason) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: { id: issueId, status }
        }
      };
    }
    return api.put(`/issue/${issueId}/status`, { status, reason });
  },

  getBySeverity: async (company_id, severity) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: []
        }
      };
    }
    return api.get('/issues/by-severity', { params: { company_id, severity } });
  },

  getByType: async (company_id, type) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: []
        }
      };
    }
    return api.get('/issues/by-type', { params: { company_id, type } });
  }
};

export const assetAPI = {
  list: async (filters = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          count: 2,
          data: [
            {
              id: '1',
              type: 'domain',
              domain: '',
              valueTier: 'High',
              status: 'active',
              discoveredAt: new Date().toISOString()
            },
            {
              id: '2',
              type: 'ip',
              ip: '192.0.2.1',
              valueTier: 'Medium',
              status: 'active',
              discoveredAt: new Date().toISOString()
            }
          ]
        }
      };
    }
    return api.get('/assets', { params: filters });
  },

  get: async (assetId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            id: assetId,
            type: 'domain',
            domain: '',
            valueTier: 'High',
            status: 'active',
            discoveredAt: new Date().toISOString()
          }
        }
      };
    }
    return api.get(`/assets/${assetId}`);
  },

  update: async (assetId, updates) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: { id: assetId, ...updates }
        }
      };
    }
    return api.patch(`/assets/${assetId}`, updates);
  }
};

export const integrationAPI = {
  getStatus: async () => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            aws: { connected: false },
            azure: { connected: false },
            gcp: { connected: false },
            jira: { connected: false },
            slack: { connected: false }
          }
        }
      };
    }
    return api.get('/integrations/status');
  },

  getMarketplace: async () => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: [
            {
              id: 'aws',
              name: 'AWS',
              description: 'Amazon Web Services integration',
              category: 'cloud',
              available: true
            },
            {
              id: 'azure',
              name: 'Azure',
              description: 'Microsoft Azure integration',
              category: 'cloud',
              available: true
            }
          ]
        }
      };
    }
    return api.get('/integrations/marketplace');
  },

  connectCloud: async (provider, credentials) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: `${provider} connected successfully`
        }
      };
    }
    return api.post(`/integrations/cloud/${provider}/connect`, credentials);
  },

  disconnectCloud: async (provider) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: `${provider} disconnected successfully`
        }
      };
    }
    return api.post(`/integrations/cloud/${provider}/disconnect`);
  }
};

export const portfolioAPI = {
  getSummary: async (organizationId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            totalAssets: 150,
            lowRisk: 18,
            criticalRisk: 29,
            moderateRisk: 28,
            severeRisk: 28
          }
        }
      };
    }

    return api.get(`/portfolio/company/${organizationId}/score`);
  },

  list: async (filters = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: []
        }
      };
    }
    return api.get(`/portfolio/company/${filters.company_id}/domains`);
  },

  processDomain: async (payload = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Portfolio domain analysis completed',
          data: {
            scan_id: 'prt_mock_scan_id',
            domain_id: payload.domain_id || null,
            status: 'completed',
            risk_score: 0,
            tier: 'HEALTHY'
          }
        }
      };
    }
    return api.post('/portfolio/domain/process', payload);
  },

  getScanStatus: async (scanId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Portfolio scan status retrieved',
          data: {
            scan_id: scanId,
            status: 'completed'
          }
        }
      };
    }
    return api.get(`/portfolio/scan/${scanId}/status`);
  }
};

export const scoringAPI = {
  generate: async (payload = {}) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Scoring completed successfully',
          data: {
            domain_id: payload.domain_id,
            company_id: payload.company_id,
            risk_score: 75,
            tier: 'MODERATE',
            module_scores: {
              brand_protection: 80,
              domain_security: 70,
              network_security: 85,
              application_security: 65,
              compliance: 90
            },
            findings: {
              critical: 5,
              high: 12,
              medium: 23,
              low: 8,
              info: 15
            },
            generated_at: new Date().toISOString()
          }
        }
      };
    }
    return api.post('/scoring/generate', payload);
  }
};

export const complianceAPI = {
  // Pulls the framework catalog (versions, control counts)
  getFrameworks: async () => {
    return api.get('/frameworks');
  },
  // Maps current findings to violated controls
  mapCompliance: async (payload) => {
    return api.post('/compliance/map', { data: payload });
  }
};

export const darkWebAPI = {
  getBreaches: async (organizationId) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          data: {
            breaches: [
              {
                identifier: 'admin@example.com',
                type: 'Email',
                source: 'Dark Web Forum',
                lastSeen: '2025-01-15',
                risk: 'High'
              },
              {
                identifier: '192.168.1.1',
                type: 'IP Address',
                source: 'Breach Database',
                lastSeen: '2025-01-10',
                risk: 'Medium'
              }
            ],
            summary: {
              domains: 32,
              ips: 91,
              cloudAccounts: 3
            }
          }
        }
      };
    }
    return api.get(`/darkweb/${organizationId}/breaches`);
  },

  monitor: async (organizationId, targets) => {
    if (MOCK_MODE) {
      await mockDelay();
      return {
        data: {
          success: true,
          message: 'Dark web monitoring started'
        }
      };
    }
    return api.post(`/darkweb/${organizationId}/monitor`, { targets });
  }
};

export const brandProtectionAPI = {
  getDomainDetails: async (companyId) => {
    return api.post('/brand-protection/domain-details', { company_id: companyId });
  },

  getDomainTypo: async (companyId) => {
    return api.post('/brand-protection/domain-typo', { company_id: companyId });
  },

  getDomainWhoisLookup: async (companyId) => {
    return api.post('/brand-protection/domain-whois-lookup', { company_id: companyId });
  },

  getDomainGeneration: async (companyId) => {
    return api.post('/brand-protection/domain-generation', { company_id: companyId });
  },
};

export const mitreAPI = {
  getDomainMitre: async (domainId) => {
    return api.get(`/domains/${domainId}/mitre`);
  },
  getCompanyMitre: async (companyId) => {
    return api.get(`/companies/${companyId}/mitre`);
  },
  exportNavigatorLayer: async (companyId) => {
    return api.get(`/companies/${companyId}/mitre/layer.json`, { responseType: 'blob' });
  },
};

export const alertsAPI = {
  list:             (companyId, params = {}) => api.get(`/companies/${companyId}/alerts?${new URLSearchParams(params)}`),
  stats:            (companyId)              => api.get(`/companies/${companyId}/alerts/stats`),
  show:             (alertId)                => api.get(`/alerts/${alertId}`),
  transition:       (alertId, payload)       => api.post(`/alerts/${alertId}/transition`, payload),
  assign:           (alertId, payload)       => api.post(`/alerts/${alertId}/assign`, payload),
  addNote:          (alertId, payload)       => api.post(`/alerts/${alertId}/notes`, payload),
  listIntegrations: (alertId)                => api.get(`/alerts/${alertId}/integrations/list`),
  createTicket:     (alertId, payload)       => api.post(`/alerts/${alertId}/tickets`, payload),
  sendNotification: (alertId, payload)       => api.post(`/alerts/${alertId}/notifications`, payload),
  fanOut:           (alertId, payload)       => api.post(`/alerts/${alertId}/fanout`, payload),
};

export const integrationsAPI = {
  catalog:  ()                      => api.get('/integrations/catalog'),
  list:     (companyId)             => api.get(`/companies/${companyId}/integrations`),
  create:   (companyId, payload)    => api.post(`/companies/${companyId}/integrations`, payload),
  update:   (connectionId, payload) => api.patch(`/integrations/${connectionId}`, payload),
  test:     (connectionId)          => api.post(`/integrations/${connectionId}/test`),
  destroy:  (connectionId)          => api.delete(`/integrations/${connectionId}`),
};

export default api;