import React, { useState, useEffect, useMemo } from 'react';
import {
    adminSendNotification, getAdminUsers, getAdminVendors, getAdminList,
    getSegments,   // ← NEW import
} from '../../services/api';
import './Notifications.css';

const MAX_RECIPIENTS = 1000;

export default function AdminSendNotificationForm({ onSent }) {
    const [form, setForm] = useState({
        target_type: 'all', user_ids: [], role: 'customer', segment_id: '',
        title: '', message: '', link_url: '',
    });
    const [sending, setSending] = useState(false);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [userSearch, setUserSearch] = useState('');
    const [options, setOptions] = useState([]);
    const [segments, setSegments] = useState([]);   // ← NEW state

    const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

    // Fetch recipient lists once, independent of any other tab's loaded state.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoadingUsers(true);
            try {
                const [customersRes, vendorsRes, adminsRes, segmentsRes] = await Promise.all([
                    getAdminUsers({ role: 'customer' }),
                    getAdminVendors(),
                    // Superadmin-only endpoint: a 403 for an assigned admin must not
                    // wipe out the customer, vendor and segment lists.
                    getAdminList().catch(() => ({ data: [] })),
                    getSegments(),   // ← NEW fetch
                ]);
                if (cancelled) return;
                const customers = customersRes.data.results || customersRes.data || [];
                const vendors   = vendorsRes.data.results   || vendorsRes.data   || [];
                const admins    = adminsRes.data.results    || adminsRes.data    || [];
                setSegments(segmentsRes.data.results || segmentsRes.data || []);   // ← NEW

                const built = [
                    ...customers.map((u) => ({
                        id: u.id,
                        label: `${u.full_name || u.email} (customer)`,
                        search: `${u.full_name || ''} ${u.email || ''}`.toLowerCase(),
                    })),
                    ...vendors.map((v) => ({
                        id: v.user_id,
                        label: `${v.business_name || v.email} (vendor)`,
                        search: `${v.business_name || ''} ${v.email || ''}`.toLowerCase(),
                    })),
                    ...admins.map((a) => ({
                        id: a.user_id,
                        label: `${a.full_name || a.email} (admin)`,
                        search: `${a.full_name || ''} ${a.email || ''}`.toLowerCase(),
                    })),
                ].filter((o) => o.id != null);

                setOptions(built);
            } catch {
                setOptions([]);
                setSegments([]);
            } finally {
                if (!cancelled) setLoadingUsers(false);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const filteredOptions = useMemo(() => {
        if (!userSearch.trim()) return options;
        const q = userSearch.toLowerCase();
        return options.filter((o) => o.search.includes(q));
    }, [options, userSearch]);

    const selected = useMemo(() => new Set(form.user_ids), [form.user_ids]);
    const toggleUser = (id) => setForm((p) => ({
        ...p,
        user_ids: p.user_ids.includes(id) ? p.user_ids.filter((x) => x !== id) : [...p.user_ids, id],
    }));
    const selectAllShown = () => setForm((p) => ({
        ...p, user_ids: Array.from(new Set([...p.user_ids, ...filteredOptions.map((o) => o.id)])),
    }));
    const clearSelection = () => setForm((p) => ({ ...p, user_ids: [] }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.target_type === 'user' && form.user_ids.length === 0) {
            alert('Please select at least one user to notify.');
            return;
        }
        if (form.target_type === 'user' && form.user_ids.length > MAX_RECIPIENTS) {
            alert(`You can select at most ${MAX_RECIPIENTS} users at once.`);
            return;
        }
        if (form.target_type === 'segment' && !form.segment_id) {
            alert('Please select a segment to notify.');
            return;
        }
        setSending(true);
        try {
            // Send only the targeting field that applies to the selected target type.
            const { target_type, title, message, link_url } = form;
            const payload = { target_type, title, message, link_url };
            if (target_type === 'user')    payload.user_ids   = form.user_ids.map(Number);
            if (target_type === 'segment') payload.segment_id = Number(form.segment_id);
            if (target_type === 'role')    payload.role       = form.role;
            const { data } = await adminSendNotification(payload);
            alert(data.message);
            setForm((p) => ({ ...p, title: '', message: '', link_url: '', user_ids: [] }));
            onSent && onSent();
        } catch (err) {
            alert(err.response?.data ? JSON.stringify(err.response.data) : 'Failed to send.');
        }
        setSending(false);
    };

    return (
        <form className="ntf ntf-send-form" onSubmit={handleSubmit}>
            <span className="ntf-send-form__label">Send Notification</span>

            <div className="ntf-send-form__row">
                {/* ── UPDATED: added segment option ── */}
                <select value={form.target_type} onChange={set('target_type')}>
                    <option value="all">Everyone</option>
                    <option value="role">By Role</option>
                    <option value="segment">By Segment</option>
                    <option value="user">Specific User</option>
                </select>

                {form.target_type === 'role' && (
                    <select value={form.role} onChange={set('role')}>
                        <option value="customer">All Customers</option>
                        <option value="vendor">All Vendors</option>
                        <option value="admin">All Admins</option>
                    </select>
                )}

                {/* ── NEW: segment picker ── */}
                {form.target_type === 'segment' && (
                    <select value={form.segment_id} onChange={set('segment_id')} required style={{ minWidth: 220 }}>
                        <option value="">Select a segment…</option>
                        {segments.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>
                )}
            </div>

            {form.target_type === 'user' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <input
                        placeholder="Search by name or email…"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                    />
                    <div className="ntf-multi__bar">
                        <span className="ntf-multi__count" aria-live="polite">
                            {form.user_ids.length} selected
                        </span>
                        <button type="button" className="ntf-multi__link" onClick={selectAllShown}
                                disabled={loadingUsers || filteredOptions.length === 0}>
                            Select all shown
                        </button>
                        <button type="button" className="ntf-multi__link" onClick={clearSelection}
                                disabled={form.user_ids.length === 0}>
                            Clear
                        </button>
                    </div>
                    <div className="ntf-multi__list" role="group" aria-label="Recipients">
                        {loadingUsers ? (
                            <div className="ntf-multi__empty">Loading users…</div>
                        ) : filteredOptions.length === 0 ? (
                            <div className="ntf-multi__empty">No users match "{userSearch}"</div>
                        ) : (
                            filteredOptions.map((o) => (
                                <label key={`${o.id}`} className="ntf-multi__row">
                                    <input
                                        type="checkbox"
                                        checked={selected.has(o.id)}
                                        onChange={() => toggleUser(o.id)}
                                    />
                                    <span>{o.label}</span>
                                </label>
                            ))
                        )}
                    </div>
                </div>
            )}

            <input placeholder="Title" value={form.title} onChange={set('title')} required />
            <textarea placeholder="Message" rows={3} value={form.message} onChange={set('message')} required />
            <input
                placeholder="Link URL (optional, e.g. /vendor?tab=bookings)"
                value={form.link_url}
                onChange={set('link_url')}
            />

            <button type="submit" className="ntf-send-form__submit" disabled={sending}>
                {sending ? 'Sending…'
                    : form.target_type === 'user' ? `Send to ${form.user_ids.length} user(s)` : 'Send Notification'}
            </button>
        </form>
    );
}