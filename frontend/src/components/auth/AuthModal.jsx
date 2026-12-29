import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { registerCustomer, registerVendor, requestPasswordReset, confirmPasswordReset, getActiveAgreement } from '../../services/api';
import { AgreementContent } from '../agreements/AgreementModal';
import './AuthModal.css';
import Icon from '../common/Icon';

// ── Mini components ────────────────────────────────────────
const InputField = ({
    label,
    icon,
    type = 'text',
    value,
    onChange,
    placeholder,
    required,
    autoComplete
}) => {
    const [focused, setFocused] = useState(false);
    const [showPw, setShowPw] = useState(false);
    const isPw = type === 'password';

    return (
        <div className={`am-field${focused ? ' am-field--focused' : ''}${value ? ' am-field--filled' : ''}`}>
            {icon && <span className="am-field__icon">{icon}</span>}

            <div className="am-field__wrap">
                <label className="am-field__label">{label}</label>
                <input
                    className="am-field__input"
                    type={isPw && showPw ? 'text' : type}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    required={required}
                    autoComplete={autoComplete}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                />
            </div>

            {isPw && (
                <button
                    type="button"
                    className="am-field__toggle"
                    onClick={() => setShowPw(s => !s)}
                    tabIndex={-1}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                    {showPw ? eyeOffIcon : eyeIcon}
                </button>
            )}
        </div>
    );
};

// ── Main Modal ─────────────────────────────────────────────
export default function AuthModal({ onClose, onSuccess }) {
    const { login } = useAuth();

    const [view, setView] = useState('login'); // login | customer | vendor
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loginRole, setLoginRole] = useState('');
    const [resetStep, setResetStep] = useState('request');
    // Vendor registration is two steps: details -> review & accept the Vendor Agreement.
    const [vStep, setVStep] = useState('details');          // details | agreement
    const [vAgreement, setVAgreement] = useState(null);
    const [vAccepted, setVAccepted] = useState(false);
    const [resetForm, setResetForm] = useState({ code: '', password: '', password2: '' });

    const [form, setForm] = useState({
        email: '',
        password: '',
        password2: '',
        full_name: '',
        phone: '',
        business_name: '',
        gstin: '',
    });

    const backdropRef = useRef(null);

    const s = k => e =>
        setForm(p => ({ ...p, [k]: e.target.value }));

    // Trap focus / ESC close
    useEffect(() => {
        const onKey = e => {
            if (e.key === 'Escape') onClose();
        };

        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    // Reset error and success on tab change
    useEffect(() => {
        setError('');
        setSuccess('');
        setVStep('details');
        setVAgreement(null);
        setVAccepted(false);
    }, [view]);

    const loginErrorMessage = (err) => {
        if (!err.response) return 'Cannot reach the server. Check your internet connection and try again.';
        const { status, data = {} } = err.response;
        if (data.code === 'role_required') return data.detail;             // pick Customer/Vendor/Admin below
        if (status === 401) return 'Invalid username/email or password.';
        if (status === 429) return 'Too many attempts. Please wait a minute and try again.';
        if (status === 403) return 'This account is not allowed to sign in.';
        if (status >= 500) return 'Something went wrong on our side. Please try again shortly.';
        return data.detail || data.error || 'Sign-in failed. Please try again.';
    };    

    // ── Login ──────────────────────────────────────────────
    const handleLogin = async e => {
        e.preventDefault();
        if (!form.email.trim() || !form.password) { setError('Please enter your email and password.'); return; }
        setLoading(true); setError('');
        try {
            await login(form.email.trim(), form.password, loginRole);
            setSuccess('Signed in!');
            setTimeout(() => { onSuccess?.(); onClose(); }, 500);
        } catch (err) {
            setError(loginErrorMessage(err));          // stays on the form; nothing closes
        } finally { setLoading(false); }
    };

    // ── Customer registration ──────────────────────────────
    const handleCustomer = async e => {
        e.preventDefault();

        if (form.password !== form.password2) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await registerCustomer({
                email: form.email,
                password: form.password,
                password2: form.password2,
                full_name: form.full_name,
                phone: form.phone,
            });

            await login(form.email, form.password, 'customer');

            setSuccess('Account created!');

            setTimeout(() => {
                onSuccess?.();
                onClose();
            }, 500);
        } catch (err) {
            const d = err.response?.data;

            setError(
                typeof d === 'object' && d !== null
                    ? Object.values(d).flat().join(' ')
                    : 'Registration failed.'
            );
        } finally {
            setLoading(false);
        }
    };

    // ── Vendor registration ────────────────────────────────
    // Step 1 -> 2: fetch the active Vendor Agreement. No agreement configured (404) -> register directly.
    const fetchVendorAgreement = async () => {
        try {
            const { data } = await getActiveAgreement('vendor');
            return data;
        } catch (err) {
            if (err.response?.status === 404) return null;
            throw err;
        }
    };

    const handleVendor = async e => {
        e.preventDefault();

        if (form.password !== form.password2) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            let agreement = vAgreement;
            if (vStep === 'details') {
                agreement = await fetchVendorAgreement();
                if (agreement) {
                    setVAgreement(agreement);
                    setVAccepted(false);
                    setVStep('agreement');
                    setLoading(false);
                    return;
                }
            } else if (!vAccepted) {
                setError('Please read and accept the Vendor Agreement to continue.');
                setLoading(false);
                return;
            }

            await registerVendor({
                email: form.email,
                password: form.password,
                password2: form.password2,
                full_name: form.full_name,
                phone: form.phone,
                business_name: form.business_name,
                gstin: form.gstin,
                ...(agreement ? { agreement_accepted: true, agreement_version_id: agreement.id } : {}),
            });

            await login(form.email, form.password, 'vendor');

            setSuccess('Vendor account created!');

            setTimeout(() => {
                onClose();
            }, 600);
        } catch (err) {
            const d = err.response?.data;

            setError(
                typeof d === 'object' && d !== null
                    ? Object.values(d).flat().join(' ')
                    : 'Registration failed.'
            );
            // The agreement was replaced while the vendor was reading: show the latest one.
            if (d && (d.agreement_version_id || d.agreement_accepted)) {
                try {
                    const latest = await fetchVendorAgreement();
                    if (latest) { setVAgreement(latest); setVAccepted(false); setVStep('agreement'); }
                } catch { /* keep the error shown above */ }
            }
        } finally {
            setLoading(false);
        }
    };

    const handleResetRequest = async e => {
        e.preventDefault();
        if (!form.email.trim()) { setError('Enter the email address of your account.'); return; }
        setLoading(true); setError('');
        try {
            await requestPasswordReset(form.email.trim(), loginRole);
            setResetStep('confirm');
            setSuccess('If an account exists for this email, a 6-digit code has been sent.');
        } catch (err) {
            setError(err.response?.status === 429
                ? 'Too many requests. Please wait a minute.'
                : err.response?.data?.error || 'Could not send the code. Please try again.');
        } finally { setLoading(false); }
    };

    const handleResetConfirm = async e => {
        e.preventDefault();
        if (resetForm.password !== resetForm.password2) { setError('Passwords do not match.'); return; }
        setLoading(true); setError('');
        try {
            await confirmPasswordReset({
                email: form.email.trim(), code: resetForm.code, new_password: resetForm.password,
                ...(loginRole ? { role: loginRole } : {}),
            });
            setResetForm({ code: '', password: '', password2: '' });
            setResetStep('request');
            setView('login');
            setTimeout(() => setSuccess('Password updated. Sign in with your new password.'), 50);
        } catch (err) {
            setError(err.response?.data?.error || 'Could not reset the password. Please try again.');
        } finally { setLoading(false); }
    };    

    // ── Panel copy ─────────────────────────────────────────
    const PANEL_COPY = {
        login: {
            title: 'Welcome back.',
            sub: 'Sign in to manage your bookings, loyalty points, and profile.',
            cta: 'New here? Create a free account →',
            cta_view: 'customer',
        },
        customer: {
            title: 'Join RudhiDrive.',
            sub: 'Book certified vehicles from verified vendors across Maharashtra.',
            cta: 'Already have an account? Sign in →',
            cta_view: 'login',
        },
        vendor: {
            title: 'List your fleet.',
            sub: 'Reach thousands of customers and grow your rental business.',
            cta: 'Already a vendor? Sign in →',
            cta_view: 'login',
        },
        forgot: { 
            title: 'Forgot your password?', 
            sub: 'We email you a 6-digit code so you can set a new password.', 
            cta: 'Back to sign in →', 
            cta_view: 'login' },        
    };

    const copy = PANEL_COPY[view];

    return (
        <div
            className="am-backdrop"
            ref={backdropRef}
            onMouseDown={e =>
                e.target === backdropRef.current && onClose()
            }
        >
            <div className="am-modal" role="dialog" aria-modal="true">

                {/* ── Left: Brand panel ── */}
                <div className="am-panel">
                    <div className="am-panel__bg">
                        <div className="am-panel__orb am-panel__orb--1" />
                        <div className="am-panel__orb am-panel__orb--2" />
                        <div className="am-panel__grid" />
                    </div>

                    <div className="am-panel__content">
                        <a href="/" className="am-panel__logo">
                            <span className="am-panel__logo-icon">⬡</span>
                            <span className="am-panel__logo-text">
                                RudhiDrive
                            </span>
                        </a>

                        <div className="am-panel__copy">
                            <h2 className="am-panel__title">
                                {copy.title}
                            </h2>
                            <p className="am-panel__sub">
                                {copy.sub}
                            </p>
                        </div>

                        {/* Feature pills */}
                        <div className="am-panel__pills">
                            {[
                                [<Icon name="shield-halved" />, 'Verified vendors'],
                                [<Icon name="mobile-screen" />, 'OTP sign-offs'],
                                [<Icon name="star" />, 'Loyalty rewards'],
                                [<Icon name="rotate" />, 'One-way returns'],
                            ].map(([icon, label]) => (
                                <div
                                    key={label}
                                    className="am-panel__pill"
                                >
                                    <span>{icon}</span>
                                    {label}
                                </div>
                            ))}
                        </div>

                        <button
                            className="am-panel__switch"
                            type="button"
                            onClick={() => setView(copy.cta_view)}
                        >
                            {copy.cta}
                        </button>
                    </div>
                </div>

                {/* ── Right: Form panel ── */}
                <div className="am-form-panel">
                    <button
                        className="am-close"
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            width="14"
                            height="14"
                        >
                            <path
                                d="M18 6L6 18M6 6l12 12"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                            />
                        </svg>
                    </button>

                    {/* Tab switcher */}
                    <div className="am-tabs">
                        {[
                            ['login', 'Sign In'],
                            ['customer', 'Customer'],
                            ['vendor', 'Vendor'],
                        ].map(([v, l]) => (
                            <button
                                key={v}
                                className={`am-tab${view === v ? ' am-tab--active' : ''}`}
                                onClick={() => setView(v)}
                                type="button"
                            >
                                {l}
                            </button>
                        ))}
                    </div>

                    {/* Header */}
                    <div className="am-form-header">
                        <h3 className="am-form-title">
                            {view === 'login' 
                                ? 'Sign in to continue' 
                                    : view === 'forgot' ? 'Reset your password' 
                                    : view === 'customer' 
                                        ? 'Create your account' 
                                        : 'Register as vendor'}
                        </h3>
                    </div>

                    {/* Error / success */}
                    {error && (
                        <div className="am-alert am-alert--error">
                            {errorIcon} {error}
                        </div>
                    )}

                    {success && (
                        <div className="am-alert am-alert--success">
                            {checkIcon} {success}
                        </div>
                    )}

                    {/* ── Login form ── */}
                    {view === 'login' && (
                        <form
                            onSubmit={handleLogin}
                            className="am-form"
                            autoComplete="on"
                        >
                            <InputField
                                label="Email address"
                                icon={mailIcon}
                                type="email"
                                value={form.email}
                                onChange={s('email')}
                                placeholder="you@example.com"
                                required
                                autoComplete="email"
                            />

                            <InputField
                                label="Password"
                                icon={lockIcon}
                                type="password"
                                value={form.password}
                                onChange={s('password')}
                                placeholder="••••••••"
                                required
                                autoComplete="current-password"
                            />
                            <div style={{ textAlign: 'right', marginTop: -4 }}>
                                <button type="button" className="am-link"
                                        onClick={() => { setView('forgot'); setResetStep('request'); }}>
                                    Forgot password?
                                </button>
                            </div>

                            {/* Role selector */}
                            <div
                                className="am-role-pick"
                                role="group"
                                aria-label="Sign in as"
                            >
                                {[
                                    ['customer', 'Customer'],
                                    ['vendor', 'Vendor'],
                                ].map(([v, l]) => (
                                    <button
                                        key={v}
                                        type="button"
                                        className={
                                            loginRole === v ? 'active' : ''
                                        }
                                        aria-pressed={loginRole === v}
                                        onClick={() => setLoginRole(v)}
                                    >
                                        {l}
                                    </button>
                                ))}
                            </div>

                            <button
                                type="submit"
                                className="am-submit"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="am-spinner" />
                                        {' '}Signing in…
                                    </>
                                ) : (
                                    'Sign In →'
                                )}
                            </button>

                            <p className="am-form-footer">
                                Don't have an account?{' '}
                                <button
                                    type="button"
                                    className="am-link"
                                    onClick={() => setView('customer')}
                                >
                                    Create an Account
                                </button>
                            </p>
                        </form>
                    )}

                    {/* ── Customer register ── */}
                    {view === 'customer' && (
                        <form
                            onSubmit={handleCustomer}
                            className="am-form"
                            autoComplete="on"
                        >
                            <InputField
                                label="Full Name"
                                icon={userIcon}
                                value={form.full_name}
                                onChange={s('full_name')}
                                placeholder="Arjun Mehta"
                                required
                                autoComplete="name"
                            />

                            <InputField
                                label="Email address"
                                icon={mailIcon}
                                type="email"
                                value={form.email}
                                onChange={s('email')}
                                placeholder="you@example.com"
                                required
                                autoComplete="email"
                            />

                            <InputField
                                label="Phone Number"
                                icon={phoneIcon}
                                type="tel"
                                value={form.phone}
                                onChange={s('phone')}
                                placeholder="+91 98765 43210"
                                required
                                autoComplete="tel"
                            />

                            <InputField
                                label="Password"
                                icon={lockIcon}
                                type="password"
                                value={form.password}
                                onChange={s('password')}
                                placeholder="Min. 8 characters"
                                required
                                autoComplete="new-password"
                            />

                            <InputField
                                label="Confirm Password"
                                icon={lockIcon}
                                type="password"
                                value={form.password2}
                                onChange={s('password2')}
                                placeholder="Repeat password"
                                required
                                autoComplete="new-password"
                            />

                            <button
                                type="submit"
                                className="am-submit"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="am-spinner" />
                                        {' '}Creating…
                                    </>
                                ) : (
                                    'Create an Account →'
                                )}
                            </button>

                            <p className="am-form-footer">
                                Already have an account?{' '}
                                <button
                                    type="button"
                                    className="am-link"
                                    onClick={() => setView('login')}
                                >
                                    Sign in
                                </button>
                            </p>
                        </form>
                    )}

                    {/* ── Vendor register ── */}
                    {view === 'vendor' && (
                        <form
                            onSubmit={handleVendor}
                            className="am-form"
                            autoComplete="on"
                        >
                            {vStep === 'agreement' && vAgreement && (
                                <div className="am-agreement">
                                    <h3 className="am-agreement__title">{vAgreement.title}</h3>
                                    <span className="am-agreement__ver">Version {vAgreement.version_tag}</span>
                                    {vAgreement.summary && <p className="am-agreement__summary">{vAgreement.summary}</p>}
                                    <div className="am-agreement__scroll" tabIndex={0}>
                                        <AgreementContent content={vAgreement.content} />
                                    </div>
                                    <label className="am-agreement__check">
                                        <input
                                            type="checkbox"
                                            checked={vAccepted}
                                            onChange={e => setVAccepted(e.target.checked)}
                                        />
                                        <span>I have read and agree to the {vAgreement.title}.</span>
                                    </label>
                                </div>
                            )}

                            {vStep === 'details' && (<>
                            <InputField
                                label="Owner Full Name"
                                icon={userIcon}
                                value={form.full_name}
                                onChange={s('full_name')}
                                placeholder="Rahul Sharma"
                                required
                                autoComplete="name"
                            />

                            <InputField
                                label="Business Name"
                                icon={buildingIcon}
                                value={form.business_name}
                                onChange={s('business_name')}
                                placeholder="Sharma Car Rentals"
                                required
                            />

                            <InputField
                                label="Email address"
                                icon={mailIcon}
                                type="email"
                                value={form.email}
                                onChange={s('email')}
                                placeholder="business@example.com"
                                required
                                autoComplete="email"
                            />

                            <InputField
                                label="Phone Number"
                                icon={phoneIcon}
                                type="tel"
                                value={form.phone}
                                onChange={s('phone')}
                                placeholder="+91 98765 43210"
                                required
                                autoComplete="tel"
                            />

                            <InputField
                                label="GSTIN"
                                icon={tagIcon}
                                value={form.gstin}
                                onChange={s('gstin')}
                                placeholder="22AAAAA0000A1Z5"
                            />

                            <InputField
                                label="Password"
                                icon={lockIcon}
                                type="password"
                                value={form.password}
                                onChange={s('password')}
                                placeholder="Min. 8 characters"
                                required
                                autoComplete="new-password"
                            />

                            <InputField
                                label="Confirm Password"
                                icon={lockIcon}
                                type="password"
                                value={form.password2}
                                onChange={s('password2')}
                                placeholder="Repeat password"
                                required
                                autoComplete="new-password"
                            />
                            </>)}

                            <button
                                type="submit"
                                className="am-submit"
                                disabled={loading || (vStep === 'agreement' && !vAccepted)}
                            >
                                {loading ? (
                                    <>
                                        <span className="am-spinner" />
                                        {' '}{vStep === 'details' ? 'Loading…' : 'Registering…'}
                                    </>
                                ) : vStep === 'details' ? (
                                    'Continue →'
                                ) : (
                                    'Accept & Register as Vendor →'
                                )}
                            </button>

                            {vStep === 'agreement' && (
                                <p className="am-form-footer">
                                    <button
                                        type="button"
                                        className="am-link"
                                        onClick={() => { setVStep('details'); setVAccepted(false); setError(''); }}
                                    >
                                        ← Back to details
                                    </button>
                                </p>
                            )}

                            <p className="am-form-footer">
                                Already registered?{' '}
                                <button
                                    type="button"
                                    className="am-link"
                                    onClick={() => setView('login')}
                                >
                                    Sign in
                                </button>
                            </p>
                        </form>
                    )}

                    {view === 'forgot' && (
                        resetStep === 'request' ? (
                            <form onSubmit={handleResetRequest} className="am-form">
                                <InputField label="Email address" icon={mailIcon} type="email"
                                    value={form.email} onChange={s('email')} placeholder="you@example.com" required autoComplete="email" />
                                <div className="am-role-pick" role="group" aria-label="Account type">
                                    {[['customer', 'Customer'], ['vendor', 'Vendor']].map(([v, l]) => (
                                        <button key={v || 'auto'} type="button" className={loginRole === v ? 'active' : ''}
                                                onClick={() => setLoginRole(v)}>{l}</button>
                                    ))}
                                </div>
                                <button type="submit" className="am-submit" disabled={loading}>
                                    {loading ? <><span className="am-spinner" /> Sending…</> : 'Send reset code →'}
                                </button>
                                <p className="am-form-footer">
                                    <button type="button" className="am-link" onClick={() => setView('login')}>Back to sign in</button>
                                </p>
                            </form>
                        ) : (
                            <form onSubmit={handleResetConfirm} className="am-form">
                                <InputField label="6-digit code" icon={lockIcon} value={resetForm.code}
                                    onChange={e => setResetForm(p => ({ ...p, code: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                                    placeholder="123456" required autoComplete="one-time-code" />
                                <InputField label="New password" icon={lockIcon} type="password" value={resetForm.password}
                                    onChange={e => setResetForm(p => ({ ...p, password: e.target.value }))}
                                    placeholder="Min. 8 characters" required autoComplete="new-password" />
                                <InputField label="Confirm new password" icon={lockIcon} type="password" value={resetForm.password2}
                                    onChange={e => setResetForm(p => ({ ...p, password2: e.target.value }))}
                                    placeholder="Repeat password" required autoComplete="new-password" />
                                <button type="submit" className="am-submit" disabled={loading || resetForm.code.length !== 6}>
                                    {loading ? <><span className="am-spinner" /> Updating…</> : 'Set new password →'}
                                </button>
                                <p className="am-form-footer">
                                    <button type="button" className="am-link" onClick={() => { setResetStep('request'); setError(''); }}>Use a different email</button>
                                </p>
                            </form>
                        )
                    )}                    
                </div>
            </div>
        </div>
    );
}

// ── SVG icon constants ─────────────────────────────────────
const mailIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-10 7L2 7" />
    </svg>
);

const lockIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
);

const userIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
);

const phoneIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7 12.8 12.8 0 0 0 .7 2.8 2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45 12.8 12.8 0 0 0 2.8.7A2 2 0 0 1 22 16.9z" />
    </svg>
);

const buildingIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect x="2" y="7" width="20" height="15" rx="2" />
        <path d="M16 7V5a2 2 0 0 0-4 0v2M8 21v-8M12 21v-8M16 21v-8" />
    </svg>
);

const tagIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
        <circle cx="7" cy="7" r="1" />
    </svg>
);

const eyeIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const eyeOffIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
);

const errorIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        width="14"
        height="14"
        style={{ flexShrink: 0 }}
    >
        <path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
    </svg>
);

const checkIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        width="14"
        height="14"
        style={{ flexShrink: 0 }}
    >
        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
    </svg>
);
