import data from './equipment-models.json';
import { isPublicPath } from '@/lib/registry';
import { equipmentModelHandoff, equipmentModelIntake } from './equipment-model-intake';

export const equipmentCategories = [
  { id: 'sensor', title: '감지·안전센서', service: '/services/sensor/' },
  { id: 'switch', title: '터치·개문 스위치', service: '/services/switch/' },
  { id: 'access', title: '출입통제·잠금 장치', service: '/services/keypad/' },
  { id: 'operator', title: '자동문 구동 장치', service: '/services/repair/' },
];

export const equipmentPath = (slug: string) => `/equipment/${slug}/`;
export const equipmentSource = (source: string) => data.sources[source as keyof typeof data.sources];
export const publicEquipment = data.items.filter(item => isPublicPath(equipmentPath(item.slug)));
type Equipment = typeof publicEquipment[number];

export function equipmentRequestDetails(item: Equipment) {
  const handoff = equipmentModelHandoff[item.slug];
  const checks = equipmentModelIntake[item.slug] ?? [];
  return (handoff ? [...checks, handoff] : checks).map(([label, value]) => ({ label, value }));
}

export function adjacentEquipment(item: typeof publicEquipment[number]) {
  const group = publicEquipment.filter(entry => entry.category === item.category);
  if (group.length < 2) return [];
  const index = group.indexOf(item);
  return [...new Set([group[(index + 1) % group.length], group[(index + group.length - 1) % group.length]])];
}
