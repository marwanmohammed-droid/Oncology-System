#!/usr/bin/env python3
"""شغّله من root المشروع:  python3 apply_patches.py
بيعدّل 3 ملفات (وبيعمل نسخة .bak لكل واحد):
  1) lib/constants/medicalLists.ts          → يشيل LAB_PANELS القديمة ويعمل re-export من labCatalog
  2) app/(app)/lab-results/page.tsx         → يستبدل نافذة الإضافة القديمة بـ LabEntryModal
  3) components/patients/QuickMedicalActions.tsx → نفس الشيء (المريض متحدد مسبقًا)
"""
import re, shutil, sys, pathlib

def load(p):
    path = pathlib.Path(p)
    if not path.exists(): sys.exit(f'❌ مش لاقي الملف: {p}')
    shutil.copy(path, str(path) + '.bak')
    return path, path.read_text(encoding='utf-8')

def rep(text, old, new, label, count=1):
    if old not in text: sys.exit(f'❌ [{label}] النص ده مش موجود، الملف اتغير عن النسخة المتوقعة:\n{old[:120]}')
    return text.replace(old, new, count)

# 1) medicalLists.ts
p, t = load('lib/constants/medicalLists.ts')
i = t.index('export interface LabPanelItem')
t = t[:i].rstrip() + "\n\n// التحاليل (Panels + البحث + الاقتراحات) انتقلت لـ labCatalog.ts\nexport * from './labCatalog'\n"
p.write_text(t, encoding='utf-8'); print('✅ medicalLists.ts')

# 2) lab-results/page.tsx
p, t = load('app/(app)/lab-results/page.tsx')
t = rep(t, "import { useCustomTestTypes } from '@/lib/hooks/useCustomTestTypes'\n", '', 'page imports 1')
t = rep(t, "import { LAB_PANELS, LabPanelItem } from '@/lib/constants/medicalLists'\n", "import { LabEntryModal } from '@/components/labs/LabEntryModal'\n", 'page imports 2')
t = rep(t, "import { PatientSearchSelect } from '@/components/shared/PatientSearchSelect'\n", '', 'page imports 3')
t = re.sub(r"type PanelRowState = .*\n", '', t)
t = re.sub(r"type ActivePanel = .*\n", '', t)
t = rep(t, 'saving, error, addResult, updateResult', 'saving, error, addResults, updateResult', 'page hook destructure')
a = t.index('function NewLabPanelModal'); b = t.index('function EditLabResultModal')
t = t[:a] + t[b:]
t = rep(t, '<NewLabPanelModal', '<LabEntryModal', 'page jsx')
t, n = re.subn(r"onSave=\{async \(rows: any\[\]\) => \{\s*for \(const row of rows\) \{\s*await addResult\(row\)\s*\}\s*setShowNew\(false\)\s*\}\}",
               "onSave={async (rows: any[]) => {\n                        await addResults(rows)\n                        setShowNew(false)\n                    }}", t)
if n != 1: sys.exit('❌ [page onSave] مش لاقي كتلة onSave القديمة')
p.write_text(t, encoding='utf-8'); print('✅ lab-results/page.tsx')

# 3) QuickMedicalActions.tsx
p, t = load('components/patients/QuickMedicalActions.tsx')
t = rep(t, 'const { addResult, saving: labSaving } = useLabResults()', 'const { addResults, saving: labSaving } = useLabResults()', 'quick hook')
t = rep(t, 'for (const row of rows) await addResult(row)', 'await addResults(rows)', 'quick onSave')
t = rep(t, "    patientName: string\n", "    patientName: string\n    primarySite?: string   // اختياري: لاقتراح تحاليل حسب نوع الورم\n", 'quick props')
t = rep(t, '{ patientId, patientName, onDataChanged }: Props', '{ patientId, patientName, primarySite, onDataChanged }: Props', 'quick signature')
t, n = re.subn(r"<QuickLabModal\s+patientId=\{patientId\}\s+patientName=\{patientName\}",
               "<LabEntryModal\n                    presetPatientId={patientId}\n                    presetPatientName={patientName}\n                    primarySite={primarySite}", t)
if n != 1: sys.exit('❌ [quick jsx] مش لاقي <QuickLabModal')
a = t.index("import { LAB_PANELS } from '@/lib/constants/medicalLists'")
b = t.index('// ────────────────────────────────────────────────────────────\n// Quick Imaging Modal')
t = t[:a] + "import { useCustomTestTypes } from '@/lib/hooks/useCustomTestTypes'\nimport { LabEntryModal } from '@/components/labs/LabEntryModal'\n\n" + t[b:]
p.write_text(t, encoding='utf-8'); print('✅ QuickMedicalActions.tsx')
print('\nخلصنا. شغّل: npx tsc --noEmit  وبعدها جرّب النافذة.')
