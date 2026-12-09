import { CASE_DECISION_LINKS } from '@/content/case-details';
import Link from 'next/link';
import { isPublicPath } from '@/lib/registry';

export default function CaseDecisionLinks({ id }: { id: string }) {
  const related = CASE_DECISION_LINKS[id];
  if (!related) return null;
  const links = related.links.filter(link => isPublicPath(link.href));
  if (!links.length) return null;
  return <section>
    <h2>비슷한 현장의 견적에서 무엇을 확인하나요?</h2>
    <p>{related.description}</p>
    <ul>{links.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
  </section>;
}
