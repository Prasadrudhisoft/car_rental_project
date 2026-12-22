import React, { useState, useEffect, useCallback } from 'react';
import { getVendorAgreement, acceptVendorAgreement } from '../../../services/api';
import { AgreementContent } from '../../../components/agreements/AgreementModal';
import { SectionCard } from '../VendorShared';

const fmt = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

export default function AgreementTab({ showToast }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [accepting, setAccepting] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await getVendorAgreement();
            setData(res.data);
            setError('');
        } catch {
            setError('Could not load the Vendor Agreement. Please try again.');
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    const accept = async () => {
        setAccepting(true);
        try {
            await acceptVendorAgreement(data.active_version.id);
            showToast && showToast('Vendor Agreement accepted.');
            await load();
        } catch (e) {
            showToast && showToast(e.response?.data?.error || 'Could not record acceptance.', 'error');
            await load();
        }
        setAccepting(false);
    };

    if (error) return <div className="vd-error">{error}</div>;
    if (!data) return <div style={{ padding: 24, color: '#64748b' }}>Loading agreement…</div>;

    const { agreement, acceptance, needs_acceptance: needs, active_version: active } = data;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {needs && active && (
                <SectionCard
                    title={data.accepted ? 'A new Vendor Agreement needs your acceptance' : 'Please accept the Vendor Agreement'}
                    subtitle={`${active.title} · ${active.version_tag}`}
                >
                    <p style={{ fontSize: 13, color: '#475569', margin: '0 0 12px' }}>
                        Review the agreement below{data.accepted ? ' (it replaces the version you accepted earlier)' : ''} and accept it to keep your account in good standing.
                    </p>
                    <div style={{ maxHeight: 280, overflowY: 'auto', padding: 12, border: '1px solid #d1d5db', borderRadius: 10, background: '#f8fafc', marginBottom: 12 }}>
                        <AgreementContent content={active.content} />
                    </div>
                    <button className="vd-btn vd-btn--primary" onClick={accept} disabled={accepting}>
                        {accepting ? 'Recording…' : `I agree — accept ${active.version_tag}`}
                    </button>
                </SectionCard>
            )}

            {agreement && (!needs || data.accepted) && (
                <SectionCard
                    title={agreement.title}
                    subtitle={acceptance
                        ? `Version ${agreement.version_tag} · accepted on ${fmt(acceptance.accepted_at)}`
                        : `Version ${agreement.version_tag}`}
                >
                    {agreement.summary && <p style={{ fontSize: 13, color: '#475569', marginTop: 0 }}>{agreement.summary}</p>}
                    <AgreementContent content={agreement.content} />
                </SectionCard>
            )}

            {!agreement && !active && (
                <SectionCard title="Vendor Agreement">
                    <p style={{ color: '#64748b', fontSize: 13 }}>No Vendor Agreement has been published yet.</p>
                </SectionCard>
            )}
        </div>
    );
}
