import data from '@/content/priority-localities.json';

type Locality = { gu: string; admin: boolean; legal: boolean; admins: string[] };
const cities: Record<string, Record<string, Locality> | undefined> = data.cities;
export const priorityLocalities = (city: string) => cities[city] ?? {};
export const priorityDistricts = (city: string) => [...new Set(Object.values(priorityLocalities(city)).map(place => place.gu).filter(Boolean))];
