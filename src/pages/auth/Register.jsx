import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { register } from '../../features/authSlice';
import AuthContent from '../../components/auth/AuthContent';

function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { error, loading } = useSelector((state) => state.auth);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    const res = await dispatch(register(new FormData(e.currentTarget)));
    if (register.fulfilled.match(res)) {
      navigate('/login');
    }
  };

  return (
    <AuthContent title="Create Account" description="Sign up to get started with GuardianGaze">
      <form onSubmit={handleRegister}>

        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-medium mb-2">Full Name</label>
          <input
            name="name"
            type="text"
            placeholder="Your full name"
            className='w-full max-w-[390px] mx-auto block h-10 px-4 rounded-lg focus:outline-none focus:ring-2 text-sm border border-gray-300 focus:ring-primary'
          />
        </div>

        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-medium mb-2">Email</label>
          <input
            name="email"
            type="email"
            placeholder="yourname@company.com"
            className='w-full max-w-[390px] mx-auto block h-10 px-4 rounded-lg focus:outline-none focus:ring-2 text-sm border border-gray-300 focus:ring-primary'
          />
        </div>

        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-medium mb-2">Password</label>
          <div className="relative w-full max-w-[390px] mx-auto">
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a password"
              className='w-full h-10 px-4 pr-12 rounded-lg focus:outline-none focus:ring-2 text-sm border border-gray-300 focus:ring-primary'
            />
            <button
              type="button"
              onClick={() => setShowPassword(p => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-gray-700 text-sm font-medium mb-2">Confirm Password</label>
          <div className="relative w-full max-w-[390px] mx-auto">
            <input
              name="password_confirmation"
              type={showConfirm ? 'text' : 'password'}
              placeholder="Confirm your password"
              className='w-full h-10 px-4 pr-12 rounded-lg focus:outline-none focus:ring-2 text-sm border border-gray-300 focus:ring-primary'
            />
            <button
              type="button"
              onClick={() => setShowConfirm(p => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="w-full max-w-[390px] mx-auto block h-12 text-white rounded-lg font-medium hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-[#40407B]"
          disabled={loading}
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline font-medium">
            Sign in
          </Link>
        </p>

      </form>
    </AuthContent>
  );
}

export default Register;
