import { useNavigate } from 'react-router-dom';
import AuthContent from '../../components/auth/AuthContent';
import { useDispatch, useSelector } from 'react-redux';
import { forgotPassword } from '../../features/authSlice';
import { useState } from 'react';

function ForgotPassword() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { loading } = useSelector((state) => state.auth);
  const [successEmail, setSuccessEmail] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const res = await dispatch(forgotPassword(formData));
    if (forgotPassword.fulfilled.match(res)) {
      setSuccessEmail(formData.get('email'));
      setTimeout(() => { navigate('/login'); }, 5000);
    }
  };

  if (successEmail) return (
    <AuthContent title="Check Your Email" description={`We've sent a password reset link to ${successEmail}. Please check your inbox and follow the instructions.`}>
      <p className="text-center text-xs text-gray-500">
        Redirecting to login in 5 seconds...
      </p>
    </AuthContent>
  );

  return (
    <AuthContent title="Forgot Password" description="Enter your email to receive a password reset link">
      <form onSubmit={handleSubmit}>
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2" style={{ color: '#030440' }}>
            Email
          </label>
          <input
            name="email"
            placeholder="yourname@company.com"
            className={`w-full h-12 px-4 rounded-lg focus:outline-none focus:ring-2 text-sm border border-gray-300 focus:ring-primary`}
          />
        </div>

        <button
          type="submit"
          className="w-full h-12 text-white rounded-lg font-medium hover:opacity-90 transition-colors disabled:opacity-50"
          style={{ background: "#525283" }}
          disabled={loading}
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <div className="text-center mt-4">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-primary text-sm hover:underline"
          >
            Back to Login
          </button>
        </div>
      </form>
    </AuthContent>
  );
}

export default ForgotPassword;