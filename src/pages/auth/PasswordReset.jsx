import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

import AuthContent from '../../components/auth/AuthContent';
import { useDispatch, useSelector } from 'react-redux';
import { resetPassword, setAuthError } from '../../features/authSlice';

function PasswordReset() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const [credentials] = useState({ email: searchParams.get('email'), token: searchParams.get('token') });
  const { loading } = useSelector((state) => state.auth);

  const [showPassword, setShowPassword] = useState({ new: false, confirm: false });
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!credentials.token || !credentials.email) navigate('/login');
  }, [searchParams, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.append('email', credentials.email);
    formData.append('token', credentials.token);

    if (formData.get('password').length < 8) {
      dispatch(setAuthError('Password must be at least 8 characters'));
      return;
    }

    if (formData.get('password') !== formData.get('password_confirmation')) {
      dispatch(setAuthError('Password do not match. Please confirm your password.'));
      return;
    }

    const res = await dispatch(resetPassword(formData));
    if (resetPassword.fulfilled.match(res)) {
      setCountdown(5);
      setTimeout(() => { navigate('/login'); }, 5000);
    }
  };

  if (countdown > 0) return (
    <AuthContent title="Password Reset Successful" description="Your password has been updated successfully!">
      <p className="text-center text-xs text-gray-500">
        Redirecting automatically in {countdown} seconds...
      </p>
    </AuthContent>
  );

  return (
    <AuthContent title="Reset Password" description="Reset your account password to regain the access">
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 text-guardian-navy">New Password</label>
          <div className="relative">
            <input name="password" type={showPassword.new ? 'text' : 'password'} placeholder="Enter new password" className="w-full h-12 px-4 pr-12 rounded-lg focus:outline-none focus:ring-2 text-sm border border-gray-300 focus:ring-primary" />
            <button type="button" onClick={() => setShowPassword(pre => ({ ...pre, new: !pre.new }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700">
              {showPassword.new ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium mb-2 text-guardian-navy">Confirm Password</label>
          <div className="relative">
            <input name="password_confirmation" type={showPassword.confirm ? 'text' : 'password'} placeholder="Confirm new password" className="w-full h-12 px-4 pr-12 rounded-lg focus:outline-none focus:ring-2 text-sm border border-gray-300 focus:ring-primary" />
            <button type="button" onClick={() => setShowPassword(pre => ({ ...pre, confirm: !pre.confirm }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700">
              {showPassword.confirm ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        <button type="submit" className="w-full h-12 text-white rounded-lg font-medium hover:opacity-90 transition-colors disabled:opacity-50 bg-[#525283]" disabled={loading}>
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
    </AuthContent>
  );
}

export default PasswordReset;