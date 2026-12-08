import Link from 'next/link';
import PublicShell from './PublicShell';
import Breadcrumb from './Breadcrumb';
import { type LegalPlace, legalLead, legalPlaces } from '@/content/legal-places';
import cases from '@/content/branch-cases.json';
import { isPublicPath } from '@/lib/registry';
import { abs } from '@/lib/site';
import { ORGANIZATION_ID } from '@/seo/entity-jsonld';

export function LegalDirectory({ city, base }: { city: string; base: string }) {
  const places = legalPlaces(city);
  if (!places.length) return null;
  return <section><h3>주소에 쓰인 법정동 이름으로 찾기</h3>
    <ul className="b" style={{columns: '11em'}}>{places.map(p =>
      <li key={p.code}><Link prefetch={false} href={base + p.slug + '/'}>{p.slug === p.name ? p.name : p.gu + ' ' + p.name}</Link></li>)}</ul>
  </section>;
}

export default function LegalPlaceService({ city, base, place, phone }: { city: string; base: string; place: LegalPlace; phone: string }) {
  const cityLabel = base.split('/')[1];
  const title = [city, place.gu, place.name, '자동문 수리·설치'].filter(Boolean).join(' ');
  const path = base + place.slug + '/';
  const lead = legalLead(city, place);
  const localCases = cases.filter(c => {
    const words = c.title.split(/\s+/);
    return (words.includes(cityLabel) || words.includes(city)) && words.includes(place.name) && isPublicPath('/cases/' + c.slug + '/');
  });
  return <PublicShell pinned={phone}><main className="page-narrow svcd">
    <Breadcrumb items={[{name:'홈',path:'/'},{name:'경기도 출장 지역',path:'/areas/gyeonggi/'},{name:city,path:base},{name:place.name,path}]}
      schema={{name:title,description:lead,entities:[{'@type':'Service','@id':abs(path)+'#service',url:abs(path),name:title,provider:{'@id':ORGANIZATION_ID},areaServed:{'@type':'AdministrativeArea',name:[city,place.gu,place.name].filter(Boolean).join(' ')}}]}} />
    <h1>{title}</h1><p className="lede">{lead}</p>
    <section><h2>{place.name} 주소로 어느 지역에 문의하면 되나요?</h2>
      <p>{place.admins.length > 1 ? '한 법정동을 여러 행정동이 나눠 관할합니다. 정확한 관할을 모르셔도 도로명과 건물번호로 문의하실 수 있습니다.' : '도로명주소와 건물번호를 알려 주세요. 공동현관과 점포 출입문이 같은 주소를 쓰면 수리가 필요한 층·호수도 함께 적어 주세요.'}</p>
      <ul>{place.admins.map(n => <li key={n}><Link href={base+n+'/'}>{city} {n} 출입구 점검·출장 안내</Link></li>)}</ul>
    </section>
    {place.roads.length > 0 && <section><h2>{place.name}에서 도로명과 출입구를 어떻게 전달하나요?</h2>
      <p>2026년 9월 상가정보에는 이 법정동에 {place.count.toLocaleString('ko-KR')}개 사업체가 수록돼 있습니다. {place.sectors.join('·')} 등이 많은 업종입니다. 아래 번호는 자료에 실제로 나온 주소 예시입니다.</p>
      <div className="rd-table-wrap"><table className="rd-checks"><caption>{place.name} 도로별 건물번호 예시</caption>
      <thead><tr><th scope="col">도로명</th><th scope="col">건물번호 예시</th><th scope="col">수록된 주요 업종</th></tr></thead>
      <tbody>{place.roads.map(r => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.numbers.join(', ')}</td><td>{r.kind.join('·')}</td></tr>)}</tbody></table></div>
    </section>}
    {localCases.length > 0 && <section><h2>{place.name}에서 실제로 어떤 수리를 했나요?</h2>{localCases.map(c => <p key={c.slug}><Link href={'/cases/'+c.slug+'/'}>{c.title}</Link> · {c.result}</p>)}</section>}
    <section><h2>수리와 신규 설치에는 무엇을 준비하나요?</h2>
      <dl><dt>기존 자동문 고장</dt><dd>문 전체 사진과 멈춘 위치, 실내·실외 버튼 중 어느 쪽에서 반응했는지 알려 주세요. <Link href="/faq/">증상별 실제 수리 사례</Link></dd>
      <dt>새 출입문 설치·교체</dt><dd>기존 문을 철거할지와 문짝이 열릴 쪽의 벽면 공간을 확인해 주세요. <Link href="/guides/g18/">철거·마감·부가세를 포함한 견적 비교표</Link></dd></dl>
      <div className="cta-box"><a className="btn btn-primary" href={'tel:'+phone}>전화 상담 {phone}</a><Link className="btn btn-g100" href="/contact/#photo">현장 사진으로 문의</Link></div>
    </section><p><small>지역 근거 · <a href="https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardList.do?bbsId=BBSMSTR_000000000052">행정안전부 관할구역 자료</a>{place.roads.length > 0 && <> · <a href="https://www.data.go.kr/data/15083033/fileData.do">소상공인시장진흥공단 상가정보</a></>}</small></p>
  </main></PublicShell>;
}
