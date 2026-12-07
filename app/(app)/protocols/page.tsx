'use client'
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { SearchableSelect } from '@/components/shared/SearchableSelect'
import { PRIMARY_SITES } from '@/lib/constants/medicalLists'

// ⚠️ الأدوار المسموح لها بتعديل المكتبة (لازم تتطابق مع RLS في Supabase)
const EDIT_ROLES = ['doctor', 'admin']

const FREQUENCY_TO_DAYS: Record<string, number> = { daily: 1, weekly: 7, q2w: 14, q3w: 21, q4w: 28, monthly: 30 }
const ROUTES = ['IV', 'PO', 'SC', 'IM', 'IT', 'topical', 'inhalation']

const classColor: Record<string, { bg: string; color: string }> = {
  chemotherapy: { bg: '#fff3cd', color: '#b45309' },
  immunotherapy: { bg: '#eff6ff', color: '#1e40af' },
  targeted: { bg: '#faf5ff', color: '#9333ea' },
  hormonal: { bg: '#fdf2f8', color: '#be185d' },
  combined: { bg: '#e6f7f4', color: '#1a8a78' },
}

const emptyForm = {
  name: '', full_name: '', cancer_type: [] as string[],
  cycle_frequency: 'q3w', standard_cycles: '', cycle_length_days: '21',
  regimen_class: 'chemotherapy', requires_gcsf: false, requires_premedication: false,
  premedication_details: '', nccn_category: '',
  is_platinum_based: false, is_anthracycline_based: false,
}
const emptyDrug = {
  drug_name: '', drug_class: '', dose_basis: 'mg_m2' as 'mg_m2' | 'flat' | 'auc', dose_value: '',
  max_dose_mg: '', route: 'IV', day_number: '1', infusion_duration_min: '', sequence_order: '1',
  renal_adjustment_required: false, hepatic_adjustment_required: false, dose_modification_notes: '',
}

const inputStyle = { width: '100%', padding: '8px 11px', border: '1.5px solid #dde2ee', borderRadius: 7, fontSize: 12, outline: 'none', direction: 'ltr' as const, boxSizing: 'border-box' as const }
const labelStyle = { fontSize: 11, fontWeight: 600 as const, color: '#4a5580', display: 'block' as const, marginBottom: 5 }

// "1, 8, 15" → [1,8,15] — أو null لو فيه قيمة غلط
function parseDays(s: string): number[] | null {
  const parts = s.split(',').map(x => x.trim()).filter(Boolean)
  if (!parts.length) return null
  const nums = parts.map(Number)
  if (nums.some(n => !Number.isInteger(n) || n < 1)) return null
  return Array.from(new Set(nums)).sort((a, b) => a - b)
}

export default function ProtocolsPage() {
  const supabase = useMemo(() => createClient(), [])
  const [regimens, setRegimens] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [drugs, setDrugs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [canEdit, setCanEdit] = useState(false)

  const [search, setSearch] = useState('')
  const [activeOnly, setActiveOnly] = useState(false)

  // نموذج البروتوكول (إنشاء/تعديل)
  const [showRegimen, setShowRegimen] = useState(false)
  const [editingRegimenId, setEditingRegimenId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  // نموذج الدواء (إنشاء/تعديل)
  const [showDrug, setShowDrug] = useState(false)
  const [editingDrugId, setEditingDrugId] = useState<string | null>(null)
  const [drugForm, setDrugForm] = useState(emptyDrug)

  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState('')

  useEffect(() => {
    loadRegimens()
      ; (async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
        setCanEdit(EDIT_ROLES.includes(data?.role))
      })()
  }, [])

  async function loadRegimens() {
    const { data, error } = await supabase.from('chemo_regimens').select('*').order('name')
    if (error) setPageError(`تعذر تحميل البروتوكولات: ${error.message}`)
    setRegimens(data || [])
    setLoading(false)
  }

  async function loadDrugs(regimenId: string) {
    const { data, error } = await supabase.from('regimen_drugs').select('*').eq('regimen_id', regimenId).order('sequence_order')
    if (error) setPageError(`تعذر تحميل الأدوية: ${error.message}`)
    setDrugs(data || [])
  }

  async function handleSelect(r: any) {
    setSelected(r); setPageError('')
    await loadDrugs(r.id)
  }

  // ───────── البروتوكول ─────────
  function openNewRegimen() {
    setEditingRegimenId(null); setForm(emptyForm); setModalError(''); setShowRegimen(true)
  }
  function openEditRegimen(r: any) {
    setEditingRegimenId(r.id); setModalError('')
    setForm({
      name: r.name || '', full_name: r.full_name || '', cancer_type: r.cancer_type || [],
      cycle_frequency: r.cycle_frequency || 'q3w',
      standard_cycles: r.standard_cycles != null ? String(r.standard_cycles) : '',
      cycle_length_days: String(r.cycle_length_days ?? 21),
      regimen_class: r.regimen_class || 'chemotherapy',
      requires_gcsf: !!r.requires_gcsf, requires_premedication: !!r.requires_premedication,
      premedication_details: r.premedication_details || '', nccn_category: r.nccn_category || '',
      is_platinum_based: !!r.is_platinum_based, is_anthracycline_based: !!r.is_anthracycline_based,
    })
    setShowRegimen(true)
  }

  function validateRegimen(): string {
    const name = form.name.trim()
    if (!name) return 'Protocol name is required'
    if (regimens.some(r => r.id !== editingRegimenId && r.name.trim().toLowerCase() === name.toLowerCase()))
      return `A protocol named "${name}" already exists`
    const len = parseInt(form.cycle_length_days)
    if (!len || len < 1) return 'Cycle length must be at least 1 day'
    if (form.standard_cycles && parseInt(form.standard_cycles) < 1) return 'Standard cycles must be at least 1'
    if (form.requires_premedication && !form.premedication_details.trim()) return 'Enter the pre-medication details'
    return ''
  }

  async function handleSaveRegimen() {
    const msg = validateRegimen()
    if (msg) { setModalError(msg); return }
    setSaving(true); setModalError('')
    const payload = {
      name: form.name.trim(),
      full_name: form.full_name.trim() || null,
      cancer_type: form.cancer_type,
      cycle_frequency: form.cycle_frequency,
      standard_cycles: form.standard_cycles ? parseInt(form.standard_cycles) : null,
      cycle_length_days: parseInt(form.cycle_length_days),
      regimen_class: form.regimen_class,
      requires_gcsf: form.requires_gcsf,
      requires_premedication: form.requires_premedication,
      premedication_details: form.requires_premedication ? form.premedication_details.trim() : null,
      nccn_category: form.nccn_category.trim() || null,
      is_platinum_based: form.is_platinum_based,
      is_anthracycline_based: form.is_anthracycline_based,
    }
    const res = editingRegimenId
      ? await supabase.from('chemo_regimens').update(payload).eq('id', editingRegimenId).select().single()
      : await supabase.from('chemo_regimens').insert({ ...payload, is_active: true }).select().single()
    setSaving(false)
    if (res.error) { setModalError(res.error.message); return }
    const row = res.data
    setRegimens(prev => (editingRegimenId ? prev.map(x => x.id === row.id ? row : x) : [...prev, row])
      .sort((a, b) => a.name.localeCompare(b.name)))
    if (editingRegimenId && selected?.id === row.id) setSelected(row)
    setShowRegimen(false)
  }

  async function toggleActive(r: any) {
    const { error } = await supabase.from('chemo_regimens').update({ is_active: !r.is_active }).eq('id', r.id)
    if (error) { setPageError(error.message); return }
    setRegimens(prev => prev.map(x => x.id === r.id ? { ...x, is_active: !x.is_active } : x))
    if (selected?.id === r.id) setSelected({ ...r, is_active: !r.is_active })
  }

  // ───────── الدواء ─────────
  function openNewDrug() {
    setEditingDrugId(null); setModalError('')
    setDrugForm({ ...emptyDrug, sequence_order: String(drugs.length + 1) })
    setShowDrug(true)
  }
  function openEditDrug(d: any) {
    setEditingDrugId(d.id); setModalError('')
    const basis = d.dose_auc ? 'auc' : d.dose_mg_flat ? 'flat' : 'mg_m2'
    setDrugForm({
      drug_name: d.drug_name || '', drug_class: d.drug_class || '', dose_basis: basis,
      dose_value: String(d.dose_auc ?? d.dose_mg_flat ?? d.dose_mg_m2 ?? ''),
      max_dose_mg: d.max_dose_mg != null ? String(d.max_dose_mg) : '',
      route: d.route || 'IV', day_number: (d.day_number || [1]).join(', '),
      infusion_duration_min: d.infusion_duration_min != null ? String(d.infusion_duration_min) : '',
      sequence_order: String(d.sequence_order ?? 1),
      renal_adjustment_required: !!d.renal_adjustment_required,
      hepatic_adjustment_required: !!d.hepatic_adjustment_required,
      dose_modification_notes: d.dose_modification_notes || '',
    })
    setShowDrug(true)
  }

  function validateDrug(): string {
    if (!drugForm.drug_name.trim()) return 'Drug name is required'
    const dose = parseFloat(drugForm.dose_value)
    if (!dose || dose <= 0) return 'Enter a dose greater than 0'
    if (drugForm.max_dose_mg && parseFloat(drugForm.max_dose_mg) <= 0) return 'Max dose must be greater than 0'
    const days = parseDays(drugForm.day_number)
    if (!days) return 'Day numbers must be positive whole numbers, e.g. 1 or 1,8,15'
    if (selected && days.some(d => d > selected.cycle_length_days))
      return `Day numbers cannot exceed the cycle length (${selected.cycle_length_days} days)`
    if (drugForm.infusion_duration_min && parseInt(drugForm.infusion_duration_min) < 1) return 'Infusion duration is invalid'
    return ''
  }

  async function handleSaveDrug() {
    if (!selected) return
    const msg = validateDrug()
    if (msg) { setModalError(msg); return }
    setSaving(true); setModalError('')
    const v = parseFloat(drugForm.dose_value)
    const payload = {
      regimen_id: selected.id,
      drug_name: drugForm.drug_name.trim(),
      drug_class: drugForm.drug_class.trim() || null,
      // أساس واحد فقط للجرعة، والباقي بيتصفّر
      dose_mg_m2: drugForm.dose_basis === 'mg_m2' ? v : null,
      dose_mg_flat: drugForm.dose_basis === 'flat' ? v : null,
      dose_auc: drugForm.dose_basis === 'auc' ? v : null,
      dose_unit: drugForm.dose_basis === 'mg_m2' ? 'mg/m2' : drugForm.dose_basis === 'flat' ? 'mg' : 'AUC',
      max_dose_mg: drugForm.max_dose_mg ? parseFloat(drugForm.max_dose_mg) : null,
      route: drugForm.route,
      day_number: parseDays(drugForm.day_number),
      infusion_duration_min: drugForm.infusion_duration_min ? parseInt(drugForm.infusion_duration_min) : null,
      sequence_order: parseInt(drugForm.sequence_order) || 1,
      renal_adjustment_required: drugForm.renal_adjustment_required,
      hepatic_adjustment_required: drugForm.hepatic_adjustment_required,
      dose_modification_notes: drugForm.dose_modification_notes.trim() || null,
    }
    const res = editingDrugId
      ? await supabase.from('regimen_drugs').update(payload).eq('id', editingDrugId).select().single()
      : await supabase.from('regimen_drugs').insert(payload).select().single()
    setSaving(false)
    if (res.error) { setModalError(res.error.message); return }
    setDrugs(prev => (editingDrugId ? prev.map(x => x.id === res.data.id ? res.data : x) : [...prev, res.data])
      .sort((a, b) => a.sequence_order - b.sequence_order))
    setShowDrug(false)
  }

  async function handleDeleteDrug(d: any) {
    if (!window.confirm(`حذف ${d.drug_name} من بروتوكول ${selected?.name}؟`)) return
    const { error } = await supabase.from('regimen_drugs').delete().eq('id', d.id)
    if (error) { setPageError(error.message); return }
    setDrugs(prev => prev.filter(x => x.id !== d.id))
  }

  const visible = regimens.filter(r => {
    if (activeOnly && !r.is_active) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return r.name.toLowerCase().includes(q) || (r.full_name || '').toLowerCase().includes(q)
      || (r.cancer_type || []).some((c: string) => c.toLowerCase().includes(q))
  })

  const doseText = (d: any) => {
    const base = d.dose_auc ? `AUC ${d.dose_auc}` : d.dose_mg_m2 ? `${d.dose_mg_m2} mg/m²` : d.dose_mg_flat ? `${d.dose_mg_flat} mg flat` : '—'
    return d.max_dose_mg ? `${base} (max ${d.max_dose_mg} mg)` : base
  }

  return (
    <div style={{ padding: 32, fontFamily: 'Cairo, sans-serif', direction: 'rtl', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>Chemo Protocols</h1>
          <p style={{ fontSize: 11, color: '#8e97b5', fontFamily: 'DM Mono', margin: '4px 0 0' }}>
            {regimens.length} protocols · {regimens.filter(r => r.is_active).length} active
          </p>
        </div>
        {canEdit && (
          <button onClick={openNewRegimen} style={{ padding: '9px 20px', background: '#1a8a78', color: '#fff', borderRadius: 8, border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            + New Protocol
          </button>
        )}
      </div>

      {pageError && <div style={{ background: '#fde8e8', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 12, color: '#e53e3e' }}>{pageError}</div>}
      {!canEdit && !loading && (
        <div style={{ background: '#f7f8fc', border: '1px solid #dde2ee', borderRadius: 8, padding: '8px 14px', marginBottom: 14, fontSize: 11, color: '#8e97b5' }}>
          عرض فقط — التعديل متاح للأطباء والمشرفين.
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 16 }}>
        {/* القائمة */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or cancer type..."
            style={{ ...inputStyle, background: '#fff' }} />
          <label style={{ fontSize: 11, color: '#4a5580', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={activeOnly} onChange={e => setActiveOnly(e.target.checked)} /> Active only
          </label>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#8e97b5' }}>Loading...</div>
          ) : visible.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#8e97b5' }}><div style={{ fontSize: 32, marginBottom: 8 }}>💊</div><p>No protocols found</p></div>
          ) : visible.map(r => {
            const cfg = classColor[r.regimen_class] || classColor.chemotherapy
            return (
              <div key={r.id} onClick={() => handleSelect(r)} style={{
                background: selected?.id === r.id ? '#e6f7f4' : '#fff',
                border: `1.5px solid ${selected?.id === r.id ? '#2ab8a0' : '#dde2ee'}`,
                borderRadius: 10, padding: '12px 14px', cursor: 'pointer', opacity: r.is_active ? 1 : 0.5,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>{r.name}</p>
                  <span style={{ fontSize: 9, padding: '2px 7px', borderRadius: 20, background: cfg.bg, color: cfg.color, fontFamily: 'DM Mono', fontWeight: 600 }}>{r.regimen_class}</span>
                </div>
                <p style={{ fontSize: 10, color: '#8e97b5', margin: '3px 0 0', fontFamily: 'DM Mono' }}>
                  {r.cycle_frequency} · {r.standard_cycles ? `${r.standard_cycles} cycles` : 'ongoing'}
                </p>
                {r.cancer_type?.length > 0 && <p style={{ fontSize: 10, color: '#4a5580', margin: '4px 0 0' }}>{r.cancer_type.join(', ')}</p>}
              </div>
            )
          })}
        </div>

        {/* التفاصيل */}
        {selected ? (
          <div style={{ background: '#fff', border: '1.5px solid #dde2ee', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(135deg, #0b1f3a, #1e4580)', padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff', margin: 0 }}>{selected.name}</h2>
                  {selected.full_name && <p style={{ fontSize: 11, color: 'rgba(255,255,255,.6)', margin: '4px 0 0' }}>{selected.full_name}</p>}
                </div>
                {canEdit && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => openEditRegimen(selected)} style={headerBtn}>Edit</button>
                    <button onClick={() => toggleActive(selected)} style={headerBtn}>{selected.is_active ? 'Deactivate' : 'Activate'}</button>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 16, marginTop: 12, flexWrap: 'wrap' }}>
                {[
                  { label: 'FREQUENCY', value: selected.cycle_frequency },
                  { label: 'CYCLES', value: selected.standard_cycles || 'Ongoing' },
                  { label: 'CYCLE LENGTH', value: `${selected.cycle_length_days} days` },
                  { label: 'NCCN', value: selected.nccn_category || '—' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p style={{ fontSize: 9, color: 'rgba(255,255,255,.45)', fontFamily: 'DM Mono', margin: 0 }}>{label}</p>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#2ab8a0', margin: 0, fontFamily: 'DM Mono' }}>{value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ padding: '14px 24px', borderBottom: '1px solid #eef0f6', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {selected.requires_gcsf && <Tag bg="#fde8e8" color="#e53e3e">G-CSF Required</Tag>}
              {selected.requires_premedication && <Tag bg="#fff3cd" color="#b45309">Pre-medication Required</Tag>}
              {selected.is_platinum_based && <Tag bg="#eff6ff" color="#1e40af">Platinum-based</Tag>}
              {selected.is_anthracycline_based && <Tag bg="#fdf2f8" color="#be185d">Anthracycline-based</Tag>}
              {selected.cancer_type?.map((c: string) => <Tag key={c} bg="#f7f8fc" color="#4a5580" border>{c}</Tag>)}
            </div>
            {selected.premedication_details && (
              <div style={{ padding: '10px 24px', borderBottom: '1px solid #eef0f6', background: '#fff3cd' }}>
                <p style={{ fontSize: 11, color: '#b45309', margin: 0 }}>Pre-med: {selected.premedication_details}</p>
              </div>
            )}

            <div style={{ padding: '16px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>Drugs ({drugs.length})</p>
                {canEdit && (
                  <button onClick={openNewDrug} style={{ padding: '5px 12px', borderRadius: 6, border: '1.5px solid #2ab8a0', background: '#e6f7f4', color: '#1a8a78', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>+ Add Drug</button>
                )}
              </div>
              {drugs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#8e97b5' }}><p>No drugs added yet</p></div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#f7f8fc', borderBottom: '1.5px solid #dde2ee' }}>
                      {['#', 'Drug', 'Class', 'Dose', 'Route', 'Days', 'Duration', ''].map(h => (
                        <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontSize: 9, fontFamily: 'DM Mono', color: '#8e97b5', letterSpacing: '.06em', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {drugs.map(d => (
                      <tr key={d.id} style={{ borderBottom: '1px solid #eef0f6' }}>
                        <td style={{ padding: 10, fontFamily: 'DM Mono', color: '#8e97b5' }}>{d.sequence_order}</td>
                        <td style={{ padding: 10, fontWeight: 700, color: '#0b1f3a' }}>
                          {d.drug_name}
                          {(d.renal_adjustment_required || d.hepatic_adjustment_required) && (
                            <span title="Dose adjustment may be required" style={{ marginInlineStart: 6, fontSize: 9, color: '#b45309' }}>
                              ⚠ {d.renal_adjustment_required ? 'renal ' : ''}{d.hepatic_adjustment_required ? 'hepatic' : ''}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: 10, color: '#4a5580', fontSize: 11 }}>{d.drug_class || '—'}</td>
                        <td style={{ padding: 10, fontFamily: 'DM Mono', fontWeight: 700, color: '#1a8a78' }}>{doseText(d)}</td>
                        <td style={{ padding: 10, fontFamily: 'DM Mono', color: '#4a5580' }}>{d.route}</td>
                        <td style={{ padding: 10, fontFamily: 'DM Mono', color: '#4a5580' }}>D{d.day_number?.join(',')}</td>
                        <td style={{ padding: 10, fontFamily: 'DM Mono', color: '#8e97b5' }}>{d.infusion_duration_min ? `${d.infusion_duration_min} min` : 'bolus'}</td>
                        <td style={{ padding: 10, whiteSpace: 'nowrap' }}>
                          {canEdit && (<>
                            <button onClick={() => openEditDrug(d)} style={rowBtn}>Edit</button>
                            <button onClick={() => handleDeleteDrug(d)} style={{ ...rowBtn, color: '#e53e3e' }}>Delete</button>
                          </>)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ) : (
          <div style={{ background: '#fff', border: '1.5px solid #dde2ee', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
            <div style={{ textAlign: 'center', color: '#8e97b5' }}><div style={{ fontSize: 40, marginBottom: 12 }}>💊</div><p>Select a protocol to view details</p></div>
          </div>
        )}
      </div>

      {/* Protocol modal */}
      {showRegimen && (
        <Modal title={editingRegimenId ? 'Edit Protocol' : 'New Protocol'} width={560} onClose={() => setShowRegimen(false)}
          footer={<Footer saving={saving} onCancel={() => setShowRegimen(false)} onSave={handleSaveRegimen} label={editingRegimenId ? 'Save Changes' : 'Save Protocol'} />}>
          {modalError && <ErrorBox>{modalError}</ErrorBox>}
          {editingRegimenId && (
            <div style={{ background: '#fff3cd', borderRadius: 8, padding: '8px 12px', fontSize: 11, color: '#b45309' }}>
              ⚠️ التعديل بيأثر على الجلسات المجدولة اللي بتتحسب من المكتبة. سجلات المرضى اللي اتسجلت من شاشة التسجيل الجديدة محفوظة بنسخة وقت التسجيل.
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Protocol Name *"><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. R-CHOP" style={{ ...inputStyle, fontFamily: 'DM Mono' }} /></Field>
            <Field label="Class">
              <select value={form.regimen_class} onChange={e => setForm(f => ({ ...f, regimen_class: e.target.value }))} style={inputStyle}>
                {Object.keys(classColor).map(c => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Full Name"><input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="e.g. Rituximab + Cyclophosphamide + ..." style={inputStyle} /></Field>

          <Field label="Cancer Types">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: form.cancer_type.length ? 8 : 0 }}>
              {form.cancer_type.map(c => (
                <span key={c} style={{ fontSize: 11, padding: '3px 6px 3px 10px', borderRadius: 20, background: '#e6f7f4', color: '#1a8a78', display: 'inline-flex', gap: 6, alignItems: 'center', direction: 'ltr' }}>
                  {c}
                  <button type="button" onClick={() => setForm(f => ({ ...f, cancer_type: f.cancer_type.filter(x => x !== c) }))}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#1a8a78', fontSize: 12, padding: 0 }}>✕</button>
                </span>
              ))}
            </div>
            <SearchableSelect
              value=""
              onChange={v => v && setForm(f => f.cancer_type.includes(v) ? f : ({ ...f, cancer_type: [...f.cancer_type, v] }))}
              options={PRIMARY_SITES}
              placeholder="Search primary site..."
            />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Field label="Frequency">
              <select value={form.cycle_frequency} onChange={e => setForm(f => ({
                ...f, cycle_frequency: e.target.value,
                cycle_length_days: String(FREQUENCY_TO_DAYS[e.target.value] ?? f.cycle_length_days),
              }))} style={inputStyle}>
                {Object.keys(FREQUENCY_TO_DAYS).map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
            <Field label="Standard Cycles"><input type="number" min={1} value={form.standard_cycles} onChange={e => setForm(f => ({ ...f, standard_cycles: e.target.value }))} placeholder="blank = ongoing" style={inputStyle} /></Field>
            <Field label="Cycle Length (days)"><input type="number" min={1} value={form.cycle_length_days} onChange={e => setForm(f => ({ ...f, cycle_length_days: e.target.value }))} style={inputStyle} /></Field>
          </div>
          <Field label="NCCN Category"><input value={form.nccn_category} onChange={e => setForm(f => ({ ...f, nccn_category: e.target.value }))} placeholder="e.g. Category 1" style={inputStyle} /></Field>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Check label="G-CSF Required" checked={form.requires_gcsf} onChange={v => setForm(f => ({ ...f, requires_gcsf: v }))} />
            <Check label="Pre-medication Required" checked={form.requires_premedication} onChange={v => setForm(f => ({ ...f, requires_premedication: v }))} />
            <Check label="Platinum-based" checked={form.is_platinum_based} onChange={v => setForm(f => ({ ...f, is_platinum_based: v }))} />
            <Check label="Anthracycline-based" checked={form.is_anthracycline_based} onChange={v => setForm(f => ({ ...f, is_anthracycline_based: v }))} />
          </div>
          {form.requires_premedication && (
            <Field label="Pre-medication Details *"><input value={form.premedication_details} onChange={e => setForm(f => ({ ...f, premedication_details: e.target.value }))} placeholder="e.g. Ondansetron 8mg IV + Dexamethasone 8mg IV" style={inputStyle} /></Field>
          )}
        </Modal>
      )}

      {/* Drug modal */}
      {showDrug && (
        <Modal title={editingDrugId ? `Edit Drug · ${selected?.name}` : `Add Drug to ${selected?.name}`} width={540} onClose={() => setShowDrug(false)}
          footer={<Footer saving={saving} onCancel={() => setShowDrug(false)} onSave={handleSaveDrug} label={editingDrugId ? 'Save Changes' : 'Add Drug'} />}>
          {modalError && <ErrorBox>{modalError}</ErrorBox>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Drug Name *"><input value={drugForm.drug_name} onChange={e => setDrugForm(f => ({ ...f, drug_name: e.target.value }))} placeholder="e.g. Doxorubicin" style={inputStyle} /></Field>
            <Field label="Drug Class"><input value={drugForm.drug_class} onChange={e => setDrugForm(f => ({ ...f, drug_class: e.target.value }))} placeholder="e.g. Anthracycline" style={inputStyle} /></Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Field label="Dose basis">
              <select value={drugForm.dose_basis} onChange={e => setDrugForm(f => ({ ...f, dose_basis: e.target.value as any }))} style={inputStyle}>
                <option value="mg_m2">mg/m² (BSA)</option>
                <option value="flat">Flat dose (mg)</option>
                <option value="auc">AUC (Carboplatin)</option>
              </select>
            </Field>
            <Field label={drugForm.dose_basis === 'mg_m2' ? 'Dose (mg/m²) *' : drugForm.dose_basis === 'flat' ? 'Dose (mg) *' : 'Target AUC *'}>
              <input type="number" step="any" min={0} value={drugForm.dose_value} onChange={e => setDrugForm(f => ({ ...f, dose_value: e.target.value }))} style={inputStyle} />
            </Field>
            <Field label="Max dose cap (mg)"><input type="number" step="any" min={0} value={drugForm.max_dose_mg} onChange={e => setDrugForm(f => ({ ...f, max_dose_mg: e.target.value }))} placeholder="optional" style={inputStyle} /></Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
            <Field label="Route">
              <select value={drugForm.route} onChange={e => setDrugForm(f => ({ ...f, route: e.target.value }))} style={inputStyle}>
                {ROUTES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Days"><input value={drugForm.day_number} onChange={e => setDrugForm(f => ({ ...f, day_number: e.target.value }))} placeholder="1 or 1,8,15" style={inputStyle} /></Field>
            <Field label="Duration (min)"><input type="number" min={1} value={drugForm.infusion_duration_min} onChange={e => setDrugForm(f => ({ ...f, infusion_duration_min: e.target.value }))} style={inputStyle} /></Field>
            <Field label="Order"><input type="number" min={1} value={drugForm.sequence_order} onChange={e => setDrugForm(f => ({ ...f, sequence_order: e.target.value }))} style={inputStyle} /></Field>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <Check label="Renal adjustment" checked={drugForm.renal_adjustment_required} onChange={v => setDrugForm(f => ({ ...f, renal_adjustment_required: v }))} />
            <Check label="Hepatic adjustment" checked={drugForm.hepatic_adjustment_required} onChange={v => setDrugForm(f => ({ ...f, hepatic_adjustment_required: v }))} />
          </div>
          <Field label="Dose modification notes"><input value={drugForm.dose_modification_notes} onChange={e => setDrugForm(f => ({ ...f, dose_modification_notes: e.target.value }))} style={inputStyle} /></Field>
        </Modal>
      )}
    </div>
  )
}

// ───────── مكوّنات صغيرة ─────────
const headerBtn = { padding: '5px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,.3)', background: 'rgba(255,255,255,.1)', color: '#fff', fontSize: 11, fontWeight: 600, cursor: 'pointer' }
const rowBtn = { padding: '2px 8px', marginInlineEnd: 4, borderRadius: 5, border: '1px solid #dde2ee', background: '#fff', fontSize: 10, color: '#4a5580', cursor: 'pointer' }

function Tag({ children, bg, color, border }: any) {
  return <span style={{ fontSize: 10, padding: '3px 10px', borderRadius: 20, background: bg, color, fontWeight: 600, border: border ? '1px solid #dde2ee' : 'none' }}>{children}</span>
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label style={labelStyle}>{label}</label>{children}</div>
}
function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer' }}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />{label}
    </label>
  )
}
function ErrorBox({ children }: { children: React.ReactNode }) {
  return <div style={{ background: '#fde8e8', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#e53e3e' }}>{children}</div>
}
function Modal({ title, width, onClose, footer, children }: { title: string; width: number; onClose: () => void; footer: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,58,.6)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: '#fff', borderRadius: 18, width, maxHeight: '90vh', overflowY: 'auto', direction: 'rtl', fontFamily: 'Cairo' }}>
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #eef0f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: '#0b1f3a', margin: 0 }}>{title}</p>
          <button onClick={onClose} style={{ background: '#f7f8fc', border: '1px solid #dde2ee', borderRadius: 7, width: 30, height: 30, cursor: 'pointer', fontSize: 14, color: '#8e97b5' }}>✕</button>
        </div>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
        <div style={{ padding: '14px 24px', borderTop: '1px solid #eef0f6' }}>{footer}</div>
      </div>
    </div>
  )
}
function Footer({ saving, onCancel, onSave, label }: { saving: boolean; onCancel: () => void; onSave: () => void; label: string }) {
  return (
    <div style={{ display: 'flex', gap: 9, justifyContent: 'flex-end' }}>
      <button onClick={onCancel} style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid #dde2ee', background: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#4a5580' }}>Cancel</button>
      <button onClick={onSave} disabled={saving} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1a8a78', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', opacity: saving ? .6 : 1 }}>
        {saving ? 'Saving...' : label}
      </button>
    </div>
  )
}
