import type { GenderOption, Micronutrients } from '@/types/cuttrack';

export interface MicronutrientMeta {
  key: keyof Micronutrients;
  label: string;
  unit: string;
  rdaMale: number;
  rdaFemale: number;
  upperLimit?: number;
  category: 'Macro-Support' | 'Electrolytes & Minerals' | 'Vitamins';
  note: string;
}

export const MICRONUTRIENT_LIST: MicronutrientMeta[] = [
  {
    key: 'fiber',
    label: 'Dietary Fiber',
    unit: 'g',
    rdaMale: 38,
    rdaFemale: 25,
    category: 'Macro-Support',
    note: 'Supports satiety and gut health during a calorie deficit.',
  },
  {
    key: 'sodium',
    label: 'Sodium',
    unit: 'mg',
    rdaMale: 1500,
    rdaFemale: 1500,
    upperLimit: 2300,
    category: 'Electrolytes & Minerals',
    note: 'Important electrolyte; high intake can cause temporary water weight fluctuations.',
  },
  {
    key: 'potassium',
    label: 'Potassium',
    unit: 'mg',
    rdaMale: 3400,
    rdaFemale: 2600,
    category: 'Electrolytes & Minerals',
    note: 'Supports fluid balance, muscle contraction, and blood pressure.',
  },
  {
    key: 'calcium',
    label: 'Calcium',
    unit: 'mg',
    rdaMale: 1000,
    rdaFemale: 1000,
    upperLimit: 2500,
    category: 'Electrolytes & Minerals',
    note: 'Essential for bone mineral density and muscular signaling.',
  },
  {
    key: 'iron',
    label: 'Iron',
    unit: 'mg',
    rdaMale: 8,
    rdaFemale: 18,
    upperLimit: 45,
    category: 'Electrolytes & Minerals',
    note: 'Supports oxygen transport and endurance performance.',
  },
  {
    key: 'magnesium',
    label: 'Magnesium',
    unit: 'mg',
    rdaMale: 420,
    rdaFemale: 320,
    category: 'Electrolytes & Minerals',
    note: 'Involved in energy metabolism, sleep quality, and recovery.',
  },
  {
    key: 'zinc',
    label: 'Zinc',
    unit: 'mg',
    rdaMale: 11,
    rdaFemale: 8,
    upperLimit: 40,
    category: 'Electrolytes & Minerals',
    note: 'Supports immune function and protein synthesis.',
  },
  {
    key: 'vitaminA',
    label: 'Vitamin A',
    unit: 'mcg',
    rdaMale: 900,
    rdaFemale: 700,
    upperLimit: 3000,
    category: 'Vitamins',
    note: 'Supports vision, immunity, and cellular health.',
  },
  {
    key: 'vitaminB12',
    label: 'Vitamin B12',
    unit: 'mcg',
    rdaMale: 2.4,
    rdaFemale: 2.4,
    category: 'Vitamins',
    note: 'Crucial for red blood cell formation and nerve function (watch on vegan diets).',
  },
  {
    key: 'vitaminC',
    label: 'Vitamin C',
    unit: 'mg',
    rdaMale: 90,
    rdaFemale: 75,
    upperLimit: 2000,
    category: 'Vitamins',
    note: 'Antioxidant supporting collagen synthesis and iron absorption.',
  },
  {
    key: 'vitaminD',
    label: 'Vitamin D',
    unit: 'mcg',
    rdaMale: 15,
    rdaFemale: 15,
    upperLimit: 100,
    category: 'Vitamins',
    note: 'Supports bone health, immune function, and muscle strength.',
  },
  {
    key: 'vitaminE',
    label: 'Vitamin E',
    unit: 'mg',
    rdaMale: 15,
    rdaFemale: 15,
    upperLimit: 1000,
    category: 'Vitamins',
    note: 'Fat-soluble antioxidant protecting cell membranes.',
  },
];

export function getRDA(meta: MicronutrientMeta, gender: GenderOption = 'male'): number {
  if (gender === 'female') return meta.rdaFemale;
  if (gender === 'male') return meta.rdaMale;
  return Number(((meta.rdaMale + meta.rdaFemale) / 2).toFixed(1));
}

