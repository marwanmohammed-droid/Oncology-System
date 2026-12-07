'use client'
import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export type CompStatus = 'planned' | 'ongoing' | 'completed' | 'discontinued'
export type LinkType = 'concurrent' | 'sequential'
export type CompRole = 'primary' | 'added' | 'targeted' | 'maintenance'
export type StopReason = 'toxicity' | 'progression' | 'patient_choice' | 'death' | 'other'

export const STATUS_LABELS: Record<CompStatus, string> = {
    planned: 'مخطط', ongoing: 'مستمر', completed: 'منتهي (مكتمل)', discontinued: 'متوقف',
}
export const ROLE_LABELS: Record<CompRole, string> = {
    primary: 'أساسي', added: 'مضاف', targeted: 'موجّه', maintenance: 'صيانة',
}
export const STOP_REASON_LABELS: Record<StopReason, string> = {
    toxicity: 'سمية / آثار جانبية', progression: 'تقدم المرض', patient_choice: 'رغبة المريض',
    death: 'وفاة', other: 'أخرى',
}

export interface ComponentInput {
    sequence_order: number
    link_to_previous: LinkType | null
    regimen_id: string | null
    protocol_name: string
    role: CompRole
    status: CompStatus
    start_date: string | null
    end_date: string | null
    planned_cycles: number | null
    completed_cycles: number | null
    stop_reason: StopReason | null
    stop_reason_notes: string | null
    notes: string | null
}

export interface ProtocolComponent extends ComponentInput {
    id: string
    protocol_id: string
    patient_id: string
    regimen_snapshot: any | null
}

export interface PatientProtocol {
    id: string
    patient_id: string
    diagnosis_id: string | null
    title: string
    intent: string | null
    line_of_therapy: string | null
    status: CompStatus
    start_date: string | null
    end_date: string | null
    oncologist_id: string | null
    notes: string | null
    archived_at: string | null
    created_at: string
    components?: ProtocolComponent[]
}

export interface CreateProtocolInput {
    patient_id: string
    diagnosis_id?: string | null
    intent?: string
    line_of_therapy?: string
    oncologist_id?: string | null
    notes?: string
    components: ComponentInput[]
}

// ── Helpers (بتتحسب في مكان واحد عشان الشاشات كلها تتفق) ──────────────

// "A + B" للمتزامن، "A → B" للمتتابع
export function buildTitle(items: { protocol_name: string; link_to_previous?: LinkType | null }[]): string {
    return items
        .filter(i => i.protocol_name.trim())
        .reduce((acc, i, idx) => idx === 0
            ? i.protocol_name.trim()
            : acc + (i.link_to_previous === 'sequential' ? ' → ' : ' + ') + i.protocol_name.trim(), '')
}

export function deriveStatus(statuses: CompStatus[]): CompStatus {
    if (statuses.length === 0) return 'planned'
    if (statuses.includes('ongoing')) return 'ongoing'
    if (statuses.includes('planned')) {
        return statuses.every(s => s === 'planned') ? 'planned' : 'ongoing'
    }
    return statuses.every(s => s === 'discontinued') ? 'discontinued' : 'completed'
}

export function deriveDates(items: { status: CompStatus; start_date: string | null; end_date: string | null }[]) {
    const starts = items.map(i => i.start_date).filter(Boolean) as string[]
    const ends = items.map(i => i.end_date).filter(Boolean) as string[]
    const open = items.some(i => i.status === 'ongoing' || i.status === 'planned')
    return {
        start_date: starts.length ? starts.sort()[0] : null,
        end_date: !open && ends.length ? ends.sort().slice(-1)[0] : null,
    }
}

// ── Hook ──────────────────────────────────────────────────────────────
// لو patientId مش متمرر، مفيش تحميل تلقائي (للصفحات اللي محتاجة createProtocol بس)
export function usePatientProtocols(patientId?: string) {
    const [protocols, setProtocols] = useState<PatientProtocol[]>([])
    const [loading, setLoading] = useState(!!patientId)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const supabase = createClient()

    const fetchProtocols = useCallback(async () => {
        if (!patientId) { setLoading(false); return }
        setLoading(true)
        const { data, error: err } = await supabase
            .from('patient_protocols')
            .select('*, components:patient_protocol_components(*)')
            .eq('patient_id', patientId)
            .is('archived_at', null)
            .order('start_date', { ascending: false, nullsFirst: false })
        if (err) setError(err.message)
        const rows = ((data as any[]) || []).map(p => ({
            ...p,
            components: (p.components || []).sort((a: any, b: any) => a.sequence_order - b.sequence_order),
        }))
        setProtocols(rows)
        setLoading(false)
    }, [patientId])

    useEffect(() => { fetchProtocols() }, [fetchProtocols])

    const createProtocol = async (input: CreateProtocolInput): Promise<string> => {
        setSaving(true); setError(null)
        try {
            const comps = input.components.map((c, i) => ({ ...c, sequence_order: i + 1, link_to_previous: i === 0 ? null : c.link_to_previous }))

            // لقطة محفوظة من البروتوكولات اللي من المكتبة (الجرعات وقت التسجيل)
            const regIds = Array.from(new Set(comps.map(c => c.regimen_id).filter(Boolean))) as string[]
            let snapshots: Record<string, any> = {}
            if (regIds.length) {
                const [{ data: regs }, { data: drugs }] = await Promise.all([
                    supabase.from('chemo_regimens').select('*').in('id', regIds),
                    supabase.from('regimen_drugs').select('*').in('regimen_id', regIds).order('sequence_order'),
                ])
                const captured_at = new Date().toISOString()
                    ; (regs || []).forEach((r: any) => {
                        snapshots[r.id] = { captured_at, regimen: r, drugs: (drugs || []).filter((d: any) => d.regimen_id === r.id) }
                    })
            }

            const { start_date, end_date } = deriveDates(comps)
            const header = {
                patient_id: input.patient_id,
                diagnosis_id: input.diagnosis_id || null,
                title: buildTitle(comps),
                intent: input.intent || null,
                line_of_therapy: input.line_of_therapy || null,
                status: deriveStatus(comps.map(c => c.status)),
                start_date, end_date,
                oncologist_id: input.oncologist_id || null,
                notes: input.notes || null,
            }
            const payload = comps.map(c => ({ ...c, regimen_snapshot: c.regimen_id ? snapshots[c.regimen_id] ?? null : null }))

            const { data, error: err } = await supabase.rpc('create_patient_protocol', { p_header: header, p_components: payload })
            if (err) throw err
            await fetchProtocols()
            return data as string
        } catch (e: any) {
            setError(e.message)
            throw e
        } finally {
            setSaving(false)
        }
    }

    // بعد أي تعديل في مكوّن، نعيد حساب عنوان وحالة وتواريخ السجل الأب
    const recomputeHeader = async (protocolId: string) => {
        const { data: comps, error: err } = await supabase
            .from('patient_protocol_components').select('*').eq('protocol_id', protocolId).order('sequence_order')
        if (err) throw err
        const list = (comps || []) as ProtocolComponent[]
        const { start_date, end_date } = deriveDates(list)
        const { error: err2 } = await supabase.from('patient_protocols').update({
            title: buildTitle(list), status: deriveStatus(list.map(c => c.status)), start_date, end_date,
        }).eq('id', protocolId)
        if (err2) throw err2
    }

    const updateComponent = async (componentId: string, protocolId: string, patch: Partial<ComponentInput>) => {
        setSaving(true); setError(null)
        try {
            const clean: Partial<ComponentInput> = { ...patch }
            if (patch.status === 'ongoing' || patch.status === 'planned') {
                clean.end_date = null; clean.stop_reason = null; clean.stop_reason_notes = null
            }
            const { error: err } = await supabase.from('patient_protocol_components').update(clean).eq('id', componentId)
            if (err) throw err
            await recomputeHeader(protocolId)
            await fetchProtocols()
        } catch (e: any) {
            setError(e.message); throw e
        } finally { setSaving(false) }
    }

    // حذف ناعم (مفيش حذف نهائي)
    const archiveProtocol = async (protocolId: string) => {
        setSaving(true); setError(null)
        try {
            const { error: err } = await supabase.from('patient_protocols')
                .update({ archived_at: new Date().toISOString() }).eq('id', protocolId)
            if (err) throw err
            setProtocols(prev => prev.filter(p => p.id !== protocolId))
        } catch (e: any) {
            setError(e.message); throw e
        } finally { setSaving(false) }
    }

    return { protocols, loading, saving, error, createProtocol, updateComponent, archiveProtocol, refresh: fetchProtocols }
}
