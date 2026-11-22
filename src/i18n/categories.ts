import type { Locale } from './ui';

// 产品分类多语言显示名。
// key 必须与 content/products/*.json 中的 category 字段完全一致（英文），
// 筛选逻辑仍用英文 key，只在显示时翻译成当前语种。
const CATEGORY_LABELS: Record<string, Record<Locale, string>> = {
  'Spunbond Nonwoven Fabric': {
    zh: '纺粘无纺布',
    en: 'Spunbond Nonwoven Fabric',
    es: 'Tela no tejida spunbond',
    ar: 'قماش غير منسوج سبونبوند',
    de: 'Spunbond-Vliesstoff',
    fr: 'Non-tissé spunbond',
    ja: 'スパンボンド不織布',
    ko: '스판본드 부직포',
    ru: 'Спанбонд нетканый материал',
    vi: 'Vải không dệt Spunbond',
    pt: 'Tecido não tecido spunbond',
  },
  'Laminated Nonwoven Fabric': {
    zh: '覆膜无纺布',
    en: 'Laminated Nonwoven Fabric',
    es: 'Tela no tejida laminada',
    ar: 'قماش غير منسوج مطلي',
    de: 'Laminierter Vliesstoff',
    fr: 'Non-tissé laminé',
    ja: 'ラミネート不織布',
    ko: '라미네이트 부직포',
    ru: 'Ламинированный нетканый материал',
    vi: 'Vải không dệt laminated',
    pt: 'Tecido não tecido laminado',
  },
  'SMS Nonwoven Fabric': {
    zh: 'SMS 无纺布',
    en: 'SMS Nonwoven Fabric',
    es: 'Tela no tejida SMS',
    ar: 'قماش غير منسوج SMS',
    de: 'SMS-Vliesstoff',
    fr: 'Non-tissé SMS',
    ja: 'SMS不織布',
    ko: 'SMS 부직포',
    ru: 'Нетканый материал SMS',
    vi: 'Vải không dệt SMS',
    pt: 'Tecido não tecido SMS',
  },
  'Medical Care Pads': {
    zh: '医用护理垫',
    en: 'Medical Care Pads',
    es: 'Almohadillas de cuidado médico',
    ar: 'فوط العناية الطبية',
    de: 'Medizinische Pflegeunterlagen',
    fr: 'Coussins de soin médical',
    ja: '医療用ケアパッド',
    ko: '의료용 케어 패드',
    ru: 'Медицинские подкладки',
    vi: 'Tấm lót chăm sóc y tế',
    pt: 'Almofadas de cuidado médico',
  },
  'Agricultural Nonwoven Fabric': {
    zh: '农用无纺布',
    en: 'Agricultural Nonwoven Fabric',
    es: 'Tela no tejida agrícola',
    ar: 'قماش غير منسوج زراعي',
    de: 'Agrar-Vliesstoff',
    fr: 'Non-tissé agricole',
    ja: '農業用不織布',
    ko: '농업용 부직포',
    ru: 'Сельскохозяйственный нетканый материал',
    vi: 'Vải không dệt nông nghiệp',
    pt: 'Tecido não tecido agrícola',
  },
};

// 把英文分类 key 翻译成指定语种；未知分类或缺失语种时原样/回退英文。
export function translateCategory(category: string, locale: Locale): string {
  const table = CATEGORY_LABELS[category];
  if (!table) return category;
  return table[locale] ?? table.en ?? category;
}
