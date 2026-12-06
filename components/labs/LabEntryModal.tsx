'use client'
// components/labs/LabEntryModal.tsx
// نافذة إدخال نتائج التحاليل بالبحث: تكتب → تختار → يتضاف صف → تكمل بحث وإضافة في نفس النافذة.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useCustomTestTypes } from '@/lib/hooks/useCustomTestTypes'
import { DateInputHybrid } from '@/components/shared/DateInputHybrid'
import { PatientSearchSelect } from '@/components/shared/PatientSearchSelect'
import {
    LAB_PANELS, LAB_TESTS, LAB_CATEGORY_LABELS, PRESET_BUNDLES, SITE_SUGGESTIONS,
    evaluateRange, findLabTest, normalizeSearch,
    type LabCategory, type LabPanel, type LabTestDef,
} from '@/lib/constants/labCatalog'

type Row = {
    name: string
    category: LabCategory | string
    unit: string
    referenceRange: string
    options?: string[]
    value: string
    text: string
    is_abnormal: boolean
    is_critical: boolean
    abnormalTouched: boolean
}

type Option =
    | { kind: 'panel'; panel: LabPanel; remaining: number }
    | { kind: 'test'; test: LabTestDef }
    | { kind: 'new' }

type Props = {
    patients?: any[]
    presetPatientId?: string
    presetPatientName?: string
    primarySite?: string          // لو متوفر: بيظهر اقتراحات تحاليل مناسبة لنوع الورم
    saving?: boolean
    onClose: () => void
    onSave: (rows: any[]) => Promise<void> | void
}

const lc = (s: string) => s.toLowerCase()

function toRow(t: Pick<LabTestDef, 'name' | 'category' | 'unit' | 'referenceRange' | 'options'>): Row {
    return {
        name: t.name, category: t.category, unit: t.unit || '', referenceRange: t.referenceRange || '',
        options: t.options, value: '', text: '', is_abnormal: false, is_critical: false, abnormalTouched: false,
    }
}

export function LabEntryModal({ patients = [], presetPatientId, presetPatientName, primarySite, saving, onClose, onSave }: Props) {
    const { customTypes, addCustomType } = useCustomTestTypes('lab')
    const [patientId, setPatientId] = useState(presetPatientId || '')
    const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0])
    const [rows, setRows] = useState<Row[]>([])
    const [query, setQuery] = useState('')
    const [active, setActive] = useState(0)
    const [lastAdded, setLastAdded] = useState<LabTestDef | null>(null)
    const [error, setError] = useState('')
    const [localSaving, setLocalSaving] = useState(false)
    const [showNew, setShowNew] = useState(false)
    const [newForm, setNewForm] = useState({ name: '', category: 'other', unit: '', reference_range: '' })
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => { inputRef.current?.focus() }, [])

    // الكتالوج + التحاليل المخصصة اللي المستخدم ضافها قبل كده
    const catalog: LabTestDef[] = useMemo(() => {
        const custom: LabTestDef[] = (customTypes || []).map((t: any) => ({
            name: t.name, category: (t.category || 'other') as LabCategory,
            unit: t.unit || undefined, referenceRange: t.reference_range || undefined,
            panelKey: 'custom', panelLabel: 'تحاليل مضافة',
        }))
        const names = new Set(LAB_TESTS.map(t => lc(t.name)))
        return [...LAB_TESTS, ...custom.filter(c => !names.has(lc(c.name)))]
    }, [customTypes])

    const added = useMemo(() => new Set(rows.map(r => lc(r.name))), [rows])

    // ───────── البحث ─────────
    const options: Option[] = useMemo(() => {
        const q = normalizeSearch(query)
        if (!q) return []
        const tokens = q.split(' ')
        const out: Option[] = []

        LAB_PANELS.forEach(p => {
            const hay = normalizeSearch([p.label, ...(p.aliases || [])].join(' '))
            if (!tokens.every(k => hay.includes(k))) return
            const remaining = p.items.filter(i => !added.has(lc(i.name))).length
            if (remaining > 0) out.push({ kind: 'panel', panel: p, remaining })
        })
        const panelOpts = out.slice(0, 3)

        const tests = catalog
            .filter(t => !added.has(lc(t.name)))
            .map(t => {
                const hay = normalizeSearch([t.name, ...(t.aliases || []), t.panelLabel, LAB_CATEGORY_LABELS[t.category] || ''].join(' '))
                if (!tokens.every(k => hay.includes(k))) return null
                const n = normalizeSearch(t.name)
                const aliasHit = (t.aliases || []).some(a => normalizeSearch(a).startsWith(q))
                const score = n.startsWith(q) ? 0 : aliasHit ? 1 : n.includes(q) ? 2 : 3
                return { t, score }
            })
            .filter(Boolean) as { t: LabTestDef; score: number }[]
        tests.sort((a, b) => a.score - b.score || a.t.name.length - b.t.name.length)

        const final: Option[] = [...panelOpts, ...tests.slice(0, 10).map(x => ({ kind: 'test', test: x.t }) as Option)]
        const exact = catalog.some(t => normalizeSearch(t.name) === q)
        if (!exact) final.push({ kind: 'new' })
        return final
    }, [query, catalog, added])

    useEffect(() => { setActive(0) }, [query])

    // ───────── الإضافة ─────────
    function addTests(tests: LabTestDef[]) {
        setRows(prev => {
            const have = new Set(prev.map(r => lc(r.name)))
            const fresh = tests.filter(t => !have.has(lc(t.name))).map(toRow)
            return [...prev, ...fresh]
        })
        if (tests.length) setLastAdded(tests[tests.length - 1])
        setQuery('')
        setError('')
        requestAnimationFrame(() => inputRef.current?.focus())
    }

    function addByNames(names: string[]) {
        const defs = names.map(n => catalog.find(t => lc(t.name) === lc(n))).filter(Boolean) as LabTestDef[]
        addTests(defs)
    }

    function choose(opt: Option) {
        if (opt.kind === 'panel') {
            addTests(opt.panel.items.map(i => findLabTest(i.name)).filter(Boolean) as LabTestDef[])
        } else if (opt.kind === 'test') {
            addTests([opt.test])
        } else {
            setNewForm({ name: query.trim(), category: 'other', unit: '', reference_range: '' })
            setShowNew(true)
        }
    }

    function onKeyDown(e: React.KeyboardEvent) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, options.length - 1)) }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
        else if (e.key === 'Enter') { e.preventDefault(); if (options[active]) choose(options[active]) }
        else if (e.key === 'Escape') { setQuery('') }
    }

    async function saveNewTest() {
        const name = newForm.name.trim()
        if (!name) { setError('يرجى كتابة اسم التحليل'); return }
        try {
            await addCustomType({ name, category: newForm.category, unit: newForm.unit, reference_range: newForm.reference_range })
        } catch { /* حتى لو فشل الحفظ كتحليل مخصص، نضيفه للصف الحالي */ }
        addTests([{
            name, category: newForm.category as LabCategory,
            unit: newForm.unit || undefined, referenceRange: newForm.reference_range || undefined,
            panelKey: 'custom', panelLabel: 'تحاليل مضافة',
        }])
        setShowNew(false)
    }

    // ───────── تعديل الصفوف ─────────
    function patchRow(name: string, patch: Partial<Row>) {
        setRows(prev => prev.map(r => {
            if (r.name !== name) return r
            const next = { ...r, ...patch }
            // تلقائيًا: لو كتبت قيمة رقمية والمستخدم ماغيّرش "غير طبيعي" يدويًا → نحسبها من النطاق
            if (('value' in patch || 'referenceRange' in patch) && !next.abnormalTouched && next.value !== '') {
                const ev = evaluateRange(parseFloat(next.value), next.referenceRange)
                if (ev) next.is_abnormal = ev !== 'normal'
            }
            return next
        }))
    }
    const removeRow = (name: string) => setRows(prev => prev.filter(r => r.name !== name))

    // ───────── الاقتراحات ─────────
    const siteSuggestions = useMemo(() => {
        const names = primarySite ? SITE_SUGGESTIONS[primarySite] || [] : []
        return names.filter(n => !added.has(lc(n)) && findLabTest(n))
    }, [primarySite, added])

    const relatedSuggestions = useMemo(() => {
        if (!lastAdded) return []
        const panel = LAB_PANELS.find(p => p.key === lastAdded.panelKey)
        if (!panel) return []
        return panel.items.map(i => i.name).filter(n => !added.has(lc(n))).slice(0, 6)
    }, [lastAdded, added])

    // ───────── الحفظ ─────────
    async function handleSubmit() {
        if (!patientId) { setError('يرجى اختيار المريض'); return }
        if (rows.length === 0) { setError('أضف تحليلًا واحدًا على الأقل'); return }
        const empty = rows.filter(r => r.value === '' && !r.text.trim())
        if (empty.length) {
            setError(`في ${empty.length} تحليل بدون نتيجة: ${empty.slice(0, 3).map(r => r.name).join('، ')}${empty.length > 3 ? '…' : ''} — اكتب النتيجة أو احذفه`)
            return
        }
        const payload = rows.map(r => ({
            patient_id: patientId,
            test_category: r.category,
            test_name: r.name,
            result_value: r.value !== '' && !Number.isNaN(parseFloat(r.value)) ? parseFloat(r.value) : null,
            result_text: r.text.trim() || null,
            unit: r.unit.trim() || null,
            reference_range: r.referenceRange.trim() || null,
            is_abnormal: r.is_abnormal || r.is_critical,
            is_critical: r.is_critical,
            test_date: testDate,
        }))
        setError('')
        setLocalSaving(true)
        try { await onSave(payload) } catch (e: any) { setError(e?.message || 'حدث خطأ أثناء الحفظ') } finally { setLocalSaving(false) }
    }

    function requestClose() {
        if (rows.length > 0 && !window.confirm('فيه تحاليل لسه ماتحفظتش. تقفل النافذة؟')) return
        onClose()
    }

    const busy = saving || localSaving
    const inp: React.CSSProperties = { padding: '5px 8px', border: '1.5px solid #dde2ee', borderRadius: 6, fontSize: 11, outline: 'none', boxSizing: 'border-box', width: '100%' }
    const chip: React.CSSProperties = { fontSize: 11, padding: '4px 10px', borderRadius: 20, border: '1px solid #cfeee8', background: '#e6f7f4', color: '#1a8a78', fontWeight: 600, cursor: 'pointer', fontFamily: 'Cairo' }
    const bundleChip: React.CSSProperties = { ...chip, background: '#eef2ff', border: '1px solid #d6dcf5', color: '#3b4a99' }

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,58,.6)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}
            onClick={e => e.target === e.currentTarget && requestClose()}>
            <div style={{ background: '#fff', borderRadius: 18, width: 760, maxWidth: '96vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column', direction: 'rtl', fontFamily: 'Cairo' }}>
                {/* Header */}
                <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #eef0f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <p style={{ fontSize: 16, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>🧪 إضافة نتائج تحليل</p>
                        {presetPatientName && <p style={{ fontSize: 11, color: '#8e97b5', fontFamily: 'DM Mono', margin: '4px 0 0' }}>{presetPatientName}</p>}
                    </div>
                    <button onClick={requestClose} style={{ background: '#f7f8fc', border: '1px solid #dde2ee', borderRadius: 7, width: 30, height: 30, cursor: 'pointer', fontSize: 14, color: '#8e97b5' }}>✕</button>
                </div>

                {/* Body */}
                <div style={{ padding: '16px 24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {error && <div style={{ background: '#fde8e8', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#e53e3e' }}>{error}</div>}

                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                        {presetPatientId ? (
                            <div>
                                <label style={{ fontSize: 11, fontWeight: 600, color: '#4a5580', display: 'block', marginBottom: 5 }}>المريض</label>
                                <div style={{ padding: '8px 11px', border: '1.5px solid #e6f7f4', background: '#f0fdf4', borderRadius: 7, fontSize: 12, color: '#1a8a78', fontWeight: 700 }}>✓ {presetPatientName}</div>
                            </div>
                        ) : (
                            <div>
                                <label style={{ fontSize: 11, fontWeight: 600, color: '#4a5580', display: 'block', marginBottom: 5 }}>المريض *</label>
                                <PatientSearchSelect patients={patients} value={patientId} onChange={setPatientId} />
                            </div>
                        )}
                        <div>
                            <label style={{ fontSize: 11, fontWeight: 600, color: '#4a5580', display: 'block', marginBottom: 5 }}>تاريخ التحليل</label>
                            <DateInputHybrid value={testDate} onChange={setTestDate} className="hybrid-date-modal" />
                        </div>
                    </div>

                    {/* مربع البحث */}
                    <div style={{ background: '#f7f8fc', borderRadius: 10, padding: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '1.5px solid #1a8a78', borderRadius: 9, padding: '8px 12px' }}>
                            <span>🔍</span>
                            <input
                                ref={inputRef}
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                onKeyDown={onKeyDown}
                                placeholder="ابحث عن تحليل أو قسم كامل: Hgb، صورة دم، كرياتينين، CEA، HER2، فيروس سي..."
                                style={{ flex: 1, border: 'none', outline: 'none', fontSize: 13, fontFamily: 'Cairo' }}
                            />
                            {query && <button onClick={() => { setQuery(''); inputRef.current?.focus() }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8e97b5' }}>✕</button>}
                        </div>

                        {options.length > 0 && (
                            <div style={{ marginTop: 6, background: '#fff', border: '1.5px solid #dde2ee', borderRadius: 8, maxHeight: 260, overflowY: 'auto' }}>
                                {options.map((o, i) => (
                                    <div key={i}
                                        onMouseEnter={() => setActive(i)}
                                        onMouseDown={e => { e.preventDefault(); choose(o) }}
                                        style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #eef0f6', fontSize: 12, background: i === active ? '#f0fdf4' : '#fff', display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                                        {o.kind === 'panel' && (<>
                                            <span style={{ fontWeight: 700, color: '#3b4a99' }}>📋 إضافة القسم كامل: {o.panel.label}</span>
                                            <span style={{ fontSize: 10, color: '#8e97b5' }}>{o.remaining} تحليل</span>
                                        </>)}
                                        {o.kind === 'test' && (<>
                                            <span><b style={{ color: '#0b1f3a' }}>{o.test.name}</b>
                                                <span style={{ fontSize: 10, color: '#8e97b5', marginRight: 8 }}>{LAB_CATEGORY_LABELS[o.test.category] || ''}</span></span>
                                            {o.test.referenceRange && <span style={{ fontSize: 9, color: '#8e97b5', fontFamily: 'DM Mono', direction: 'ltr' }}>{o.test.referenceRange} {o.test.unit}</span>}
                                        </>)}
                                        {o.kind === 'new' && <span style={{ color: '#1a8a78', fontWeight: 700 }}>+ إضافة "{query.trim()}" كتحليل جديد غير موجود في القائمة</span>}
                                    </div>
                                ))}
                            </div>
                        )}
                        {query && options.length === 0 && <p style={{ fontSize: 11, color: '#8e97b5', margin: '8px 4px 0' }}>كل التحاليل المطابقة متضافة بالفعل.</p>}

                        {/* اقتراحات */}
                        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {relatedSuggestions.length > 0 && (
                                <div>
                                    <p style={{ fontSize: 10, fontWeight: 700, color: '#8e97b5', margin: '0 0 5px' }}>💡 تحاليل مرتبطة بـ {lastAdded?.name}</p>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {relatedSuggestions.map(n => <button key={n} onClick={() => addByNames([n])} style={chip}>+ {n}</button>)}
                                    </div>
                                </div>
                            )}
                            {siteSuggestions.length > 0 && (
                                <div>
                                    <p style={{ fontSize: 10, fontWeight: 700, color: '#8e97b5', margin: '0 0 5px' }}>🎯 مقترحة لـ {primarySite}</p>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {siteSuggestions.map(n => <button key={n} onClick={() => addByNames([n])} style={chip}>+ {n}</button>)}
                                    </div>
                                </div>
                            )}
                            <div>
                                <p style={{ fontSize: 10, fontWeight: 700, color: '#8e97b5', margin: '0 0 5px' }}>⚡ باقات سريعة</p>
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    {PRESET_BUNDLES.map(b => (
                                        <button key={b.key} onClick={() => addByNames(b.tests)} style={bundleChip}>{b.label}</button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* الصفوف المضافة */}
                    {rows.length === 0 ? (
                        <p style={{ textAlign: 'center', fontSize: 12, color: '#8e97b5', padding: '18px 0' }}>ابحث عن تحليل وأضفه — تقدر تضيف أي عدد في نفس النافذة.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {rows.map(r => {
                                const ev = r.value !== '' ? evaluateRange(parseFloat(r.value), r.referenceRange) : null
                                const listId = `opts-${r.name.replace(/\W/g, '_')}`
                                return (
                                    <div key={r.name} style={{ border: `1.5px solid ${r.is_critical ? '#f5b5b5' : '#dde2ee'}`, background: r.is_critical ? '#fef5f5' : '#fff', borderRadius: 10, padding: '8px 10px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                            <p style={{ fontSize: 12, fontWeight: 700, color: '#0b1f3a', margin: 0, flex: 1 }}>{r.name}
                                                <span style={{ fontSize: 9, fontWeight: 500, color: '#8e97b5', marginRight: 8 }}>{LAB_CATEGORY_LABELS[r.category as LabCategory] || ''}</span>
                                            </p>
                                            {ev === 'high' && <span style={{ fontSize: 10, fontWeight: 700, color: '#b45309' }}>↑ أعلى من الطبيعي</span>}
                                            {ev === 'low' && <span style={{ fontSize: 10, fontWeight: 700, color: '#b45309' }}>↓ أقل من الطبيعي</span>}
                                            {ev === 'normal' && <span style={{ fontSize: 10, fontWeight: 700, color: '#16a34a' }}>✓ طبيعي</span>}
                                            <button onClick={() => removeRow(r.name)} title="حذف" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontWeight: 700 }}>✕</button>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.3fr .8fr 1fr', gap: 6, alignItems: 'center' }}>
                                            <input type="number" step="any" value={r.value} onChange={e => patchRow(r.name, { value: e.target.value })}
                                                placeholder="القيمة الرقمية" style={{ ...inp, direction: 'ltr', fontFamily: 'DM Mono' }} />
                                            <>
                                                <input list={r.options ? listId : undefined} value={r.text} onChange={e => patchRow(r.name, { text: e.target.value })}
                                                    placeholder={r.options ? 'اختار أو اكتب النتيجة' : 'نتيجة نصية / ملاحظة'} style={{ ...inp, direction: 'ltr' }} />
                                                {r.options && <datalist id={listId}>{r.options.map(o => <option key={o} value={o} />)}</datalist>}
                                            </>
                                            <input value={r.unit} onChange={e => patchRow(r.name, { unit: e.target.value })} placeholder="الوحدة" style={{ ...inp, direction: 'ltr' }} />
                                            <input value={r.referenceRange} onChange={e => patchRow(r.name, { referenceRange: e.target.value })} placeholder="المعدل الطبيعي" style={{ ...inp, direction: 'ltr', fontFamily: 'DM Mono' }} />
                                        </div>
                                        <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
                                            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#b45309' }}>
                                                <input type="checkbox" checked={r.is_abnormal} onChange={e => patchRow(r.name, { is_abnormal: e.target.checked, abnormalTouched: true })} /> غير طبيعي
                                            </label>
                                            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#e53e3e' }}>
                                                <input type="checkbox" checked={r.is_critical} onChange={e => patchRow(r.name, { is_critical: e.target.checked })} /> حرج 🚨
                                            </label>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{ padding: '12px 24px', borderTop: '1px solid #eef0f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: '#8e97b5' }}>{rows.length > 0 ? `${rows.length} تحليل سيتم حفظه` : ''}</span>
                    <div style={{ display: 'flex', gap: 9 }}>
                        <button onClick={requestClose} style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid #dde2ee', background: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#4a5580' }}>إلغاء</button>
                        <button onClick={handleSubmit} disabled={busy || rows.length === 0} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1a8a78', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', opacity: (busy || rows.length === 0) ? .6 : 1 }}>
                            {busy ? 'جارٍ الحفظ...' : `حفظ كل النتائج (${rows.length})`}
                        </button>
                    </div>
                </div>

                {/* تحليل جديد */}
                {showNew && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,58,.7)', zIndex: 210, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        onClick={e => e.target === e.currentTarget && setShowNew(false)}>
                        <div style={{ background: '#fff', borderRadius: 14, width: 380, padding: 20, direction: 'rtl', fontFamily: 'Cairo' }}>
                            <p style={{ fontSize: 14, fontWeight: 700, color: '#0b1f3a', margin: '0 0 14px' }}>➕ إضافة تحليل جديد</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <input value={newForm.name} onChange={e => setNewForm(f => ({ ...f, name: e.target.value }))} placeholder="اسم التحليل *" style={{ ...inp, padding: '8px 10px', fontSize: 12 }} />
                                <select value={newForm.category} onChange={e => setNewForm(f => ({ ...f, category: e.target.value }))} style={{ ...inp, padding: '8px 10px', fontSize: 12, fontFamily: 'Cairo' }}>
                                    {Object.entries(LAB_CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                                </select>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                    <input value={newForm.unit} onChange={e => setNewForm(f => ({ ...f, unit: e.target.value }))} placeholder="الوحدة (mg/dL)" style={{ ...inp, padding: '8px 10px', fontSize: 12, direction: 'ltr' }} />
                                    <input value={newForm.reference_range} onChange={e => setNewForm(f => ({ ...f, reference_range: e.target.value }))} placeholder="المعدل (0-100)" style={{ ...inp, padding: '8px 10px', fontSize: 12, direction: 'ltr' }} />
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
                                <button onClick={() => setShowNew(false)} style={{ padding: '7px 14px', borderRadius: 7, border: '1.5px solid #dde2ee', background: '#fff', fontSize: 11, fontWeight: 600, cursor: 'pointer', color: '#4a5580' }}>إلغاء</button>
                                <button onClick={saveNewTest} style={{ padding: '7px 16px', borderRadius: 7, border: 'none', background: '#1a8a78', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>إضافة</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

