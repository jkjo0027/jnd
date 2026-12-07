import Link from 'next/link';
import { encodePathname } from '@/lib/url-path';
import { JsonLd } from '@/lib/seo';
import { buildEntityJsonLd, type BreadcrumbItem, type SchemaNode } from '@/seo/entity-jsonld';

export default function Breadcrumb({ items, dark = false, schema }: {
  items: BreadcrumbItem[];
  dark?: boolean;
  schema?: false | { name?: string; description?: string; entities?: SchemaNode[] };
}) {
  const current = items.at(-1);
  const graph = current && schema !== false ? buildEntityJsonLd({
    path: current.path,
    name: schema?.name ?? current.name,
    description: schema?.description,
    breadcrumbs: items,
    entities: schema?.entities,
  }) : null;
  return (
    <>
    <nav aria-label="현재 위치" className={`crumbs${dark ? ' dark' : ''}`}>
      <ol>
        {items.map((it, i) => (
          <li key={it.path}>
            {i > 0 && <span aria-hidden="true" className="sep">›</span>}
            {i === items.length - 1 ? <span aria-current="page">{it.name}</span> : <Link href={encodePathname(it.path)}>{it.name}</Link>}
          </li>
        ))}
      </ol>
    </nav>
    {graph && <JsonLd data={graph} />}
    </>
  );
}
