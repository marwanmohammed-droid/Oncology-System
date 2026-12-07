'use client'
import { useState, useCallback, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { TreatmentPlan, PlanStatus } from './useChemoRegimens'

const TERMINAL: PlanStatus[] = ['completed', 'discontinued', 'cancelled']
const today = () => new Date().toISOString().split('T')[0]

// autoFetch: false → للصفحات اللي محتاجة createPlan بس (مفيش تحميل لكل الخطط)
export function useTreatmentPlans(patientId?: string, options: { autoFetch?: boolean } = {}) {
  const { autoFetch = true } = options
  const supabase = useMemo(() => createClient(), [])
  const [plans, setPlans] = useState<TreatmentPlan[]>([])
  const [loading, setLoading] = useState(autoFetch)
  const [error, setError] = useState<string | null>(null)

  const fetchPlans = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      let query = supabase
        .from('treatment_plans')
        .select(`
          *,
          regimen:chemo_regimens(name, full_name, cycle_length_days, requires_gcsf, requires_premedication, premedication_details),
          oncologist:profiles!treatment_plans_oncologist_id_fkey(full_name_ar, full_name_en),
          patient:patients(mrn, first_name_ar, last_name_ar, first_name_en, last_name_en, mobile_primary)
        `)
        .order('created_at', { ascending: false })
      if (patientId) query = query.eq('patient_id', patientId)
      const { data, error: err } = await query
      if (err) throw err
      setPlans((data as any) || [])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [patientId, supabase])

  useEffect(() => { if (autoFetch) fetchPlans() }, [fetchPlans, autoFetch])

  const createPlan = async (plan: Omit<TreatmentPlan, 'id' | 'created_at' | 'completed_cycles'>) => {
    const { data, error: err } = await supabase
      .from('treatment_plans')
      .insert({ ...plan, completed_cycles: 0 })
      .select(`*, regimen:chemo_regimens(name, full_name, cycle_length_days)`)
      .single()
    if (err) { setError(err.message); throw err }
    setPlans(prev => [data as any, ...prev])
    return data
  }

  // تاريخ النهاية: بيتسجل للحالات النهائية فقط، ويتمسح لو الخطة رجعت نشطة
  // الملاحظات: ما بتتغيرش إلا لو اتبعتت صراحةً
  const updatePlanStatus = async (planId: string, status: PlanStatus, notes?: string, endDate?: string) => {
    const patch: Record<string, any> = { status }
    patch.end_date = TERMINAL.includes(status) ? (endDate || today()) : null
    if (notes !== undefined) patch.plan_notes = notes
    const { error: err } = await supabase.from('treatment_plans').update(patch).eq('id', planId)
    if (err) { setError(err.message); throw err }
    setPlans(prev => prev.map(p => p.id === planId ? { ...p, ...patch } : p))
  }

  // الزيادة بتحصل في الداتابيز (دالة increment_plan_cycles) — آمنة مع أكتر من مستخدم
  const incrementCycles = async (planId: string) => {
    const { data, error: err } = await supabase.rpc('increment_plan_cycles', { p_plan_id: planId })
    if (err) { setError(err.message); throw err }
    if (!data) return null
    setPlans(prev => prev.map(p => p.id === planId ? { ...p, ...(data as any) } : p))
    return data
  }

  // آمنة مع العلاج المستمر (planned_cycles فاضي/صفر)
  const progressPct = (plan: Pick<TreatmentPlan, 'completed_cycles' | 'planned_cycles'>) => {
    if (!plan.planned_cycles || plan.planned_cycles <= 0) return 0
    return Math.min(100, Math.round((plan.completed_cycles / plan.planned_cycles) * 100))
  }

  return { plans, loading, error, createPlan, updatePlanStatus, incrementCycles, progressPct, refresh: fetchPlans }
}
