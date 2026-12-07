'use client'
import { useState } from 'react'
import Link from 'next/link'
import { DateInputHybrid } from '@/components/shared/DateInputHybrid'
import {
    usePatientProtocols, STATUS_LABELS, ROLE_LABELS, STOP_REASON_LABELS,
    type CompStatus, type StopReason, type ProtocolComponent, type PatientProtocol,
} from '@/lib/hooks/usePatientProtocols'

// الاستخدام داخل صفحة المريض:
//   <PatientProtocolsCard patientId={patient.id} />

const statusColor: Record<CompStatus, { bg: string; color: string }> = {
    planned: { bg: '#f7f8fc', color: '#4a5580' },
    ongoing: { bg: '#e6f7f4', color: '#1a8a78' },
    completed: { bg: '#f0fdf4', color: '#16a34a' },
    discontinued: { bg: '#fde8e8', color: '#e53e3e' },
}
const INTENT: Record<string, string> = { curative: 'شفائي', neoadjuvant: 'قبل الجراحة', adjuvant: 'مساعد', palliative: 'تلطيفي' }
const LINE: Record<string, string> = { first_line: 'الخط الأول', second_line: 'الخط الثاني', third_line: 'الخط الثالث', maintenance: 'صيانة' }

const fmt = (iso: string | null) => {
    if (!iso) return ''
    const [y, m, d] = iso.split('-')
    return `${d}/${m}/${y}`
}
const period = (s: string | null, e: string | null, status: CompStatus) =>
    `${fmt(s) || '—'} ← ${e ? fmt(e) : status === 'planned' ? 'لم يبدأ' : status === 'ongoing' ? 'مستمر' : '—'}`

const inputStyle = {
    width: '100%', padding: '8px 11px', border: '1.5px solid #dde2ee', borderRadius: 7,
    fontSize: 12, outline: 'none', fontFamily: 'Cairo, sans-serif', boxSizing: 'border-box' as const,
}
const labelStyle = { fontSize: 11, fontWeight: 600 as const, color: '#4a5580', display: 'block' as const, marginBottom: 5 }

function Badge({ children, bg, color }: { children: React.ReactNode; bg: string; color: string }) {
    return <span style={{ fontSize: 10, padding: '2px 9px', borderRadius: 20, background: bg, color, fontWeight: 600, whiteSpace: 'nowrap' }}>{children}</span>
}

export function PatientProtocolsCard({ patientId }: { patientId: string }) {
    const { protocols, loading, saving, error, updateComponent, archiveProtocol } = usePatientProtocols(patientId)
    const [editing, setEditing] = useState<{ proto: PatientProtocol; comp: ProtocolComponent } | null>(null)
    const [expanded, setExpanded] = useState<string | null>(null)
    const [actionError, setActionError] = useState('')

    async function handleArchive(p: PatientProtocol) {
        if (!window.confirm(`أرشفة سجل "${p.title}"؟ هيتشال من العرض لكن بياناته تفضل محفوظة.`)) return
        setActionError('')
        try { await archiveProtocol(p.id) } catch (e: any) { setActionError(e.message) }
    }

    return (
        <div style={{ background: '#fff', border: '1.5px solid #dde2ee', borderRadius: 14, overflow: 'hidden', direction: 'rtl', fontFamily: 'Cairo, sans-serif' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #eef0f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>💊 سجل البروتوكولات العلاجية</p>
                    <p style={{ fontSize: 10, color: '#8e97b5', fontFamily: 'DM Mono', margin: '2px 0 0' }}>Treatment Protocols · {protocols.length}</p>
                </div>
                <Link href={`/patient-protocols/new?patient_id=${patientId}`}
                    style={{ padding: '7px 16px', background: '#1a8a78', color: '#fff', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                    + تسجيل بروتوكول
                </Link>
            </div>

            {(error || actionError) && (
                <div style={{ background: '#fde8e8', padding: '8px 20px', fontSize: 12, color: '#e53e3e' }}>{actionError || error}</div>
            )}

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {loading ? (
                    <p style={{ textAlign: 'center', color: '#8e97b5', padding: 24 }}>جارٍ التحميل...</p>
                ) : protocols.length === 0 ? (
                    <p style={{ textAlign: 'center', color: '#8e97b5', padding: 24, fontSize: 13 }}>لا توجد بروتوكولات مسجلة لهذا المريض</p>
                ) : protocols.map(p => (
                    <div key={p.id} style={{ border: '1.5px solid #dde2ee', borderRadius: 12, overflow: 'hidden' }}>
                        <div style={{ background: '#f7f8fc', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                            <div>
                                <p style={{ fontSize: 15, fontWeight: 700, color: '#0b1f3a', margin: 0, fontFamily: 'DM Mono', direction: 'ltr', textAlign: 'right' }}>{p.title}</p>
                                <p style={{ fontSize: 10, color: '#8e97b5', margin: '3px 0 0', fontFamily: 'DM Mono' }}>{period(p.start_date, p.end_date, p.status)}</p>
                            </div>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                                {p.intent && <Badge bg="#eff6ff" color="#1e40af">{INTENT[p.intent] || p.intent}</Badge>}
                                {p.line_of_therapy && <Badge bg="#faf5ff" color="#9333ea">{LINE[p.line_of_therapy] || p.line_of_therapy}</Badge>}
                                <Badge {...statusColor[p.status]}>{STATUS_LABELS[p.status]}</Badge>
                                <button onClick={() => handleArchive(p)} disabled={saving}
                                    style={{ padding: '3px 10px', borderRadius: 6, border: '1px solid #dde2ee', background: '#fff', fontSize: 10, color: '#8e97b5', cursor: 'pointer', fontFamily: 'Cairo' }}>
                                    أرشفة
                                </button>
                            </div>
                        </div>

                        <div style={{ padding: '12px 16px' }}>
                            {(p.components || []).map((c, i) => {
                                const snap = c.regimen_snapshot?.drugs as any[] | undefined
                                const isOpen = expanded === c.id
                                return (
                                    <div key={c.id}>
                                        {i > 0 && (
                                            <div style={{ fontSize: 11, color: '#8e97b5', padding: '4px 14px', fontWeight: 700 }}>
                                                {c.link_to_previous === 'sequential' ? '↓ ثم (متتابع)' : '＋ مع (متزامن)'}
                                            </div>
                                        )}
                                        <div style={{ border: '1px solid #eef0f6', borderRadius: 9, padding: '10px 12px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                    <span style={{ fontSize: 13, fontWeight: 700, color: '#0b1f3a', fontFamily: 'DM Mono' }}>{c.protocol_name}</span>
                                                    <Badge bg="#f7f8fc" color="#4a5580">{ROLE_LABELS[c.role]}</Badge>
                                                    <Badge {...statusColor[c.status]}>{STATUS_LABELS[c.status]}</Badge>
                                                </div>
                                                <div style={{ display: 'flex', gap: 6 }}>
                                                    {snap && snap.length > 0 && (
                                                        <button onClick={() => setExpanded(isOpen ? null : c.id)} style={ghostBtn}>{isOpen ? 'إخفاء الأدوية' : 'الأدوية'}</button>
                                                    )}
                                                    <button onClick={() => setEditing({ proto: p, comp: c })} style={ghostBtn}>تعديل</button>
                                                </div>
                                            </div>
                                            <p style={{ fontSize: 10, color: '#8e97b5', fontFamily: 'DM Mono', margin: '6px 0 0' }}>
                                                {period(c.start_date, c.end_date, c.status)}
                                                {(c.completed_cycles != null || c.planned_cycles != null) &&
                                                    ` · دورات ${c.completed_cycles ?? '?'}${c.planned_cycles ? ` / ${c.planned_cycles}` : ''}`}
                                            </p>
                                            {c.status === 'discontinued' && c.stop_reason && (
                                                <p style={{ fontSize: 11, color: '#e53e3e', margin: '6px 0 0' }}>
                                                    سبب الإيقاف: {STOP_REASON_LABELS[c.stop_reason as StopReason]}{c.stop_reason_notes ? ` — ${c.stop_reason_notes}` : ''}
                                                </p>
                                            )}
                                            {c.notes && <p style={{ fontSize: 11, color: '#4a5580', margin: '6px 0 0' }}>📝 {c.notes}</p>}

                                            {isOpen && snap && (
                                                <div style={{ marginTop: 8, background: '#f7f8fc', borderRadius: 8, padding: 10 }}>
                                                    <p style={{ fontSize: 9, color: '#8e97b5', fontFamily: 'DM Mono', margin: '0 0 6px' }}>
                                                        REGIMEN AS RECORDED · {String(c.regimen_snapshot?.captured_at || '').slice(0, 10)}
                                                    </p>
                                                    {snap.map((d: any) => (
                                                        <div key={d.id} style={{ fontSize: 11, color: '#0b1f3a', display: 'flex', gap: 10, padding: '2px 0', direction: 'ltr' }}>
                                                            <b style={{ minWidth: 130 }}>{d.drug_name}</b>
                                                            <span style={{ fontFamily: 'DM Mono', color: '#1a8a78' }}>
                                                                {d.dose_mg_m2 ? `${d.dose_mg_m2} mg/m²` : d.dose_mg_flat ? `${d.dose_mg_flat} mg` : d.dose_auc ? `AUC ${d.dose_auc}` : '—'}
                                                            </span>
                                                            <span style={{ fontFamily: 'DM Mono', color: '#8e97b5' }}>{d.route} · D{(d.day_number || []).join(',')}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                            {p.notes && <p style={{ fontSize: 11, color: '#4a5580', margin: '10px 0 0' }}>📝 {p.notes}</p>}
                        </div>
                    </div>
                ))}
            </div>

            {editing && (
                <EditComponentModal
                    comp={editing.comp}
                    saving={saving}
                    onClose={() => setEditing(null)}
                    onSave={async patch => {
                        await updateComponent(editing.comp.id, editing.proto.id, patch)
                        setEditing(null)
                    }}
                />
            )}
        </div>
    )
}

const ghostBtn = { padding: '3px 10px', borderRadius: 6, border: '1px solid #dde2ee', background: '#fff', fontSize: 10, color: '#4a5580', cursor: 'pointer', fontFamily: 'Cairo' }

function EditComponentModal({ comp, saving, onClose, onSave }: {
    comp: ProtocolComponent; saving: boolean; onClose: () => void
    onSave: (patch: Partial<ProtocolComponent>) => Promise<void>
}) {
    const [status, setStatus] = useState<CompStatus>(comp.status)
    const [start, setStart] = useState(comp.start_date || '')
    const [end, setEnd] = useState(comp.end_date || '')
    const [done, setDone] = useState(comp.completed_cycles != null ? String(comp.completed_cycles) : '')
    const [planned, setPlanned] = useState(comp.planned_cycles != null ? String(comp.planned_cycles) : '')
    const [reason, setReason] = useState<StopReason | ''>((comp.stop_reason as StopReason) || '')
    const [reasonNotes, setReasonNotes] = useState(comp.stop_reason_notes || '')
    const [notes, setNotes] = useState(comp.notes || '')
    const [error, setError] = useState('')

    const closed = status === 'completed' || status === 'discontinued'

    async function submit() {
        if (status !== 'planned' && !start) return setError('تاريخ البداية مطلوب')
        if (closed && !end) return setError('تاريخ النهاية مطلوب')
        if (closed && start && end < start) return setError('تاريخ النهاية قبل البداية')
        if (status === 'discontinued' && !reason) return setError('سبب الإيقاف مطلوب')
        const pc = planned ? parseInt(planned) : null
        const cc = done ? parseInt(done) : null
        if (pc !== null && pc < 1) return setError('عدد الدورات المخططة غير صحيح')
        if (cc !== null && cc < 0) return setError('عدد الدورات المكتملة غير صحيح')
        if (pc !== null && cc !== null && cc > pc) return setError('الدورات المكتملة أكبر من المخططة')
        setError('')
        try {
            await onSave({
                status, start_date: start || null, end_date: closed ? end : null,
                completed_cycles: cc, planned_cycles: pc,
                stop_reason: status === 'discontinued' ? (reason as StopReason) : null,
                stop_reason_notes: status === 'discontinued' ? (reasonNotes || null) : null,
                notes: notes || null,
            })
        } catch (e: any) { setError(e.message) }
    }

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,58,.6)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}
            onClick={e => e.target === e.currentTarget && onClose()}>
            <div style={{ background: '#fff', borderRadius: 18, width: 500, maxHeight: '90vh', overflowY: 'auto', direction: 'rtl', fontFamily: 'Cairo' }}>
                <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #eef0f6' }}>
                    <p style={{ fontSize: 15, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>تعديل: <span style={{ fontFamily: 'DM Mono' }}>{comp.protocol_name}</span></p>
                </div>
                <div style={{ padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {error && <div style={{ background: '#fde8e8', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#e53e3e' }}>{error}</div>}
                    <div>
                        <label style={labelStyle}>الحالة</label>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {(Object.keys(STATUS_LABELS) as CompStatus[]).map(s => (
                                <button key={s} type="button" onClick={() => setStatus(s)}
                                    style={{
                                        padding: '5px 14px', borderRadius: 20, cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'Cairo',
                                        border: `1.5px solid ${status === s ? statusColor[s].color : '#dde2ee'}`,
                                        background: status === s ? statusColor[s].bg : '#fff', color: status === s ? statusColor[s].color : '#8e97b5'
                                    }}>
                                    {STATUS_LABELS[s]}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: closed ? '1fr 1fr' : '1fr', gap: 12 }}>
                        <div><label style={labelStyle}>تاريخ البداية</label><DateInputHybrid value={start} onChange={setStart} style={inputStyle} /></div>
                        {closed && <div><label style={labelStyle}>تاريخ النهاية *</label><DateInputHybrid value={end} onChange={setEnd} style={inputStyle} /></div>}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div><label style={labelStyle}>دورات مكتملة</label>
                            <input type="number" min={0} value={done} onChange={e => setDone(e.target.value)} style={{ ...inputStyle, direction: 'ltr' }} /></div>
                        <div><label style={labelStyle}>دورات مخططة</label>
                            <input type="number" min={1} value={planned} onChange={e => setPlanned(e.target.value)} style={{ ...inputStyle, direction: 'ltr' }} /></div>
                    </div>
                    {status === 'discontinued' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12, background: '#fde8e8', borderRadius: 8, padding: 12 }}>
                            <div><label style={labelStyle}>سبب الإيقاف *</label>
                                <select value={reason} onChange={e => setReason(e.target.value as StopReason)} style={inputStyle}>
                                    <option value="">— اختر —</option>
                                    {Object.entries(STOP_REASON_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                                </select></div>
                            <div><label style={labelStyle}>تفاصيل</label>
                                <input value={reasonNotes} onChange={e => setReasonNotes(e.target.value)} style={inputStyle} /></div>
                        </div>
                    )}
                    <div><label style={labelStyle}>ملاحظات</label>
                        <input value={notes} onChange={e => setNotes(e.target.value)} style={inputStyle} /></div>
                </div>
                <div style={{ padding: '12px 24px', borderTop: '1px solid #eef0f6', display: 'flex', gap: 9, justifyContent: 'flex-end' }}>
                    <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid #dde2ee', background: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#4a5580' }}>إلغاء</button>
                    <button onClick={submit} disabled={saving} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1a8a78', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', opacity: saving ? .6 : 1 }}>
                        {saving ? 'جارٍ الحفظ...' : 'حفظ التعديل'}
                    </button>
                </div>
            </div>
        </div>
    )
}
