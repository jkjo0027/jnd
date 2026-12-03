import Link from 'next/link';
import groups from '../../../data/seo/tier1-100-urls.json';
import { isPublicPath } from '@/lib/registry';

export default function TechnicalDirectory() {
  return (
    <section className="technical-directory" aria-labelledby="technical-directory-title">
      <div className="wrap">
        <h2 id="technical-directory-title">지역·증상별 자동문 기술 안내</h2>
        <div className="technical-directory-groups">
          {groups.map(group => (
            <section key={group.label}>
              <h3>{group.label}</h3>
              <ul>
                {group.links.filter(item => isPublicPath(item.path)).map(item => (
                  <li key={item.path}><Link href={item.path} prefetch={false}>{item.label}</Link></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
