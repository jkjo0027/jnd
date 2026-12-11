import Link from 'next/link';
import { branchCasePath, publicBranchCases } from '@/content/branch-cases';
import { regionalServiceEvidence } from '@/content/regional-service-evidence';
import { isPublicPath } from '@/lib/registry';

export default function RegionalServiceEvidence({ path, existingCases = [] }: { path: string; existingCases?: string[] }) {
  const evidence = regionalServiceEvidence(path);
  if (!evidence) return null;
  const references = evidence.cases.flatMap(reference => {
    const record = publicBranchCases.find(item => item.slug === reference.slug);
    return record ? [{ record, context: reference.context }] : [];
  });
  return <section id="regional-repair-evidence">
    <h2>{evidence.question}</h2>
    <p>{evidence.answer}</p>
    <dl>{evidence.checks.map(([condition, decision]) => <div key={condition}>
      <dt>{condition}</dt><dd>{decision}</dd>
    </div>)}</dl>
    {references.length > 0 && <>
      <h3>출입구 점검에 참고할 실제 사례</h3>
      <ul>{references.map(({ record, context }) => <li key={record.slug}>
        {existingCases.includes(record.slug) ? record.title : <Link href={branchCasePath(record.slug)}>{record.title}</Link>}
        {' · '}{context}
      </li>)}</ul>
    </>}
    {isPublicPath(evidence.guide.href) && <p><Link href={evidence.guide.href}>{evidence.guide.label}</Link></p>}
  </section>;
}
