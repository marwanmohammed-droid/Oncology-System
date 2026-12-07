'use client'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SearchableSelect } from '@/components/shared/SearchableSelect'
import { DateInputHybrid } from '@/components/shared/DateInputHybrid'
import { useChemoRegimens } from '@/lib/hooks/useChemoRegimens'
import {
    usePatientProtocols, buildTitle, deriveStatus,
    STATUS_LABELS, ROLE_LABELS, STOP_REASON_LABELS,
    type CompStatus, type CompRole, type LinkType, type StopReason, type ComponentInput,
} from '@/lib/hooks/usePatientProtocols'

type Draft = {
    key: string
    link: LinkType
    name: string
    role: CompRole
    status: CompStatus
    start_date: string
    end_date: string
    planned_cycles: string
    completed_cycles: string
    stop_reason: StopReason | ''
    stop_reason_notes: string
    notes: string
}

const blank = (role: CompRole = 'primary'): Draft => ({
    key: Math.random().toString(36).slice(2),
    link: 'concurrent', name: '', role, status: 'ongoing',
    start_date: '', end_date: '', planned_cycles: '', completed_cycles: '',
    stop_reason: '', stop_reason_notes: '', notes: '',
})

const inputStyle = {
    width: '100%', padding: '8px 11px', border: '1.5px solid #dde2ee', borderRadius: 7,
    fontSize: 12, outline: 'none', fontFamily: 'Cairo, sans-serif', boxSizing: 'border-box' as const,
}
const labelStyle = { fontSize: 11, fontWeight: 600 as const, color: '#4a5580', display: 'block' as const, marginBottom: 5 }

export default function NewPatientProtocolPage() {
    const router = useRouter()
    const supabase = createClient()
    const { createProtocol, saving } = usePatientProtocols()
    const { regimens } = useChemoRegimens()

    const [patients, setPatients] = useState<any[]>([])
    const [doctors, setDoctors] = useState<any[]>([])
    const [diagnoses, setDiagnoses] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [patientId, setPatientId] = useState('')
    const [diagnosisId, setDiagnosisId] = useState('')
    const [intent, setIntent] = useState('')
    const [line, setLine] = useState('')
    const [oncologistId, setOncologistId] = useState('')
    const [notes, setNotes] = useState('')
    const [rows, setRows] = useState<Draft[]>([blank('primary')])

    useEffect(() => {
        async function load() {
            const [p, d] = await Promise.all([
                supabase.from('patients').select('id, mrn, first_name_ar, last_name_ar')
                    .is('archived_at', null).order('created_at', { ascending: false }),
                supabase.from('profiles').select('id, full_name_ar, full_name_en').eq('role', 'doctor'),
            ])
            setPatients(p.data || [])
            setDoctors(d.data || [])
            setLoading(false)
            // ?patient_id=... من صفحة المريض
            const pid = new URLSearchParams(window.location.search).get('patient_id')
            if (pid) setPatientId(pid)
        }
        load()
    }, [])

    // تشخيصات المريض المختار (الاختيار بيبقى صريح، مش "آخر تشخيص" بصمت)
    useEffect(() => {
        async function loadDiag() {
            if (!patientId) { setDiagnoses([]); setDiagnosisId(''); return }
            const { data } = await supabase.from('diagnoses').select('*')
                .eq('patient_id', patientId).order('created_at', { ascending: false })
            setDiagnoses(data || [])
            setDiagnosisId(data?.[0]?.id ?? '')
        }
        loadDiag()
    }, [patientId])

    const patientLabel = (p: any) => `${p.first_name_ar} ${p.last_name_ar} · ${p.mrn}`
    const patientOptions = useMemo(() => patients.map(patientLabel), [patients])
    const selectedPatient = patients.find(p => p.id === patientId)
    const diagLabel = (d: any) =>
        [d.primary_site, d.histology, d.date_of_diagnosis].filter(Boolean).join(' · ') || d.id

    const regimenOptions = useMemo(() => regimens.map(r => r.name), [regimens])

    const title = buildTitle(rows.map((r, i) => ({ protocol_name: r.name, link_to_previous: i === 0 ? null : r.link })))
    const overall = deriveStatus(rows.map(r => r.status))

    function setRow(i: number, patch: Partial<Draft>) {
        setRows(rs => rs.map((r, idx) => {
            if (idx !== i) return r
            const next = { ...r, ...patch }
            if (patch.status === 'ongoing' || patch.status === 'planned') {
                next.end_date = ''; next.stop_reason = ''; next.stop_reason_notes = ''
            }
            return next
        }))
    }
    function move(i: number, dir: -1 | 1) {
        setRows(rs => {
            const j = i + dir
            if (j < 0 || j >= rs.length) return rs
            const copy = [...rs];[copy[i], copy[j]] = [copy[j], copy[i]]
            return copy
        })
    }

    function validate(): string {
        if (!patientId) return 'اختر المريض'
        if (rows.length === 0) return 'أضف بروتوكول واحد على الأقل'
        for (let i = 0; i < rows.length; i++) {
            const r = rows[i], n = `البروتوكول ${i + 1}`
            if (!r.name.trim()) return `${n}: الاسم مطلوب`
            if (r.status !== 'planned' && !r.start_date) return `${n}: تاريخ البداية مطلوب`
            if (r.status === 'completed' || r.status === 'discontinued') {
                if (!r.end_date) return `${n}: تاريخ النهاية مطلوب`
                if (r.start_date && r.end_date < r.start_date) return `${n}: تاريخ النهاية قبل البداية`
            }
            if (r.status === 'discontinued' && !r.stop_reason) return `${n}: سبب الإيقاف مطلوب`
            const pc = r.planned_cycles ? parseInt(r.planned_cycles) : null
            const cc = r.completed_cycles ? parseInt(r.completed_cycles) : null
            if (pc !== null && pc < 1) return `${n}: عدد الدورات المخططة غير صحيح`
            if (cc !== null && cc < 0) return `${n}: عدد الدورات المكتملة غير صحيح`
            if (pc !== null && cc !== null && cc > pc) return `${n}: الدورات المكتملة أكبر من المخططة`
        }
        return ''
    }

    async function handleSave() {
        const msg = validate()
        if (msg) { setError(msg); return }
        setError('')
        try {
            const components: ComponentInput[] = rows.map((r, i) => {
                const reg = regimens.find(x => x.name.trim().toLowerCase() === r.name.trim().toLowerCase())
                return {
                    sequence_order: i + 1,
                    link_to_previous: i === 0 ? null : r.link,
                    regimen_id: reg?.id ?? null,
                    protocol_name: r.name.trim(),
                    role: r.role,
                    status: r.status,
                    start_date: r.start_date || null,
                    end_date: r.end_date || null,
                    planned_cycles: r.planned_cycles ? parseInt(r.planned_cycles) : null,
                    completed_cycles: r.completed_cycles ? parseInt(r.completed_cycles) : null,
                    stop_reason: (r.stop_reason || null) as StopReason | null,
                    stop_reason_notes: r.stop_reason_notes || null,
                    notes: r.notes || null,
                }
            })
            await createProtocol({
                patient_id: patientId, diagnosis_id: diagnosisId || null,
                intent, line_of_therapy: line, oncologist_id: oncologistId || null, notes, components,
            })
            router.push(`/patients/${patientId}`)
        } catch (e: any) {
            setError(e.message)
        }
    }

    const statusColor: Record<CompStatus, { bg: string; color: string }> = {
        planned: { bg: '#f7f8fc', color: '#4a5580' },
        ongoing: { bg: '#e6f7f4', color: '#1a8a78' },
        completed: { bg: '#f0fdf4', color: '#16a34a' },
        discontinued: { bg: '#fde8e8', color: '#e53e3e' },
    }

    if (loading) return <div style={{ padding: 60, textAlign: 'center', color: '#8e97b5', fontFamily: 'Cairo' }}>جارٍ التحميل...</div>

    return (
        <div style={{ padding: 32, fontFamily: 'Cairo, sans-serif', direction: 'rtl', maxWidth: 860, margin: '0 auto' }}>
            <div style={{ marginBottom: 20 }}>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>تسجيل بروتوكول علاجي</h1>
                <p style={{ fontSize: 11, color: '#8e97b5', fontFamily: 'DM Mono', margin: '4px 0 0' }}>Record Treatment Protocol</p>
            </div>

            {error && (
                <div style={{ background: '#fde8e8', border: '1px solid rgba(229,62,62,.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 12, color: '#e53e3e' }}>
                    {error}
                </div>
            )}

            {/* بيانات عامة */}
            <div style={{ background: '#fff', border: '1.5px solid #dde2ee', borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
                <div>
                    <label style={labelStyle}>المريض *</label>
                    <SearchableSelect
                        value={selectedPatient ? patientLabel(selectedPatient) : ''}
                        onChange={label => setPatientId(patients.find(p => patientLabel(p) === label)?.id ?? '')}
                        options={patientOptions}
                        placeholder="ابحث بالاسم أو MRN..."
                    />
                </div>

                {patientId && (
                    <div>
                        <label style={labelStyle}>التشخيص المرتبط</label>
                        <select value={diagnosisId} onChange={e => setDiagnosisId(e.target.value)} style={inputStyle}>
                            <option value="">— بدون ربط —</option>
                            {diagnoses.map(d => <option key={d.id} value={d.id}>{diagLabel(d)}</option>)}
                        </select>
                        {diagnoses.length > 1 && (
                            <p style={{ fontSize: 10, color: '#b45309', margin: '4px 0 0' }}>⚠️ المريض عنده أكثر من تشخيص — تأكد من اختيار التشخيص الصحيح</p>
                        )}
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                    <div>
                        <label style={labelStyle}>القصد العلاجي</label>
                        <select value={intent} onChange={e => setIntent(e.target.value)} style={inputStyle}>
                            <option value="">—</option>
                            <option value="curative">شفائي · Curative</option>
                            <option value="neoadjuvant">قبل الجراحة · Neoadjuvant</option>
                            <option value="adjuvant">مساعد بعد الجراحة · Adjuvant</option>
                            <option value="palliative">تلطيفي · Palliative</option>
                        </select>
                    </div>
                    <div>
                        <label style={labelStyle}>خط العلاج</label>
                        <select value={line} onChange={e => setLine(e.target.value)} style={inputStyle}>
                            <option value="">—</option>
                            <option value="first_line">الخط الأول</option>
                            <option value="second_line">الخط الثاني</option>
                            <option value="third_line">الخط الثالث</option>
                            <option value="maintenance">علاج صيانة</option>
                        </select>
                    </div>
                    <div>
                        <label style={labelStyle}>الطبيب المعالج</label>
                        <select value={oncologistId} onChange={e => setOncologistId(e.target.value)} style={inputStyle}>
                            <option value="">— بدون تحديد —</option>
                            {doctors.map(d => <option key={d.id} value={d.id}>{d.full_name_ar || d.full_name_en}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            {/* معاينة العنوان */}
            <div style={{ background: 'linear-gradient(135deg, #0b1f3a, #1e4580)', borderRadius: 12, padding: '14px 20px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <p style={{ fontSize: 9, color: 'rgba(255,255,255,.5)', fontFamily: 'DM Mono', margin: 0 }}>PROTOCOL</p>
                    <p style={{ fontSize: 18, fontWeight: 700, color: '#fff', margin: '2px 0 0', fontFamily: 'DM Mono', direction: 'ltr', textAlign: 'right' }}>{title || '—'}</p>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 20, background: statusColor[overall].bg, color: statusColor[overall].color }}>
                    {STATUS_LABELS[overall]}
                </span>
            </div>

            {/* المكوّنات */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rows.map((r, i) => {
                    const reg = regimens.find(x => x.name.trim().toLowerCase() === r.name.trim().toLowerCase())
                    const closed = r.status === 'completed' || r.status === 'discontinued'
                    return (
                        <div key={r.key}>
                            {i > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0 8px' }}>
                                    <div style={{ display: 'inline-flex', border: '1.5px solid #dde2ee', borderRadius: 20, overflow: 'hidden', background: '#fff' }}>
                                        {([['concurrent', '＋ متزامن مع السابق'], ['sequential', '→ يلي السابق (متتابع)']] as [LinkType, string][]).map(([v, l]) => (
                                            <button key={v} type="button" onClick={() => setRow(i, { link: v })}
                                                style={{
                                                    padding: '5px 14px', border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'Cairo',
                                                    background: r.link === v ? '#1a8a78' : 'transparent', color: r.link === v ? '#fff' : '#4a5580'
                                                }}>
                                                {l}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div style={{ background: '#fff', border: '1.5px solid #dde2ee', borderRadius: 12, padding: 16 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>بروتوكول {i + 1}</p>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <button type="button" onClick={() => move(i, -1)} disabled={i === 0} style={miniBtn}>↑</button>
                                        <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} style={miniBtn}>↓</button>
                                        {rows.length > 1 && (
                                            <button type="button" onClick={() => setRows(rs => rs.filter((_, idx) => idx !== i))}
                                                style={{ ...miniBtn, color: '#e53e3e', borderColor: 'rgba(229,62,62,.3)' }}>حذف</button>
                                        )}
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
                                    <div>
                                        <label style={labelStyle}>البروتوكول *</label>
                                        <SearchableSelect
                                            value={r.name}
                                            onChange={v => setRow(i, { name: v })}
                                            options={regimenOptions}
                                            onAddNew={async () => { /* اسم حر: بيتسجل كنص من غير ربط بالمكتبة */ }}
                                            addNewLabel="استخدام كاسم حر"
                                            placeholder="ابحث في المكتبة أو اكتب اسم جديد..."
                                        />
                                        <p style={{ fontSize: 10, margin: '4px 0 0', color: reg ? '#1a8a78' : '#8e97b5' }}>
                                            {r.name ? (reg ? '✓ من المكتبة — هتتحفظ نسخة من الأدوية والجرعات' : 'اسم حر (غير مرتبط بالمكتبة)') : ''}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>الدور</label>
                                        <select value={r.role} onChange={e => setRow(i, { role: e.target.value as CompRole })} style={inputStyle}>
                                            {Object.entries(ROLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div style={{ marginBottom: 12 }}>
                                    <label style={labelStyle}>الحالة</label>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {(Object.keys(STATUS_LABELS) as CompStatus[]).map(s => (
                                            <button key={s} type="button" onClick={() => setRow(i, { status: s })}
                                                style={{
                                                    padding: '5px 14px', borderRadius: 20, cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'Cairo',
                                                    border: `1.5px solid ${r.status === s ? statusColor[s].color : '#dde2ee'}`,
                                                    background: r.status === s ? statusColor[s].bg : '#fff',
                                                    color: r.status === s ? statusColor[s].color : '#8e97b5'
                                                }}>
                                                {STATUS_LABELS[s]}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: closed ? '1fr 1fr 1fr 1fr' : '1fr 1fr 1fr', gap: 12 }}>
                                    <div>
                                        <label style={labelStyle}>تاريخ البداية {r.status !== 'planned' && '*'}</label>
                                        <DateInputHybrid value={r.start_date} onChange={v => setRow(i, { start_date: v })} style={inputStyle} />
                                    </div>
                                    {closed && (
                                        <div>
                                            <label style={labelStyle}>تاريخ النهاية *</label>
                                            <DateInputHybrid value={r.end_date} onChange={v => setRow(i, { end_date: v })} style={inputStyle} />
                                        </div>
                                    )}
                                    <div>
                                        <label style={labelStyle}>دورات مكتملة</label>
                                        <input type="number" min={0} value={r.completed_cycles} onChange={e => setRow(i, { completed_cycles: e.target.value })}
                                            placeholder="اختياري" style={{ ...inputStyle, direction: 'ltr' }} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>دورات مخططة</label>
                                        <input type="number" min={1} value={r.planned_cycles} onChange={e => setRow(i, { planned_cycles: e.target.value })}
                                            placeholder={r.status === 'ongoing' ? 'اتركه فارغ = مستمر' : 'اختياري'} style={{ ...inputStyle, direction: 'ltr' }} />
                                    </div>
                                </div>

                                {r.status === 'discontinued' && (
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12, marginTop: 12, background: '#fde8e8', borderRadius: 8, padding: 12 }}>
                                        <div>
                                            <label style={labelStyle}>سبب الإيقاف *</label>
                                            <select value={r.stop_reason} onChange={e => setRow(i, { stop_reason: e.target.value as StopReason })} style={inputStyle}>
                                                <option value="">— اختر —</option>
                                                {Object.entries(STOP_REASON_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label style={labelStyle}>تفاصيل</label>
                                            <input value={r.stop_reason_notes} onChange={e => setRow(i, { stop_reason_notes: e.target.value })} style={inputStyle} />
                                        </div>
                                    </div>
                                )}

                                <div style={{ marginTop: 12 }}>
                                    <label style={labelStyle}>ملاحظات (تعديل جرعة، إيقاف دواء...)</label>
                                    <input value={r.notes} onChange={e => setRow(i, { notes: e.target.value })} style={inputStyle} />
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            <button type="button" onClick={() => setRows(rs => [...rs, blank('added')])}
                style={{ marginTop: 12, width: '100%', padding: '10px', borderRadius: 10, border: '1.5px dashed #2ab8a0', background: '#e6f7f4', color: '#1a8a78', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'Cairo' }}>
                + إضافة بروتوكول آخر (متزامن أو متتابع)
            </button>

            <div style={{ marginTop: 16 }}>
                <label style={labelStyle}>ملاحظات عامة</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{ ...inputStyle, resize: 'none' }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 20 }}>
                <button onClick={() => router.back()} style={{ padding: '10px 20px', borderRadius: 9, border: '1.5px solid #dde2ee', background: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#4a5580', fontFamily: 'Cairo' }}>إلغاء</button>
                <button onClick={handleSave} disabled={saving} style={{ padding: '10px 24px', background: '#1a8a78', color: '#fff', borderRadius: 9, border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', opacity: saving ? .6 : 1, fontFamily: 'Cairo' }}>
                    {saving ? 'جارٍ الحفظ...' : '✅ حفظ في سجل المريض'}
                </button>
            </div>
        </div>
    )
}

const miniBtn = {
    padding: '3px 10px', borderRadius: 6, border: '1px solid #dde2ee', background: '#f7f8fc',
    fontSize: 11, cursor: 'pointer', color: '#4a5580', fontFamily: 'Cairo',
}
