// lib/constants/labCatalog.ts
// كتالوج التحاليل الكامل — مصدر واحد للـ Panels + البحث + الاقتراحات + النطاقات الطبيعية
// ملاحظة: النطاقات للبالغين (عام). كل صف في النافذة يسمح بتعديل الوحدة/النطاق حسب معمل المريض.

export type LabCategory =
    | 'cbc' | 'chemistry' | 'electrolytes' | 'liver_function' | 'kidney_function'
    | 'coagulation' | 'lipid' | 'thyroid' | 'tumor_markers' | 'inflammatory'
    | 'vitamins_minerals' | 'hormones' | 'cardiac' | 'virology' | 'urinalysis'
    | 'blood_gas' | 'molecular' | 'immunology' | 'body_fluids' | 'stool'
    | 'microbiology' | 'blood_bank' | 'other'

export const LAB_CATEGORY_LABELS: Record<LabCategory, string> = {
    cbc: 'تعداد دم وأمراض الدم (CBC / Hematology)',
    chemistry: 'كيمياء الدم',
    electrolytes: 'الأملاح (Electrolytes)',
    liver_function: 'وظائف الكبد',
    kidney_function: 'وظائف الكلى',
    coagulation: 'تخثر الدم',
    lipid: 'الدهون',
    thyroid: 'الغدة الدرقية',
    tumor_markers: 'علامات الأورام',
    inflammatory: 'علامات الالتهاب',
    vitamins_minerals: 'فيتامينات ومعادن',
    hormones: 'الهرمونات',
    cardiac: 'القلب (Cardiac)',
    virology: 'فيروسات (Virology)',
    urinalysis: 'تحليل البول',
    blood_gas: 'غازات الدم',
    molecular: 'باثولوجي جزيئي ومؤشرات حيوية',
    immunology: 'مناعة (Immunology)',
    body_fluids: 'سوائل الجسم (CSF / Pleural / Ascitic)',
    stool: 'تحاليل البراز والجهاز الهضمي',
    microbiology: 'ميكروبيولوجي (مزارع)',
    blood_bank: 'بنك الدم',
    other: 'أخرى',
}

export interface LabPanelItem {
    name: string
    unit?: string
    referenceRange?: string
    aliases?: string[]      // أسماء بديلة (عربي / اختصارات) للبحث
    options?: string[]      // اقتراحات نتيجة نصية (بتظهر كـ datalist)
}

export interface LabPanel {
    key: string
    label: string
    category: LabCategory
    aliases?: string[]
    items: LabPanelItem[]
}

const T = (name: string, unit?: string, referenceRange?: string, extra: Partial<LabPanelItem> = {}): LabPanelItem =>
    ({ name, unit, referenceRange, ...extra })

const POS_NEG = ['Positive', 'Negative']
const REACT = ['Reactive', 'Non-reactive']
const DETECT = ['Detected', 'Not detected']
const DIPSTICK = ['Negative', 'Trace', '1+', '2+', '3+', '4+']
const CYTO = ['Negative for malignant cells', 'Positive for malignant cells', 'Atypical / suspicious']

export const LAB_PANELS: LabPanel[] = [
    // ───────────── Hematology ─────────────
    {
        key: 'cbc', label: 'CBC (Complete Blood Count)', category: 'cbc',
        aliases: ['صورة دم', 'صورة دم كاملة', 'تحليل دم', 'cbc'],
        items: [
            T('WBC', '×10³/µL', '4.0-11.0', { aliases: ['كرات بيضاء', 'White blood cells'] }),
            T('RBC', '×10⁶/µL', '4.2-5.9', { aliases: ['كرات حمراء', 'Red blood cells'] }),
            T('Hemoglobin (Hgb)', 'g/dL', '12.0-17.5', { aliases: ['هيموجلوبين', 'هيموغلوبين', 'Hb', 'انيميا', 'نسبة الدم'] }),
            T('Hematocrit (Hct)', '%', '36-50', { aliases: ['هيماتوكريت', 'HCT', 'PCV'] }),
            T('MCV', 'fL', '80-100'),
            T('MCH', 'pg', '27-33'),
            T('MCHC', 'g/dL', '32-36'),
            T('RDW', '%', '11.5-14.5'),
            T('Platelets (PLT)', '×10³/µL', '150-450', { aliases: ['صفائح', 'صفايح', 'بلاتليت', 'Thrombocytes'] }),
            T('MPV', 'fL', '7.5-11.5'),
            T('Neutrophils (%)', '%', '40-75', { aliases: ['نيوتروفيل'] }),
            T('Lymphocytes (%)', '%', '20-45', { aliases: ['ليمفوسيت'] }),
            T('Monocytes (%)', '%', '2-10'),
            T('Eosinophils (%)', '%', '1-6'),
            T('Basophils (%)', '%', '0-2'),
            T('ANC (Absolute Neutrophil Count)', '×10³/µL', '1.5-8.0', { aliases: ['ANC', 'neutropenia', 'نقص مناعة', 'العدد المطلق للنيوتروفيل'] }),
            T('ALC (Absolute Lymphocyte Count)', '×10³/µL', '1.0-4.0', { aliases: ['ALC'] }),
            T('AMC (Absolute Monocyte Count)', '×10³/µL', '0.2-1.0'),
            T('AEC (Absolute Eosinophil Count)', '×10³/µL', '0.0-0.5'),
        ],
    },
    {
        key: 'hematology_workup', label: 'Hematology Work-up', category: 'cbc',
        aliases: ['امراض الدم', 'أمراض الدم', 'hemolysis'],
        items: [
            T('Reticulocyte Count', '%', '0.5-2.5', { aliases: ['ريتيكيولوسيت', 'retic'] }),
            T('Blasts (%) — Peripheral', '%', '0', { aliases: ['blast', 'خلايا بدائية'] }),
            T('Blasts (%) — Bone Marrow', '%', '<5', { aliases: ['نخاع', 'bone marrow'] }),
            T('Peripheral Blood Smear', undefined, undefined, { aliases: ['لطاشة دم', 'smear'], options: ['Normal morphology', 'Hypochromic microcytic', 'Macrocytic', 'Schistocytes seen', 'Blasts seen', 'Left shift'] }),
            T('Haptoglobin', 'mg/dL', '30-200'),
            T('Direct Coombs Test', undefined, 'Negative', { aliases: ['DAT', 'كومبس'], options: POS_NEG }),
            T('Indirect Coombs Test', undefined, 'Negative', { options: POS_NEG }),
            T('G6PD (Quantitative)', 'U/g Hb', '4.6-13.5', { aliases: ['G6PD', 'قبل rasburicase'] }),
            T('ESR (Erythrocyte Sedimentation Rate)', 'mm/hr', '0-20', { aliases: ['ESR', 'سرعة ترسيب'] }),
        ],
    },
    // ───────────── Chemistry ─────────────
    {
        key: 'chemistry', label: 'Basic Chemistry', category: 'chemistry',
        aliases: ['كيمياء', 'كيمياء الدم', 'bmp'],
        items: [
            T('Glucose (Fasting)', 'mg/dL', '70-100', { aliases: ['سكر صايم', 'سكر', 'FBS', 'جلوكوز'] }),
            T('Glucose (Random)', 'mg/dL', '<140', { aliases: ['سكر عشوائي', 'RBS'] }),
            T('Glucose (2h Post-Prandial)', 'mg/dL', '<140', { aliases: ['سكر فاطر', '2hpp', 'PPBS'] }),
            T('HbA1c', '%', '<5.7', { aliases: ['سكر تراكمي', 'A1c'] }),
            T('Calcium', 'mg/dL', '8.5-10.5', { aliases: ['كالسيوم', 'Ca', 'Total calcium'] }),
            T('Calcium (Ionized)', 'mg/dL', '4.5-5.3', { aliases: ['ionized Ca'] }),
            T('Calcium (Corrected)', 'mg/dL', '8.5-10.5', { aliases: ['corrected Ca'] }),
            T('Magnesium', 'mg/dL', '1.7-2.2', { aliases: ['ماغنسيوم', 'Mg'] }),
            T('Phosphorus', 'mg/dL', '2.5-4.5', { aliases: ['فسفور', 'Phosphate'] }),
            T('Total Protein', 'g/dL', '6.0-8.3', { aliases: ['بروتين كلي'] }),
            T('Albumin', 'g/dL', '3.5-5.0', { aliases: ['البيومين', 'ألبومين'] }),
            T('Globulin', 'g/dL', '2.0-3.5'),
            T('Albumin/Globulin Ratio', '', '1.1-2.5', { aliases: ['A/G ratio'] }),
            T('Prealbumin', 'mg/dL', '15-36'),
            T('LDH', 'U/L', '140-280', { aliases: ['Lactate dehydrogenase'] }),
            T('Uric Acid', 'mg/dL', '3.5-7.2', { aliases: ['حمض اليوريك', 'يوريك'] }),
            T('Amylase', 'U/L', '30-110'),
            T('Lipase', 'U/L', '0-160'),
            T('CK (Creatine Kinase)', 'U/L', '30-200', { aliases: ['CPK'] }),
            T('Ammonia', 'µmol/L', '15-45'),
            T('Lactate', 'mmol/L', '0.5-2.2', { aliases: ['لاكتيت'] }),
        ],
    },
    {
        key: 'electrolytes', label: 'Electrolyte Panel', category: 'electrolytes',
        aliases: ['املاح', 'أملاح', 'electrolytes'],
        items: [
            T('Sodium (Na)', 'mmol/L', '135-145', { aliases: ['صوديوم', 'Na'] }),
            T('Potassium (K)', 'mmol/L', '3.5-5.1', { aliases: ['بوتاسيوم', 'K'] }),
            T('Chloride (Cl)', 'mmol/L', '98-107', { aliases: ['كلوريد'] }),
            T('Bicarbonate (HCO3)', 'mmol/L', '22-29', { aliases: ['بيكربونات', 'HCO3'] }),
            T('Anion Gap', 'mmol/L', '8-16'),
            T('Serum Osmolality', 'mOsm/kg', '275-295'),
        ],
    },
    {
        key: 'liver_function', label: 'Liver Function Test (LFT)', category: 'liver_function',
        aliases: ['وظائف كبد', 'انزيمات كبد', 'إنزيمات الكبد', 'lft'],
        items: [
            T('ALT (SGPT)', 'U/L', '7-56', { aliases: ['ALT', 'SGPT', 'انزيمات الكبد'] }),
            T('AST (SGOT)', 'U/L', '10-40', { aliases: ['AST', 'SGOT'] }),
            T('ALP (Alkaline Phosphatase)', 'U/L', '44-147', { aliases: ['ALP', 'alkaline'] }),
            T('GGT', 'U/L', '9-48', { aliases: ['Gamma GT'] }),
            T('Total Bilirubin', 'mg/dL', '0.3-1.2', { aliases: ['بيليروبين', 'صفرا', 'Bilirubin'] }),
            T('Direct Bilirubin', 'mg/dL', '0.0-0.3'),
            T('Indirect Bilirubin', 'mg/dL', '0.2-0.9'),
            T('Albumin', 'g/dL', '3.5-5.0'),
            T('Total Protein', 'g/dL', '6.0-8.3'),
            T('PT (Prothrombin Time)', 'sec', '11-13.5'),
            T('INR', '', '0.8-1.1'),
        ],
    },
    {
        key: 'kidney_function', label: 'Kidney Function Test (KFT)', category: 'kidney_function',
        aliases: ['وظائف كلى', 'وظائف الكلى', 'kft', 'rft'],
        items: [
            T('Creatinine', 'mg/dL', '0.6-1.3', { aliases: ['كرياتينين', 'كرياتنين', 'Cr'] }),
            T('BUN (Blood Urea Nitrogen)', 'mg/dL', '7-20', { aliases: ['BUN'] }),
            T('Urea', 'mg/dL', '15-45', { aliases: ['يوريا', 'بولينا'] }),
            T('eGFR', 'mL/min/1.73m²', '>90', { aliases: ['GFR', 'معدل الترشيح'] }),
            T('Creatinine Clearance (24h)', 'mL/min', '90-140', { aliases: ['CrCl', 'كلير انس'] }),
            T('Cystatin C', 'mg/L', '0.5-1.0'),
            T('Uric Acid', 'mg/dL', '3.5-7.2'),
            T('Urine Protein/Creatinine Ratio', 'mg/mg', '<0.2', { aliases: ['UPCR', 'PCR urine'] }),
            T('Urine Albumin/Creatinine Ratio', 'mg/g', '<30', { aliases: ['UACR', 'ACR', 'ميكروالبيومين'] }),
            T('24h Urine Protein', 'mg/24h', '<150', { aliases: ['بروتين بول 24'] }),
        ],
    },
    {
        key: 'coagulation', label: 'Coagulation Profile', category: 'coagulation',
        aliases: ['تجلط', 'سيولة', 'coag'],
        items: [
            T('PT (Prothrombin Time)', 'sec', '11-13.5', { aliases: ['PT', 'برثرومبين'] }),
            T('PTT (Partial Thromboplastin Time)', 'sec', '25-35', { aliases: ['PTT', 'aPTT'] }),
            T('INR', '', '0.8-1.1', { aliases: ['INR', 'سيولة'] }),
            T('Fibrinogen', 'mg/dL', '200-400'),
            T('D-Dimer', 'µg/mL FEU', '<0.5', { aliases: ['دي دايمر', 'D dimer'] }),
            T('Thrombin Time (TT)', 'sec', '14-19'),
            T('Antithrombin III', '%', '80-120'),
            T('Anti-Xa (LMWH)', 'IU/mL', '0.5-1.0'),
        ],
    },
    {
        key: 'lipid', label: 'Lipid Profile', category: 'lipid',
        aliases: ['دهون', 'كوليسترول'],
        items: [
            T('Total Cholesterol', 'mg/dL', '<200', { aliases: ['كوليسترول'] }),
            T('LDL Cholesterol', 'mg/dL', '<100', { aliases: ['LDL'] }),
            T('HDL Cholesterol', 'mg/dL', '>40', { aliases: ['HDL'] }),
            T('Triglycerides', 'mg/dL', '<150', { aliases: ['دهون ثلاثية', 'TG'] }),
            T('VLDL', 'mg/dL', '5-40'),
            T('Non-HDL Cholesterol', 'mg/dL', '<130'),
        ],
    },
    {
        key: 'thyroid', label: 'Thyroid Function Test (TFT)', category: 'thyroid',
        aliases: ['غدة درقية', 'الغدة الدرقية', 'tft', 'thyroid'],
        items: [
            T('TSH', 'µIU/mL', '0.4-4.0'),
            T('Free T4', 'ng/dL', '0.8-1.8', { aliases: ['FT4'] }),
            T('Free T3', 'pg/mL', '2.3-4.2', { aliases: ['FT3'] }),
            T('Total T4', 'µg/dL', '5.0-12.0'),
            T('Total T3', 'ng/dL', '80-200'),
            T('Anti-TPO', 'IU/mL', '<34'),
            T('Anti-Thyroglobulin (Anti-TG)', 'IU/mL', '<40', { aliases: ['Anti-TG'] }),
            T('TRAb (TSH Receptor Ab)', 'IU/L', '<1.75'),
        ],
    },
    // ───────────── Tumor markers ─────────────
    {
        key: 'tumor_markers_ca', label: 'Tumor Markers — GI / General', category: 'tumor_markers',
        aliases: ['علامات اورام', 'دلالات اورام', 'دلالات الأورام', 'tumor markers'],
        items: [
            T('CEA', 'ng/mL', '<3.0', { aliases: ['CEA', 'دلالات اورام'] }),
            T('CA 19-9', 'U/mL', '<37', { aliases: ['CA19-9', 'CA 19.9'] }),
            T('AFP (Alpha-Fetoprotein)', 'ng/mL', '<10', { aliases: ['AFP', 'الفا فيتو'] }),
            T('AFP-L3', '%', '<10'),
            T('PIVKA-II (DCP)', 'mAU/mL', '<40', { aliases: ['DCP', 'PIVKA'] }),
            T('CA 72-4', 'U/mL', '<6.9'),
        ],
    },
    {
        key: 'tumor_markers_breast_ovary', label: 'Tumor Markers — Breast / Ovary', category: 'tumor_markers',
        aliases: ['ثدي', 'مبيض'],
        items: [
            T('CA 15-3', 'U/mL', '<30', { aliases: ['CA15-3'] }),
            T('CA 27-29', 'U/mL', '<38'),
            T('CA-125', 'U/mL', '<35', { aliases: ['CA125'] }),
            T('HE4', 'pmol/L', '<140'),
            T('Inhibin B', 'pg/mL', '<400'),
        ],
    },
    {
        key: 'tumor_markers_prostate_testis', label: 'Tumor Markers — Prostate / Testis / GTN', category: 'tumor_markers',
        aliases: ['بروستاتا', 'خصية'],
        items: [
            T('PSA (Total)', 'ng/mL', '<4.0', { aliases: ['PSA', 'بي اس ايه'] }),
            T('PSA (Free)', 'ng/mL', 'variable'),
            T('PSA Free/Total Ratio', '%', '>25'),
            T('Beta-hCG', 'mIU/mL', '<5', { aliases: ['hCG', 'بيتا'] }),
            T('AFP (Alpha-Fetoprotein)', 'ng/mL', '<10'),
            T('LDH', 'U/L', '140-280'),
        ],
    },
    {
        key: 'tumor_markers_other', label: 'Tumor Markers — Lung / NET / Thyroid / Other', category: 'tumor_markers',
        aliases: ['رئة', 'neuroendocrine'],
        items: [
            T('CYFRA 21-1', 'ng/mL', '<3.3', { aliases: ['cytokeratin'] }),
            T('NSE (Neuron-Specific Enolase)', 'ng/mL', '<16.3', { aliases: ['NSE'] }),
            T('ProGRP', 'pg/mL', '<65'),
            T('Chromogranin A', 'ng/mL', '<95', { aliases: ['CgA'] }),
            T('Urinary 5-HIAA (24h)', 'mg/24h', '<6', { aliases: ['5HIAA'] }),
            T('Gastrin', 'pg/mL', '<100'),
            T('Calcitonin', 'pg/mL', '<10'),
            T('Thyroglobulin', 'ng/mL', '<55', { aliases: ['Tg'] }),
            T('SCC Antigen', 'ng/mL', '<1.5', { aliases: ['SCC'] }),
            T('Plasma Free Metanephrines', 'pg/mL', '<90'),
            T('Urinary VMA (24h)', 'mg/24h', '<8', { aliases: ['VMA'] }),
            T('Urinary HVA (24h)', 'mg/24h', '<8', { aliases: ['HVA'] }),
            T('Beta-2 Microglobulin', 'mg/L', '0.7-1.8', { aliases: ['B2M', 'β2'] }),
        ],
    },
    {
        key: 'myeloma_workup', label: 'Myeloma / Plasma Cell Work-up', category: 'tumor_markers',
        aliases: ['ميلوما', 'myeloma', 'spep'],
        items: [
            T('M-spike (SPEP)', 'g/dL', '0', { aliases: ['M protein', 'SPEP', 'M band'] }),
            T('Serum Free Kappa', 'mg/L', '3.3-19.4', { aliases: ['kappa', 'FLC'] }),
            T('Serum Free Lambda', 'mg/L', '5.7-26.3', { aliases: ['lambda', 'FLC'] }),
            T('Free Light Chain Ratio (κ/λ)', '', '0.26-1.65', { aliases: ['FLC ratio'] }),
            T('IgG', 'mg/dL', '700-1600'),
            T('IgA', 'mg/dL', '70-400'),
            T('IgM', 'mg/dL', '40-230'),
            T('Immunofixation (IFE)', undefined, 'Negative', { aliases: ['IFE'], options: ['Negative', 'IgG kappa', 'IgG lambda', 'IgA kappa', 'IgA lambda', 'Free kappa', 'Free lambda'] }),
            T('Beta-2 Microglobulin', 'mg/L', '0.7-1.8'),
            T('Albumin', 'g/dL', '3.5-5.0'),
            T('Calcium', 'mg/dL', '8.5-10.5'),
            T('Creatinine', 'mg/dL', '0.6-1.3'),
        ],
    },
    // ───────────── Pathology / Molecular ─────────────
    {
        key: 'breast_biomarkers', label: 'Breast Biomarkers (IHC)', category: 'molecular',
        aliases: ['ER PR HER2', 'ثدي', 'هرمونية', 'ihc'],
        items: [
            T('ER (Estrogen Receptor)', undefined, undefined, { aliases: ['ER', 'مستقبلات استروجين'], options: ['Positive', 'Negative', 'Low positive (1-10%)'] }),
            T('ER (%)', '%', undefined),
            T('PR (Progesterone Receptor)', undefined, undefined, { aliases: ['PR', 'بروجسترون'], options: POS_NEG }),
            T('PR (%)', '%', undefined),
            T('HER2 (IHC)', undefined, undefined, { aliases: ['HER2', 'هير2'], options: ['0', '1+', '2+ (equivocal)', '3+'] }),
            T('HER2 (FISH/SISH)', undefined, undefined, { aliases: ['FISH', 'SISH'], options: ['Amplified', 'Not amplified', 'Equivocal'] }),
            T('Ki-67 (%)', '%', undefined, { aliases: ['Ki67', 'كي 67'] }),
        ],
    },
    {
        key: 'molecular_solid', label: 'Molecular / Targeted-therapy Markers (Solid)', category: 'molecular',
        aliases: ['molecular', 'جزيئي', 'طفرات', 'mutation', 'NGS'],
        items: [
            T('PD-L1 (TPS)', '%', undefined, { aliases: ['PDL1'] }),
            T('PD-L1 (CPS)', '', undefined),
            T('MMR Status (IHC)', undefined, undefined, { aliases: ['MMR', 'MLH1', 'MSH2', 'MSH6', 'PMS2'], options: ['pMMR (proficient)', 'dMMR (deficient)'] }),
            T('MSI Status', undefined, undefined, { aliases: ['MSI', 'microsatellite'], options: ['MSS', 'MSI-Low', 'MSI-High'] }),
            T('EGFR Mutation', undefined, undefined, { aliases: ['EGFR'], options: ['Wild type', 'Exon 19 deletion', 'L858R', 'T790M', 'Exon 20 insertion', 'Other mutation'] }),
            T('ALK Rearrangement', undefined, undefined, { aliases: ['ALK'], options: POS_NEG }),
            T('ROS1 Rearrangement', undefined, undefined, { aliases: ['ROS1'], options: POS_NEG }),
            T('KRAS Mutation', undefined, undefined, { aliases: ['KRAS'], options: ['Wild type', 'G12C', 'G12D', 'G12V', 'Other mutation'] }),
            T('NRAS Mutation', undefined, undefined, { aliases: ['NRAS'], options: ['Wild type', 'Mutated'] }),
            T('BRAF V600E', undefined, undefined, { aliases: ['BRAF'], options: ['Wild type', 'Mutated'] }),
            T('BRCA1/2', undefined, undefined, { aliases: ['BRCA', 'BRCA1', 'BRCA2'], options: ['Negative', 'BRCA1 pathogenic', 'BRCA2 pathogenic', 'VUS'] }),
            T('PIK3CA Mutation', undefined, undefined, { aliases: ['PIK3CA'], options: ['Wild type', 'Mutated'] }),
            T('NTRK Fusion', undefined, undefined, { aliases: ['NTRK'], options: POS_NEG }),
            T('RET Fusion/Mutation', undefined, undefined, { aliases: ['RET'], options: POS_NEG }),
            T('MET Exon 14 Skipping', undefined, undefined, { aliases: ['MET'], options: POS_NEG }),
            T('Claudin 18.2 (IHC)', undefined, undefined, { aliases: ['CLDN18.2'], options: POS_NEG }),
            T('TMB (Tumor Mutational Burden)', 'mut/Mb', undefined, { aliases: ['TMB'] }),
            T('HRD Status', undefined, undefined, { aliases: ['HRD'], options: ['Positive', 'Negative'] }),
        ],
    },
    {
        key: 'molecular_heme', label: 'Hematologic Molecular / Cytogenetics', category: 'molecular',
        aliases: ['leukemia', 'سرطان الدم', 'cytogenetics', 'FISH'],
        items: [
            T('BCR-ABL1 (%IS)', '%', '<0.1', { aliases: ['BCR ABL', 'PCR CML', 'philadelphia'] }),
            T('PML-RARA', undefined, 'Not detected', { options: DETECT }),
            T('FLT3-ITD', undefined, undefined, { aliases: ['FLT3'], options: DETECT }),
            T('NPM1 Mutation', undefined, undefined, { aliases: ['NPM1'], options: ['Wild type', 'Mutated'] }),
            T('IDH1/2 Mutation', undefined, undefined, { aliases: ['IDH1', 'IDH2'], options: ['Wild type', 'Mutated'] }),
            T('JAK2 V617F', undefined, undefined, { aliases: ['JAK2'], options: DETECT }),
            T('CALR Mutation', undefined, undefined, { aliases: ['CALR'], options: DETECT }),
            T('MYC Rearrangement (FISH)', undefined, undefined, { aliases: ['MYC'], options: POS_NEG }),
            T('BCL2 Rearrangement (FISH)', undefined, undefined, { aliases: ['BCL2'], options: POS_NEG }),
            T('BCL6 Rearrangement (FISH)', undefined, undefined, { aliases: ['BCL6'], options: POS_NEG }),
            T('Karyotype / Cytogenetics', undefined, undefined, { aliases: ['karyotype', 'كاريوتايب'] }),
            T('Flow Cytometry (Immunophenotype)', undefined, undefined, { aliases: ['flow', 'فلو سيتومتري'] }),
        ],
    },
    // ───────────── Inflammation / nutrition ─────────────
    {
        key: 'inflammatory', label: 'Inflammatory Markers', category: 'inflammatory',
        aliases: ['التهاب', 'crp'],
        items: [
            T('CRP (C-Reactive Protein)', 'mg/L', '<5', { aliases: ['CRP', 'سي ار بي'] }),
            T('hs-CRP', 'mg/L', '<3'),
            T('Procalcitonin', 'ng/mL', '<0.05', { aliases: ['PCT', 'بروكالسيتونين'] }),
            T('Ferritin', 'ng/mL', '20-250', { aliases: ['فيريتين'] }),
            T('IL-6', 'pg/mL', '<7'),
        ],
    },
    {
        key: 'vitamins_minerals', label: 'Vitamins, Iron & Minerals', category: 'vitamins_minerals',
        aliases: ['فيتامينات', 'حديد', 'iron studies'],
        items: [
            T('Vitamin D (25-OH)', 'ng/mL', '30-100', { aliases: ['فيتامين د', 'vit D'] }),
            T('Vitamin B12', 'pg/mL', '200-900', { aliases: ['فيتامين ب12', 'B12'] }),
            T('Folate', 'ng/mL', '2.7-17.0', { aliases: ['فوليك'] }),
            T('Iron', 'µg/dL', '60-170', { aliases: ['حديد', 'Serum iron'] }),
            T('TIBC', 'µg/dL', '240-450'),
            T('Transferrin Saturation', '%', '20-50', { aliases: ['TSAT'] }),
            T('Ferritin', 'ng/mL', '20-250'),
            T('Zinc', 'µg/dL', '70-120'),
        ],
    },
    // ───────────── Cardiac / Hormones ─────────────
    {
        key: 'cardiac', label: 'Cardiac Markers & Cardiotoxicity Monitoring', category: 'cardiac',
        aliases: ['قلب', 'troponin', 'cardiotoxicity', 'انزيمات القلب'],
        items: [
            T('hs-Troponin T', 'ng/L', '<14', { aliases: ['troponin', 'تروبونين'] }),
            T('Troponin I', 'ng/mL', '<0.04'),
            T('NT-proBNP', 'pg/mL', '<125', { aliases: ['BNP'] }),
            T('BNP', 'pg/mL', '<100'),
            T('CK-MB', 'ng/mL', '<5'),
            T('LVEF (%)', '%', '≥55', { aliases: ['EF', 'echo', 'كسر القذف'] }),
        ],
    },
    {
        key: 'hormones', label: 'Hormones & Endocrine', category: 'hormones',
        aliases: ['هرمونات', 'endocrine'],
        items: [
            T('Cortisol (AM)', 'µg/dL', '6-23', { aliases: ['كورتيزول'] }),
            T('ACTH', 'pg/mL', '7-63'),
            T('FSH', 'mIU/mL', 'variable'),
            T('LH', 'mIU/mL', 'variable'),
            T('Estradiol (E2)', 'pg/mL', 'variable'),
            T('Progesterone', 'ng/mL', 'variable'),
            T('Testosterone (Total)', 'ng/dL', '270-1070'),
            T('Prolactin', 'ng/mL', '4-25'),
            T('PTH (Parathyroid Hormone)', 'pg/mL', '15-65', { aliases: ['PTH'] }),
            T('IGF-1', 'ng/mL', 'age-dependent'),
            T('AMH', 'ng/mL', '1.0-4.0', { aliases: ['خصوبة', 'fertility'] }),
            T('Pregnancy Test (Urine)', undefined, undefined, { aliases: ['حمل', 'hCG urine'], options: POS_NEG }),
        ],
    },
    // ───────────── Infections ─────────────
    {
        key: 'virology', label: 'Virology Screen (Hepatitis / HIV)', category: 'virology',
        aliases: ['فيروسات', 'فيروس سي', 'فيروس بي', 'التهاب كبد', 'hepatitis', 'hbv', 'hcv'],
        items: [
            T('HBsAg', undefined, 'Non-reactive', { aliases: ['فيروس بي', 'HBV'], options: REACT }),
            T('Anti-HBs', 'mIU/mL', '>10', { options: ['Reactive', 'Non-reactive'] }),
            T('Anti-HBc (Total)', undefined, 'Non-reactive', { aliases: ['Anti-HBc'], options: REACT }),
            T('Anti-HBc IgM', undefined, 'Non-reactive', { options: REACT }),
            T('HBeAg', undefined, 'Non-reactive', { options: REACT }),
            T('Anti-HBe', undefined, 'Non-reactive', { options: REACT }),
            T('HBV DNA (PCR)', 'IU/mL', 'Not detected', { aliases: ['HBV PCR'] }),
            T('Anti-HCV', undefined, 'Non-reactive', { aliases: ['فيروس سي', 'HCV'], options: REACT }),
            T('HCV RNA (PCR)', 'IU/mL', 'Not detected', { aliases: ['HCV PCR'] }),
            T('HIV Ab/Ag', undefined, 'Non-reactive', { aliases: ['HIV', 'ايدز'], options: REACT }),
        ],
    },
    {
        key: 'virology_other', label: 'Other Viral / Infectious Serology', category: 'virology',
        aliases: ['EBV', 'CMV', 'HPV', 'syphilis'],
        items: [
            T('EBV DNA (PCR)', 'copies/mL', 'Not detected', { aliases: ['EBV PCR', 'nasopharyngeal'] }),
            T('EBV VCA IgG', undefined, undefined, { aliases: ['EBV'], options: ['Positive', 'Negative'] }),
            T('EBV VCA IgA', undefined, undefined, { options: ['Positive', 'Negative'] }),
            T('CMV IgG', undefined, undefined, { aliases: ['CMV'], options: ['Positive', 'Negative'] }),
            T('CMV IgM', undefined, undefined, { options: ['Positive', 'Negative'] }),
            T('CMV DNA (PCR)', 'IU/mL', 'Not detected'),
            T('HPV DNA (High-risk)', undefined, 'Not detected', { aliases: ['HPV'], options: DETECT }),
            T('HPV Genotype', undefined, undefined, { options: ['16', '18', '16 & 18', 'Other high-risk'] }),
            T('Syphilis (TPHA/VDRL)', undefined, 'Non-reactive', { options: REACT }),
            T('HTLV-1/2 Ab', undefined, 'Non-reactive', { options: REACT }),
            T('H. pylori (Stool Antigen)', undefined, 'Negative', { aliases: ['هيليكوباكتر', 'pylori'], options: POS_NEG }),
        ],
    },
    {
        key: 'microbiology', label: 'Cultures & Microbiology', category: 'microbiology',
        aliases: ['مزرعة', 'culture', 'سبسيس', 'sepsis', 'febrile neutropenia'],
        items: [
            T('Blood Culture', undefined, 'No growth', { aliases: ['مزرعة دم'], options: ['No growth', 'Growth — organism in notes'] }),
            T('Urine Culture', undefined, 'No growth', { aliases: ['مزرعة بول'], options: ['No growth', 'Growth — organism in notes'] }),
            T('Sputum Culture', undefined, undefined, { aliases: ['مزرعة بصاق'], options: ['Normal flora', 'Growth — organism in notes'] }),
            T('Wound / Swab Culture', undefined, undefined, { options: ['No growth', 'Growth — organism in notes'] }),
            T('Throat Swab (PCR panel)', undefined, undefined, { options: ['Negative', 'Positive — see notes'] }),
        ],
    },
    {
        key: 'immunology', label: 'Immunology / Autoimmune Screen', category: 'immunology',
        aliases: ['مناعة', 'autoimmune', 'immunotherapy baseline'],
        items: [
            T('ANA', undefined, 'Negative', { options: ['Negative', 'Positive 1:80', 'Positive 1:160', 'Positive 1:320', 'Positive ≥1:640'] }),
            T('Anti-dsDNA', 'IU/mL', '<30'),
            T('Rheumatoid Factor (RF)', 'IU/mL', '<14', { aliases: ['RF', 'روماتويد'] }),
            T('C3', 'mg/dL', '90-180'),
            T('C4', 'mg/dL', '10-40'),
        ],
    },
    // ───────────── Urine / stool / fluids ─────────────
    {
        key: 'urinalysis', label: 'Urinalysis', category: 'urinalysis',
        aliases: ['تحليل بول', 'بول', 'urine'],
        items: [
            T('Urine Color', undefined, undefined, { options: ['Pale yellow', 'Yellow', 'Dark yellow', 'Amber', 'Red', 'Brown'] }),
            T('Urine Appearance', undefined, undefined, { options: ['Clear', 'Slightly turbid', 'Turbid'] }),
            T('Urine pH', undefined, '4.5-8.0'),
            T('Specific Gravity', undefined, '1.005-1.030'),
            T('Protein (Urine)', undefined, 'Negative', { aliases: ['زلال', 'بروتين بول'], options: DIPSTICK }),
            T('Glucose (Urine)', undefined, 'Negative', { aliases: ['سكر بول'], options: DIPSTICK }),
            T('Ketones (Urine)', undefined, 'Negative', { aliases: ['كيتون'], options: DIPSTICK }),
            T('Blood (Urine)', undefined, 'Negative', { aliases: ['دم في البول', 'hematuria'], options: DIPSTICK }),
            T('Nitrite (Urine)', undefined, 'Negative', { options: POS_NEG }),
            T('Leukocyte Esterase (Urine)', undefined, 'Negative', { options: DIPSTICK }),
            T('Bilirubin (Urine)', undefined, 'Negative', { options: DIPSTICK }),
            T('Urobilinogen (Urine)', 'mg/dL', '0.2-1.0'),
            T('WBC (Urine)', '/HPF', '0-5', { aliases: ['صديد', 'pus cells'] }),
            T('RBC (Urine)', '/HPF', '0-2'),
            T('Epithelial Cells (Urine)', '/HPF', '0-5'),
            T('Casts (Urine)', undefined, undefined, { options: ['None', 'Hyaline', 'Granular', 'RBC casts', 'WBC casts'] }),
            T('Crystals (Urine)', undefined, undefined, { options: ['None', 'Calcium oxalate', 'Uric acid', 'Triple phosphate'] }),
            T('Bacteria (Urine)', undefined, undefined, { options: ['None', 'Few', 'Moderate', 'Many'] }),
        ],
    },
    {
        key: 'stool', label: 'Stool & GI Screening', category: 'stool',
        aliases: ['براز', 'stool', 'دم خفي', 'occult blood', 'fit'],
        items: [
            T('FIT (Fecal Immunochemical Test)', undefined, 'Negative', { aliases: ['FIT', 'دم خفي'], options: POS_NEG }),
            T('FOBT (Fecal Occult Blood)', undefined, 'Negative', { aliases: ['FOBT', 'occult blood'], options: POS_NEG }),
            T('Fecal Calprotectin', 'µg/g', '<50'),
            T('Stool Culture', undefined, 'No pathogens', { options: ['No pathogens', 'Pathogen isolated — see notes'] }),
            T('C. difficile Toxin', undefined, 'Negative', { options: POS_NEG }),
        ],
    },
    {
        key: 'body_fluids', label: 'Body Fluids (CSF / Pleural / Ascitic)', category: 'body_fluids',
        aliases: ['سائل', 'csf', 'نخاع شوكي', 'pleural', 'ascites', 'استسقاء', 'مياه على الرئة'],
        items: [
            T('CSF Cell Count', '/µL', '0-5'),
            T('CSF Protein', 'mg/dL', '15-45'),
            T('CSF Glucose', 'mg/dL', '40-70'),
            T('CSF Cytology', undefined, 'Negative', { options: CYTO }),
            T('Pleural Fluid Cytology', undefined, 'Negative', { options: CYTO }),
            T('Pleural Fluid LDH', 'U/L', undefined),
            T('Pleural Fluid Protein', 'g/dL', undefined),
            T('Ascitic Fluid Cytology', undefined, 'Negative', { options: CYTO }),
            T('Ascitic Fluid WBC / PMN', '/µL', '<250 PMN'),
            T('SAAG (Serum-Ascites Albumin Gradient)', 'g/dL', '<1.1 (non-portal)'),
        ],
    },
    {
        key: 'blood_gas', label: 'Arterial Blood Gas (ABG)', category: 'blood_gas',
        aliases: ['غازات الدم', 'abg'],
        items: [
            T('pH (Arterial)', '', '7.35-7.45'),
            T('pCO2', 'mmHg', '35-45'),
            T('pO2', 'mmHg', '80-100'),
            T('HCO3 (ABG)', 'mmol/L', '22-26'),
            T('Base Excess', 'mmol/L', '-2 to 2'),
            T('SaO2', '%', '95-100'),
            T('Lactate', 'mmol/L', '0.5-2.2'),
        ],
    },
    {
        key: 'blood_bank', label: 'Blood Bank', category: 'blood_bank',
        aliases: ['فصيلة', 'فصيلة الدم', 'blood group', 'نقل دم', 'transfusion'],
        items: [
            T('ABO Blood Group', undefined, undefined, { aliases: ['فصيلة الدم'], options: ['A', 'B', 'AB', 'O'] }),
            T('Rh Factor', undefined, undefined, { aliases: ['Rh'], options: ['Positive', 'Negative'] }),
            T('Antibody Screen', undefined, 'Negative', { options: POS_NEG }),
            T('Crossmatch', undefined, undefined, { options: ['Compatible', 'Incompatible'] }),
        ],
    },
]

// ─────────────────────────────────────────────────────────
// قائمة مسطّحة لكل التحاليل (بدون تكرار بالاسم)
// ─────────────────────────────────────────────────────────
export interface LabTestDef extends LabPanelItem {
    category: LabCategory
    panelKey: string
    panelLabel: string
}

export const LAB_TESTS: LabTestDef[] = (() => {
    const seen = new Map<string, LabTestDef>()
    for (const p of LAB_PANELS) {
        for (const item of p.items) {
            const k = item.name.toLowerCase()
            if (!seen.has(k)) seen.set(k, { ...item, category: p.category, panelKey: p.key, panelLabel: p.label })
        }
    }
    return Array.from(seen.values())
})()

const TESTS_BY_NAME = new Map(LAB_TESTS.map(t => [t.name.toLowerCase(), t]))
export const findLabTest = (name: string) => TESTS_BY_NAME.get(name.toLowerCase())

// ─────────────────────────────────────────────────────────
// باقات سريعة (اقتراحات جاهزة)
// ─────────────────────────────────────────────────────────
export interface LabBundle { key: string; label: string; tests: string[] }

export const PRESET_BUNDLES: LabBundle[] = [
    { key: 'pre_chemo', label: 'قبل الكيماوي (Baseline)', tests: ['WBC', 'Hemoglobin (Hgb)', 'Platelets (PLT)', 'ANC (Absolute Neutrophil Count)', 'ALT (SGPT)', 'AST (SGOT)', 'Total Bilirubin', 'Albumin', 'Creatinine', 'BUN (Blood Urea Nitrogen)', 'Sodium (Na)', 'Potassium (K)', 'Calcium', 'Magnesium'] },
    { key: 'cycle_followup', label: 'متابعة قبل كل كورس', tests: ['WBC', 'Hemoglobin (Hgb)', 'Platelets (PLT)', 'ANC (Absolute Neutrophil Count)', 'ALT (SGPT)', 'AST (SGOT)', 'Total Bilirubin', 'Creatinine', 'eGFR'] },
    { key: 'hep_screen', label: 'فحص التهاب الكبد (قبل العلاج)', tests: ['HBsAg', 'Anti-HBc (Total)', 'Anti-HBs', 'Anti-HCV', 'HIV Ab/Ag'] },
    { key: 'tls', label: 'Tumor Lysis (TLS)', tests: ['Uric Acid', 'Potassium (K)', 'Phosphorus', 'Calcium', 'Creatinine', 'LDH'] },
    { key: 'cisplatin', label: 'متابعة Cisplatin', tests: ['Creatinine', 'eGFR', 'Magnesium', 'Potassium (K)', 'Sodium (Na)', 'Calcium'] },
    { key: 'cardiac_base', label: 'قلب (Anthracycline / Trastuzumab)', tests: ['hs-Troponin T', 'NT-proBNP', 'LVEF (%)'] },
    { key: 'ici_base', label: 'Immunotherapy Baseline', tests: ['TSH', 'Free T4', 'Cortisol (AM)', 'Glucose (Fasting)', 'ALT (SGPT)', 'AST (SGOT)', 'Creatinine', 'CRP (C-Reactive Protein)'] },
    { key: 'febrile_neutropenia', label: 'Febrile Neutropenia', tests: ['WBC', 'ANC (Absolute Neutrophil Count)', 'CRP (C-Reactive Protein)', 'Procalcitonin', 'Lactate', 'Creatinine', 'Blood Culture'] },
]

// ─────────────────────────────────────────────────────────
// اقتراحات حسب موضع الورم (قيم PRIMARY_SITES)
// ─────────────────────────────────────────────────────────
export const SITE_SUGGESTIONS: Record<string, string[]> = {
    'Breast': ['CA 15-3', 'CEA', 'ER (Estrogen Receptor)', 'PR (Progesterone Receptor)', 'HER2 (IHC)', 'Ki-67 (%)', 'ALP (Alkaline Phosphatase)', 'Calcium', 'Vitamin D (25-OH)'],
    'Lung': ['CEA', 'CYFRA 21-1', 'NSE (Neuron-Specific Enolase)', 'ProGRP', 'PD-L1 (TPS)', 'EGFR Mutation', 'ALK Rearrangement', 'ROS1 Rearrangement', 'Calcium', 'LDH'],
    'Colon': ['CEA', 'CA 19-9', 'MMR Status (IHC)', 'KRAS Mutation', 'NRAS Mutation', 'BRAF V600E', 'Hemoglobin (Hgb)', 'Ferritin'],
    'Rectal': ['CEA', 'CA 19-9', 'MMR Status (IHC)', 'KRAS Mutation', 'Hemoglobin (Hgb)'],
    'Stomach': ['CEA', 'CA 72-4', 'CA 19-9', 'HER2 (IHC)', 'Claudin 18.2 (IHC)', 'MMR Status (IHC)', 'H. pylori (Stool Antigen)', 'Hemoglobin (Hgb)', 'Iron'],
    'Esophagus': ['CEA', 'SCC Antigen', 'HER2 (IHC)', 'PD-L1 (CPS)', 'Albumin'],
    'Liver (HCC)': ['AFP (Alpha-Fetoprotein)', 'AFP-L3', 'PIVKA-II (DCP)', 'ALT (SGPT)', 'AST (SGOT)', 'Total Bilirubin', 'Albumin', 'INR', 'Platelets (PLT)', 'HBsAg', 'HBV DNA (PCR)', 'Anti-HCV', 'HCV RNA (PCR)'],
    'Pancreas': ['CA 19-9', 'CEA', 'Glucose (Fasting)', 'Total Bilirubin', 'ALP (Alkaline Phosphatase)', 'BRCA1/2'],
    'Bile Duct (Cholangiocarcinoma)': ['CA 19-9', 'CEA', 'ALP (Alkaline Phosphatase)', 'GGT', 'Total Bilirubin'],
    'Gallbladder': ['CA 19-9', 'CEA', 'ALP (Alkaline Phosphatase)', 'GGT', 'Total Bilirubin'],
    'Kidney (RCC)': ['Creatinine', 'eGFR', 'Calcium', 'LDH', 'Hemoglobin (Hgb)'],
    'Bladder': ['Creatinine', 'eGFR', 'Hemoglobin (Hgb)', 'Blood (Urine)'],
    'Prostate': ['PSA (Total)', 'PSA (Free)', 'PSA Free/Total Ratio', 'ALP (Alkaline Phosphatase)', 'Testosterone (Total)', 'BRCA1/2'],
    'Testis': ['AFP (Alpha-Fetoprotein)', 'Beta-hCG', 'LDH'],
    'Ovary': ['CA-125', 'HE4', 'CEA', 'CA 19-9', 'AFP (Alpha-Fetoprotein)', 'Beta-hCG', 'BRCA1/2', 'HRD Status'],
    'Endometrium': ['CA-125', 'MMR Status (IHC)', 'MSI Status', 'ER (Estrogen Receptor)'],
    'Cervix': ['SCC Antigen', 'HPV DNA (High-risk)', 'CA-125', 'Hemoglobin (Hgb)', 'Creatinine'],
    'Gestational Trophoblastic': ['Beta-hCG'],
    'Thyroid': ['Thyroglobulin', 'Anti-Thyroglobulin (Anti-TG)', 'TSH', 'Calcitonin', 'CEA', 'Calcium', 'PTH (Parathyroid Hormone)'],
    'Nasopharynx': ['EBV DNA (PCR)', 'EBV VCA IgA', 'TSH', 'LDH'],
    'Melanoma (Skin)': ['LDH', 'BRAF V600E', 'PD-L1 (TPS)'],
    'Bone (Osteosarcoma)': ['ALP (Alkaline Phosphatase)', 'LDH'],
    'Bone (Ewing Sarcoma)': ['LDH'],
    'Neuroblastoma': ['Urinary VMA (24h)', 'Urinary HVA (24h)', 'NSE (Neuron-Specific Enolase)', 'LDH', 'Ferritin'],
    'Hepatoblastoma': ['AFP (Alpha-Fetoprotein)'],
    'Neuroendocrine Tumor (GI)': ['Chromogranin A', 'Urinary 5-HIAA (24h)', 'NSE (Neuron-Specific Enolase)', 'Gastrin'],
    'Neuroendocrine Tumor (Pancreatic)': ['Chromogranin A', 'Gastrin', 'Glucose (Fasting)'],
    'Pheochromocytoma / Paraganglioma': ['Plasma Free Metanephrines', 'Urinary VMA (24h)'],
    'Adrenal': ['Cortisol (AM)', 'Plasma Free Metanephrines', 'Potassium (K)'],
    'Lymphoma (Hodgkin)': ['ESR (Erythrocyte Sedimentation Rate)', 'LDH', 'Albumin', 'ALC (Absolute Lymphocyte Count)', 'Hemoglobin (Hgb)', 'HBsAg', 'HIV Ab/Ag'],
    'Lymphoma (Non-Hodgkin — B-cell)': ['LDH', 'Beta-2 Microglobulin', 'Uric Acid', 'HBsAg', 'Anti-HBc (Total)', 'Anti-HCV', 'HIV Ab/Ag', 'ESR (Erythrocyte Sedimentation Rate)', 'Ki-67 (%)', 'MYC Rearrangement (FISH)'],
    'Lymphoma (Non-Hodgkin — T-cell)': ['LDH', 'Beta-2 Microglobulin', 'Uric Acid', 'HBsAg', 'HIV Ab/Ag'],
    'Leukemia (AML)': ['Blasts (%) — Peripheral', 'LDH', 'Uric Acid', 'PT (Prothrombin Time)', 'PTT (Partial Thromboplastin Time)', 'Fibrinogen', 'D-Dimer', 'FLT3-ITD', 'NPM1 Mutation', 'PML-RARA'],
    'Leukemia (ALL)': ['Blasts (%) — Peripheral', 'LDH', 'Uric Acid', 'CSF Cytology', 'BCR-ABL1 (%IS)'],
    'Leukemia (CML)': ['BCR-ABL1 (%IS)', 'WBC', 'Platelets (PLT)', 'Uric Acid'],
    'Leukemia (CLL)': ['ALC (Absolute Lymphocyte Count)', 'Hemoglobin (Hgb)', 'Platelets (PLT)', 'LDH', 'Beta-2 Microglobulin', 'Direct Coombs Test', 'IgG', 'HBsAg'],
    'Multiple Myeloma / Plasmacytoma': ['M-spike (SPEP)', 'Serum Free Kappa', 'Serum Free Lambda', 'Free Light Chain Ratio (κ/λ)', 'IgG', 'IgA', 'IgM', 'Beta-2 Microglobulin', 'Albumin', 'Calcium', 'Creatinine', 'LDH', 'Hemoglobin (Hgb)'],
    'Myelodysplastic Syndrome (MDS)': ['Hemoglobin (Hgb)', 'ANC (Absolute Neutrophil Count)', 'Platelets (PLT)', 'Ferritin', 'Blasts (%) — Bone Marrow'],
    'Myeloproliferative Neoplasm (MPN)': ['JAK2 V617F', 'CALR Mutation', 'Hemoglobin (Hgb)', 'Platelets (PLT)', 'LDH', 'Uric Acid'],
}

// ─────────────────────────────────────────────────────────
// أدوات مساعدة
// ─────────────────────────────────────────────────────────
// تطبيع نص البحث (عربي + إنجليزي): حروف صغيرة، حذف التشكيل، توحيد أ/إ/آ، ى/ي، ة/ه
export function normalizeSearch(s: string): string {
    return (s || '')
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/[()\/_,]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
}

// مقارنة القيمة بالنطاق الطبيعي: 'a-b' / '<x' / '<=x' / '>x' / '≥x'
export function evaluateRange(value: number, range?: string | null): 'low' | 'high' | 'normal' | null {
    if (!range || Number.isNaN(value)) return null
    const r = range.trim().replace(/[–—]/g, '-').replace(/,/g, '')
    const num = '(-?\\d+(?:\\.\\d+)?)'
    let m = r.match(new RegExp(`^${num}\\s*(?:-|to)\\s*${num}$`))
    if (m) {
        const lo = parseFloat(m[1]), hi = parseFloat(m[2])
        return value < lo ? 'low' : value > hi ? 'high' : 'normal'
    }
    m = r.match(new RegExp(`^<=\\s*${num}`))
    if (m) return value > parseFloat(m[1]) ? 'high' : 'normal'
    m = r.match(new RegExp(`^<\\s*${num}`))
    if (m) return value >= parseFloat(m[1]) ? 'high' : 'normal'
    m = r.match(new RegExp(`^(?:>=|≥)\\s*${num}`))
    if (m) return value < parseFloat(m[1]) ? 'low' : 'normal'
    m = r.match(new RegExp(`^>\\s*${num}`))
    if (m) return value <= parseFloat(m[1]) ? 'low' : 'normal'
    return null
}
