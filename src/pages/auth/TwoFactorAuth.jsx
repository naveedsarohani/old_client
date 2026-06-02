import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { maskEmail } from '../../utils/helpers';
import AuthContent from '../../components/auth/AuthContent';
import { resendOTP, verifyOTP } from '../../features/authSlice';
import { fetchCompanyLicense } from '../../features/licenseSlice';
import { getStorageItem } from '../../utils/storage';

function TwoFactorAuth() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading } = useSelector((state) => state.auth);

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(60);
  const [email] = useState(() => getStorageItem('tempEmail'));
  const inputsRef = useRef([]);

  const handleVerify = async (e) => {
    e.preventDefault();

    const res = await dispatch(verifyOTP({ email, otp: code.join('') }));
    if (verifyOTP.fulfilled.match(res)) {
      // Pass D / Task 1b.3c — post-login license check. If the authenticated
      // user has a company_id, fetch its license state synchronously before
      // routing. Customers without an active license go straight to /license;
      // everyone else lands on /dashboard as before.
      const user = res.payload?.user ?? res.payload?.data?.user ?? null;
      const companyId = user?.company_id ?? null;
      if (companyId) {
        const lic = await dispatch(fetchCompanyLicense(companyId));
        if (fetchCompanyLicense.fulfilled.match(lic) && !lic.payload?.has_license) {
          navigate('/license', { replace: true });
          return;
        }
      }
      navigate('/dashboard');
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    const res = await dispatch(resendOTP({ email }));
    if (resendOTP.fulfilled.match(res)) setResendTimer(60);
  };

  useEffect(() => {
    if (inputsRef.current[0]) {
      inputsRef.current[0].focus();
    }

    if (!email) {
      navigate('/login', { replace: true });
      return;
    }

    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [navigate, email]);

  return (
    <AuthContent title="Verify Your Email" description={`Enter the verification code sent to ${email && maskEmail(email)}`}>

      <form onSubmit={handleVerify} className="w-full max-w-md mx-auto">
        <div className="flex items-center justify-center gap-3 mb-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <input
              key={i}
              ref={(el) => (inputsRef.current[i] = el)}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={code[i]}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 1);
                const newCode = [...code];
                newCode[i] = val;
                setCode(newCode);
                if (val && i < 5) inputsRef.current[i + 1]?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !code[i] && i > 0) {
                  inputsRef.current[i - 1]?.focus();
                }
              }}
              onPaste={(e) => {
                e.preventDefault();
                const paste = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6).split('');
                if (paste.length) {
                  const newCode = [...code];
                  for (let k = 0; k < 6; k++) newCode[k] = paste[k] || '';
                  setCode(newCode);
                  const nextIndex = Math.min(5, paste.length - 1);
                  inputsRef.current[nextIndex]?.focus();
                }
              }}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg border border-gray-200 text-center text-lg sm:text-xl focus:outline-none focus:ring-2 focus:ring-primary"
            />
          ))}
        </div>

        <button
          type="submit"
          className="w-full h-12 text-white rounded-lg font-medium hover:opacity-90 transition-colors mb-2 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ background: '#40407B' }}
          disabled={loading || code.join('').length !== 6}
        >
          {loading ? 'Verifying...' : 'Verify'}
        </button>

      </form>

      <p className="text-center text-sm text-gray-500 mt-2">
        Didn't receive a code? {' '}
        {resendTimer > 0 ? (
          <span className="text-gray-400">Resend in ({resendTimer}s)</span>
        ) : (
          <button
            onClick={handleResend}
            className="text-primary hover:underline font-medium"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Resend
          </button>
        )}
      </p>

    </AuthContent>
  );
}

export default TwoFactorAuth;