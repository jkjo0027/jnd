import decisions from '@/content/gyeonggi-service-decisions.json';

type ServiceDecision = {
  question: string;
  criteria: { condition: string; action: string }[];
};

const cities: Record<string, ServiceDecision | undefined> = decisions.cities;
const neighborhoods: Record<string, Record<string, ServiceDecision | undefined> | undefined> = decisions.neighborhoods;

export const cityServiceDecision = (regionId: string) => cities[regionId];
export const neighborhoodServiceDecision = (regionId: string, name: string) => neighborhoods[regionId]?.[name];

export default function GyeonggiServiceDecision({ decision }: { decision: ServiceDecision }) {
  return <dl className="rd-district-checks">
    {decision.criteria.map(({ condition, action }) => <div key={condition}>
      <dt>{condition}</dt>
      <dd>{action}</dd>
    </div>)}
  </dl>;
}
