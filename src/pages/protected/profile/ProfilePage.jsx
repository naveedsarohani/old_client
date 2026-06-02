import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Mail, User, Lock, Save, Loader2, Info, Eye, EyeOff } from 'lucide-react';

import MainContent from '../../../components/app/MainContent.jsx';
import InputError from '../../../components/common/InputError.jsx';
import ToolTip from '../../../components/common/ToolTip.jsx';
import {
    updateMyProfile, changeMyPassword,
    clearProfileErrors, clearPasswordErrors,
} from '../../../features/profileSlice.js';

/**
 * /profile — customer self-service account page (Pass C / Task 7).
 *
 * Three sections:
 *   • Account details   — editable: name. Email read-only with tooltip.
 *   • Change password   — current + new + confirm. Strength meter on new.
 *   • Account info      — last_login_at + last_login_ip when present.
 *
 * Theme: only guardian-navy / primary / critical / success tokens. Reuses
 * the existing MainContent shell + InputError component so it looks like
 * every other protected page in the app.
 */

const FONT = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

const scorePassword = (pw) => {
    if (!pw) return { score: 0, label: 'Empty', tone: 'bg-gray-200' };
    let s = 0;
    if (pw.length >= 8)  s++;
    if (pw.length >= 12) s++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Excellent'];
    const tones  = ['bg-critical', 'bg-critical', 'bg-medium', 'bg-medium', 'bg-success', 'bg-success'];
    return { score: s, label: labels[s], tone: tones[s] };
};

export default function ProfilePage() {
    const dispatch = useDispatch();
    const user     = useSelector((s) => s.auth.user);
    const {
        saving, savingPassword,
        profileError, passwordError,
        profileErrors, passwordErrors,
    } = useSelector((s) => s.profile);

    const [name, setName] = useState(user?.name || '');
    const [pwd, setPwd]   = useState({ current: '', next: '', confirm: '' });
    const [show, setShow] = useState({ current: false, next: false, confirm: false });

    useEffect(() => { setName(user?.name || ''); }, [user?.name]);
    useEffect(() => () => {
        dispatch(clearProfileErrors());
        dispatch(clearPasswordErrors());
    }, [dispatch]);

    const profileDirty = useMemo(() => (user?.name || '') !== name, [user?.name, name]);
    const strength     = useMemo(() => scorePassword(pwd.next), [pwd.next]);
    const passwordsOk  = pwd.next.length >= 8
        && pwd.next === pwd.confirm
        && pwd.current.length > 0
        && pwd.current !== pwd.next;

    const saveProfile = async (e) => {
        e?.preventDefault?.();
        if (!profileDirty || saving) return;
        await dispatch(updateMyProfile({ name }));
    };

    const submitPassword = async (e) => {
        e?.preventDefault?.();
        if (!passwordsOk || savingPassword) return;
        const res = await dispatch(changeMyPassword({
            current_password:          pwd.current,
            new_password:              pwd.next,
            new_password_confirmation: pwd.confirm,
        }));
        if (changeMyPassword.fulfilled.match(res)) {
            setPwd({ current: '', next: '', confirm: '' });
        }
    };

    return (
        <MainContent title="Profile" description="Manage your account details and password.">
            <div className="w-full space-y-6">

                {/* ── Account details ─────────────────────────────────────────── */}
                <form onSubmit={saveProfile} className="bg-white rounded-2xl shadow-sm p-6 md:p-7" style={FONT}>
                    <div className="flex items-center gap-2 mb-5">
                        <User size={16} className="text-primary" />
                        <h3 className="text-base font-semibold text-guardian-navy">Account details</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1.5">Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={`w-full px-4 py-2.5 border ${profileErrors?.name ? 'border-red-500' : 'border-gray-200'} rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary`}
                            />
                            <InputError error={profileErrors?.name} />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1.5 flex items-center gap-1.5">
                                Email
                                <ToolTip content="Email changes require a separate verification flow. Contact support to update it.">
                                    <Info size={11} className="text-gray-400" />
                                </ToolTip>
                            </label>
                            <div className="relative">
                                <Mail size={14} className="absolute left-3.5 top-3 text-gray-400" />
                                <input
                                    type="email"
                                    value={user?.email || ''}
                                    readOnly
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
                                />
                            </div>
                        </div>
                    </div>

                    {profileError && !Object.keys(profileErrors || {}).length && (
                        <div className="mt-4 px-3 py-2 bg-critical/5 border border-critical/20 rounded-lg text-xs text-critical/90">
                            {profileError}
                        </div>
                    )}

                    <div className="mt-6 flex items-center gap-3">
                        <button
                            type="submit"
                            disabled={!profileDirty || saving}
                            className="inline-flex items-center gap-2 px-5 py-2 bg-primary text-white text-sm font-medium rounded-full hover:opacity-90 transition disabled:opacity-50"
                        >
                            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                            {saving ? 'Saving…' : 'Save changes'}
                        </button>
                        {!profileDirty && (
                            <span className="text-xs text-gray-400">No changes</span>
                        )}
                    </div>
                </form>

                {/* ── Change password ─────────────────────────────────────────── */}
                <form onSubmit={submitPassword} className="bg-white rounded-2xl shadow-sm p-6 md:p-7" style={FONT}>
                    <div className="flex items-center gap-2 mb-5">
                        <Lock size={16} className="text-primary" />
                        <h3 className="text-base font-semibold text-guardian-navy">Change password</h3>
                    </div>

                    <div className="space-y-4 max-w-md">
                        <PasswordField
                            label="Current password"
                            value={pwd.current}
                            onChange={(v) => setPwd((p) => ({ ...p, current: v }))}
                            show={show.current}
                            onToggle={() => setShow((s) => ({ ...s, current: !s.current }))}
                            error={passwordErrors?.current_password}
                        />
                        <div>
                            <PasswordField
                                label="New password"
                                value={pwd.next}
                                onChange={(v) => setPwd((p) => ({ ...p, next: v }))}
                                show={show.next}
                                onToggle={() => setShow((s) => ({ ...s, next: !s.next }))}
                                error={passwordErrors?.new_password}
                            />
                            {pwd.next.length > 0 && (
                                <div className="mt-2">
                                    <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                                        <div className={`h-full transition-all duration-300 ${strength.tone}`}
                                             style={{ width: `${Math.min(100, (strength.score / 5) * 100)}%` }} />
                                    </div>
                                    <div className="mt-1 text-[11px] text-gray-500">Strength: {strength.label}</div>
                                </div>
                            )}
                        </div>
                        <PasswordField
                            label="Confirm new password"
                            value={pwd.confirm}
                            onChange={(v) => setPwd((p) => ({ ...p, confirm: v }))}
                            show={show.confirm}
                            onToggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))}
                            error={
                                pwd.confirm && pwd.confirm !== pwd.next
                                    ? 'Passwords do not match.'
                                    : passwordErrors?.new_password_confirmation
                            }
                        />
                    </div>

                    {passwordError && !Object.keys(passwordErrors || {}).length && (
                        <div className="mt-4 px-3 py-2 bg-critical/5 border border-critical/20 rounded-lg text-xs text-critical/90 max-w-md">
                            {passwordError}
                        </div>
                    )}

                    <div className="mt-6 flex items-center gap-3">
                        <button
                            type="submit"
                            disabled={!passwordsOk || savingPassword}
                            className="inline-flex items-center gap-2 px-5 py-2 bg-primary text-white text-sm font-medium rounded-full hover:opacity-90 transition disabled:opacity-50"
                        >
                            {savingPassword ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                            {savingPassword ? 'Updating…' : 'Update password'}
                        </button>
                    </div>
                </form>

                {/* ── Recent activity (read-only context) ─────────────────────── */}
                {(user?.last_login_at || user?.last_login_ip) && (
                    <div className="bg-white rounded-2xl shadow-sm p-6 md:p-7" style={FONT}>
                        <h3 className="text-base font-semibold text-guardian-navy mb-4">Recent activity</h3>
                        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            {user.last_login_at && (
                                <div>
                                    <dt className="text-xs text-gray-500 mb-1">Last sign-in</dt>
                                    <dd className="text-guardian-navy font-medium">{new Date(user.last_login_at).toLocaleString()}</dd>
                                </div>
                            )}
                            {user.last_login_ip && (
                                <div>
                                    <dt className="text-xs text-gray-500 mb-1">From IP</dt>
                                    <dd className="text-guardian-navy font-medium">{user.last_login_ip}</dd>
                                </div>
                            )}
                        </dl>
                    </div>
                )}
            </div>
        </MainContent>
    );
}

function PasswordField({ label, value, onChange, show, onToggle, error }) {
    return (
        <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">{label}</label>
            <div className="relative">
                <input
                    type={show ? 'text' : 'password'}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`w-full px-4 py-2.5 pr-10 border ${error ? 'border-red-500' : 'border-gray-200'} rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary`}
                    autoComplete={label.toLowerCase().includes('current') ? 'current-password' : 'new-password'}
                />
                <button
                    type="button"
                    onClick={onToggle}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-guardian-navy"
                    aria-label={show ? 'Hide password' : 'Show password'}
                >
                    {show ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
            </div>
            <InputError error={error} />
        </div>
    );
}
