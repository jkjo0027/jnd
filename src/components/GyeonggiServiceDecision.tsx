import Link from 'next/link';
import decisions from '@/content/gyeonggi-service-decisions.json';
import { isPublicPath } from '@/lib/registry';

type ServiceDecision = {
  question: string;
  criteria: { condition: string; action: string; link?: { href: string; label: string } }[];
};

const cities: Record<string, ServiceDecision | undefined> = decisions.cities;
const neighborhoods: Record<string, Record<string, ServiceDecision | undefined> | undefined> = decisions.neighborhoods;

export const cityServiceDecision = (regionId: string) => cities[regionId];
export const neighborhoodServiceDecision = (regionId: string, name: string) => neighborhoods[regionId]?.[name];

export default function GyeonggiServiceDecision({ decision }: { decision: ServiceDecision }) {
  return <dl className="rd-district-checks">
    {decision.criteria.map(({ condition, action, link }) => <div key={condition}>
      <dt>{condition}</dt>
      <dd>{action}{link && isPublicPath(link.href) && <> <Link href={link.href}>{link.label}</Link></>}</dd>
    </div>)}
  </dl>;
}
