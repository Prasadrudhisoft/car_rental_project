import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SearchWidget from '../home/SearchWidget';
import NotificationBell from '../notifications/NotificationBell';
import './Navbar.css';
import './Sidebar.css';
import Icon from './Icon';

/* ── Sidebar items per role (Font Awesome icons) ─────────────────────────── */
const SIDEBAR_ITEMS = {
    admin: [
        { id: 'overview',        icon: 'fa-home',           label: 'Overview' },
        { id: 'vendors',         icon: 'fa-store',          label: 'Vendors' },
        { id: 'vehicles',        icon: 'fa-car',            label: 'Vehicles' },
        { id: 'bookings',        icon: 'fa-calendar-check', label: 'Bookings' },
        { id: 'users',           icon: 'fa-users',          label: 'Users' },
        { id: 'locations',       icon: 'fa-map-marker-alt', label: 'Locations' },
        { id: 'logistics',       icon: 'fa-truck',          label: 'Logistics' },
        { id: 'config',          icon: 'fa-cog',            label: 'Configuration' },
        { id: 'promos',          icon: 'fa-tags',           label: 'Promos' },
        { id: 'agreements',      icon: 'fa-file-contract',  label: 'Agreements' },
        { id: 'reviews',         icon: 'fa-star',           label: 'Reviews' },
        { id: 'assignments',     icon: 'fa-clipboard-list', label: 'Assignments' },
        { id: 'notifications',   icon: 'fa-bell',           label: 'Notifications' },
        { id: 'personalization', icon: 'fa-sliders-h',      label: 'Personalization' },
        { id: 'activity',        icon: 'fa-history',        label: 'Activity Logs' },
    ],
    vendor: [
        { id: 'overview',      icon: 'fa-home',           label: 'Overview' },
        { id: 'bookings',      icon: 'fa-calendar-check', label: 'Bookings' },
        { id: 'fleet',         icon: 'fa-car',            label: 'Fleet' },
        { id: 'handovers',     icon: 'fa-exchange-alt',   label: 'Handovers' },
        { id: 'network',       icon: 'fa-network-wired',  label: 'Network' },
        { id: 'reviews',       icon: 'fa-star',           label: 'Reviews' },
        { id: 'notifications', icon: 'fa-bell',           label: 'Notifications' },
        { id: 'agreement',     icon: 'fa-file-contract',  label: 'Agreement' },
        { id: 'profile',       icon: 'fa-user-circle',    label: 'Profile & KYC' },
    ],
    customer: [
        { id: 'bookings',      icon: 'fa-calendar-check', label: 'My Bookings' },
        // { id: 'reviews',       icon: 'fa-pen',            label: 'Write a Review' },
        { id: 'my-reviews',    icon: 'fa-star',           label: 'My Reviews' },
        { id: 'loyalty',       icon: 'fa-gift',           label: 'Loyalty Rewards' },
        { id: 'notifications', icon: 'fa-bell',           label: 'Notifications' },
        { id: 'profile',       icon: 'fa-user-circle',    label: 'Profile & KYC' },
    ],
};

/* ── Sidebar (structure and behaviour ported from hospital_erp) ──────────── */
export function Sidebar({ activeTab, onTabChange }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const role  = user?.role || 'customer';
    const items = SIDEBAR_ITEMS[role] || [];
    const [collapsed,  setCollapsed]  = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleSelect = id => {
        onTabChange(id);
        setMobileOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    const dashboardPath = user
        ? (role === 'admin' ? '/admin' : role === 'vendor' ? '/vendor' : '/customer')
        : '/';

    return (
        <>
            <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setMobileOpen(v => !v)}
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
                <i className={`fas ${mobileOpen ? 'fa-times' : 'fa-bars'}`} />
            </button>
            <div
                className={`mobile-overlay${mobileOpen ? ' active' : ''}`}
                onClick={() => setMobileOpen(false)}
            />

            <aside className={`app-sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}>
                <div className="sidebar-inner">
                    <div className="logo">
                        <Link to={dashboardPath} className="logo-left">
                            <div className="logo-icon-wrapper">
                                <div className="sidebar__brand-icon">⬡</div>
                            </div>
                            <span className="logo-text">RudhiDrive</span>
                        </Link>
                    </div>

                    <div className="sidebar-divider-wrapper">
                        <hr className="sidebar-divider" />
                        <button
                            type="button"
                            className="sidebar-toggle-btn"
                            onClick={() => setCollapsed(v => !v)}
                            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            aria-expanded={!collapsed}
                        >
                            <i className="fas fa-chevron-left" />
                        </button>
                    </div>

                    <nav className="nav-menu">
                        {items.map(item => (
                            <button
                                type="button"
                                key={item.id}
                                className={`nav-item${activeTab === item.id ? ' active' : ''}`}
                                onClick={() => handleSelect(item.id)}
                                title={collapsed ? item.label : undefined}
                                aria-label={item.label}
                                aria-current={activeTab === item.id ? 'page' : undefined}
                            >
                                <i className={`fas ${item.icon}`} />
                                <span>{item.label}</span>
                            </button>
                        ))}
                    </nav>

                    <div className="logout">
                        <button
                            type="button"
                            className="nav-item"
                            onClick={handleLogout}
                            title={collapsed ? 'Logout' : undefined}
                            aria-label="Logout"
                        >
                            <i className="fas fa-sign-out-alt" />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}

/* ── Top Navbar ─────────────────────────────────────────────────────────── */
export default function Navbar({ onLoginClick, breadcrumb, hideLogo = false }) {
    const { user, logout } = useAuth();
    const navigate  = useNavigate();
    const location  = useLocation();
    const [scrolled,          setScrolled]          = useState(false);
    const [dropdownOpen,      setDropdownOpen]      = useState(false);
    const [showBookingWidget, setShowBookingWidget] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const fn = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', fn);
        return () => window.removeEventListener('scroll', fn);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target))
                setDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => { setShowBookingWidget(false); }, [location.pathname]);

    /* ── Snowflake canvas effect ── */
    useEffect(() => {
        const navbar = document.querySelector('.navbar');
        if (!navbar || navbar.querySelector('.snow-canvas')) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'snow-canvas';
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;';
        navbar.prepend(canvas);
        const ctx   = canvas.getContext('2d');
        const COUNT = 60;
        let flakes  = [], raf;
        const resize = () => { canvas.width = navbar.offsetWidth; canvas.height = navbar.offsetHeight; };
        const init   = () => {
            flakes = Array.from({ length: COUNT }, () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                r: Math.random() * 2 + 0.5,
                speed: Math.random() * 0.6 + 0.2,
                drift: (Math.random() - 0.5) * 0.3,
                opacity: Math.random() * 0.4 + 0.08,
            }));
        };
        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (const f of flakes) {
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255,255,255,${f.opacity})`;
                ctx.fill();
                f.y += f.speed; f.x += f.drift;
                if (f.y > canvas.height + f.r) { f.y = -f.r; f.x = Math.random() * canvas.width; }
                if (f.x > canvas.width  + f.r) f.x = -f.r;
                if (f.x < -f.r)                f.x = canvas.width + f.r;
            }
            raf = requestAnimationFrame(draw);
        };
        resize(); init(); draw();
        window.addEventListener('resize', () => { resize(); init(); });
        return () => { cancelAnimationFrame(raf); canvas.remove(); };
    }, []);

    const [loggingOut, setLoggingOut] = useState(false);
    const handleAdminLogout = async () => {
        setLoggingOut(true);
        // logout() revokes the refresh token, clears the session and redirects.
        await logout({ openLogin: true });
    };

    const dashboardPath = user
        ? user.role === 'admin'  ? '/admin'
        : user.role === 'vendor' ? '/vendor'
        : '/customer'
        : null;

    const handleLogoClick = (e) => {
        if (user && dashboardPath) { e.preventDefault(); navigate(dashboardPath); }
    };

    
return (
    <>
        <nav className={`navbar${scrolled ? ' navbar--scrolled' : ''}`}>
            {breadcrumb ? (
                <div className="navbar__breadcrumb">
                    {breadcrumb.map((crumb, i) => (
                        <React.Fragment key={i}>
                            {i > 0 && (
                                <span className="navbar__breadcrumb-sep">/</span>
                            )}
                            {i < breadcrumb.length - 1 ? (
                                <Link to={crumb.href || '#'}>
                                    {crumb.label}
                                </Link>
                            ) : (
                                <span className="navbar__breadcrumb-current">
                                    {crumb.label}
                                </span>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            ) : (
                <Link
                    to="/"
                    className="navbar__brand"
                    onClick={handleLogoClick}
                >
                    {!hideLogo && (
                        <div className="navbar__brand-icon">⬡</div>
                    )}
                    {!hideLogo && (
                    <span className="navbar__brand-text">RudhiDrive</span>
                    )}
                </Link>
            )}

            <div className="navbar__right">
                {user && <NotificationBell />}

                {/* {user?.role === 'admin' && (
                    <button
                        type="button"
                        className="navbar__logout-btn"
                        onClick={handleAdminLogout}
                        disabled={loggingOut}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                        </svg>
                        {loggingOut ? 'Logging out…' : 'Logout'}
                    </button>
                )} */}

                {!user && (
                    <button
                        style={{
                            background: 'var(--c-teal)',
                            color: '#fff',
                            border: 'none',
                            padding: '8px 20px',
                            borderRadius: 'var(--r-full)',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'background 0.18s',
                            fontFamily: 'var(--font-body)',
                        }}
                        onMouseOver={e =>
                            e.currentTarget.style.background =
                                'var(--c-teal-dark)'
                        }
                        onMouseOut={e =>
                            e.currentTarget.style.background = 'var(--c-teal)'
                        }
                        onClick={onLoginClick}
                    >
                        Sign In
                    </button>
                )}

                {user?.role === 'customer' && (
                    <button
                        className="navbar__booking-btn"
                        onClick={() =>
                            setShowBookingWidget(v => !v)
                        }
                        title="Book a car"
                    >
                        <span aria-hidden="true"><Icon name="car" /></span>
                        <span className="navbar__booking-label">
                            Booking
                        </span>
                    </button>
                )}
            </div>
        </nav>

        {showBookingWidget && user?.role === 'customer' && (
            <div
                className="navbar__booking-overlay"
                onClick={e => {
                    if (e.target === e.currentTarget) {
                        setShowBookingWidget(false);
                    }
                }}
            >
                <div className="navbar__booking-panel">
                    <div className="navbar__booking-panel-header">
                        <span>Book a Car</span>
                        <button
                            className="navbar__booking-close"
                            onClick={() => setShowBookingWidget(false)}
                        >
                            ✕
                        </button>
                    </div>

                    <SearchWidget
                        onSearchComplete={() => setShowBookingWidget(false)}
                    />
                </div>
            </div>
            )}
        </>
    );
}