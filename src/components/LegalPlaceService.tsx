import Link from 'next/link';
import LocalQuestions, { localFaqEntity } from './LocalQuestions';
import PublicShell from './PublicShell';
import Breadcrumb from './Breadcrumb';
import { type LegalPlace, legalFacilityNotes, legalLead, legalPlaces, legalPlacesInDistrict } from '@/content/legal-places';
import cases from '@/content/branch-cases.json';
import { isPublicPath } from '@/lib/registry';
import { abs } from '@/lib/site';
import { ORGANIZATION_ID } from '@/seo/entity-jsonld';
import { legalAddressChecks, legalIntake } from '@/content/legal-intake';
import { priorityRegionName } from '@/lib/priority-regions';
import RegionalServiceEvidence from './RegionalServiceEvidence';

export function LegalDirectory({ city, base }: { city: string; base: string }) {
  const places = legalPlaces(city);
  if (!places.length) return null;
  return <section><h3>주소에 쓰인 법정동 이름으로 찾기</h3>
    <ul className="b" style={{columns: '11em'}}>{places.map(p =>
      <li key={p.code}><Link prefetch={false} href={base + p.slug + '/'}>{p.slug === p.name ? p.name : p.gu + ' ' + p.name}</Link></li>)}</ul>
  </section>;
}

export function LegalDistrictLinks({ base, district }: { base: string; district: string }) {
  const places = legalPlacesInDistrict(base.split('/')[1], district);
  if (!places.length) return null;
  return <nav aria-label={district + ' 관할 법정동'} data-related-content>
    <h2>{district}에서 쓰는 법정동 주소</h2>
    <ul>{places.map(place => <li key={place.code}><Link prefetch={false} href={base + place.slug + '/'}>
      {place.slug === place.name ? place.name : place.gu + ' ' + place.name} 도로·출입구 안내
    </Link></li>)}</ul>
  </nav>;
}

const count = (n: number) => n.toLocaleString('ko-KR');

export default function LegalPlaceService({ city, base, place, phone, recent }: { city: string; base: string; place: LegalPlace; phone: string; recent?: React.ReactNode }) {
  const cityLabel = base.split('/')[1];
  const title = [city, place.gu, place.name, '자동문 수리·설치'].filter(Boolean).join(' ');
  const path = base + place.slug + '/';
  const lead = legalLead(city, place);
  const facilityNotes = legalFacilityNotes(place);
  const intake = legalIntake(place, cityLabel);
  const addressChecks = intake || place.admins.length > 1 ? legalAddressChecks(place) : [];
  const sharedRoad = !addressChecks.length && place.roads.find(road => road.shared);
  const shared = sharedRoad ? sharedRoad.shared : undefined;
  const localCases = cases.filter(c => {
    const words = c.title.split(/\s+/);
    return (words.includes(cityLabel) || words.includes(city)) && words.includes(place.name) && isPublicPath('/cases/' + c.slug + '/');
  });
  const adjacent = priorityRegionName(path) ? legalPlaces(cityLabel)
    .filter(other => other.slug !== place.slug && other.admins.some(admin => place.admins.includes(admin))
      && isPublicPath(base + other.slug + '/')).slice(0, 5) : [];
  const questions = priorityRegionName(path) ? [
    {
      question: `${place.name}의 어느 주소까지 출장 상담을 받나요?`,
      answer: `${place.admins.join('·')} 관할의 ${place.name} 주소를 기준으로 상담합니다. ${place.roads[0]?.name || '해당 도로명'}과 건물번호, 출입구 위치를 알려주시면 방문 가능 일정을 안내합니다.`,
    },
    {
      question: `${place.name} 건물의 자동문이 반복해서 열리면 무엇을 알려야 하나요?`,
      answer: `${facilityNotes[0]?.note.title ? facilityNotes[0].note.title + '에 해당하는 출입구라면 ' : ''}공용 출입구인지 점포 전용문인지, 사람이 없어도 열리는지, 특정 시간에 반복되는지와 센서 상태를 알려 주세요.`,
    },
    {
      question: `${place.name}에서 신규 설치를 문의할 때 어떤 사진이 필요한가요?`,
      answer: `출입구 전체, 상부 프레임과 전원 위치, 문이 열리는 방향을 확인할 수 있는 사진을 준비해 주세요. ${intake?.rows[0]?.value || '기존 유리문을 그대로 쓸 수 있는지는 폭과 고정 구조를 실측해 확인합니다.'}`,
    },
  ] : [];
  return <PublicShell pinned={phone}><main className="page-narrow svcd">
    <Breadcrumb items={[{name:'홈',path:'/'},{name:'경기도 출장 지역',path:'/areas/gyeonggi/'},{name:city,path:base},{name:place.name,path}]}
      schema={{name:title,description:lead,entities:[{'@type':'Service','@id':abs(path)+'#service',url:abs(path),name:title,provider:{'@id':ORGANIZATION_ID},areaServed:{'@type':'AdministrativeArea',name:[city,place.gu,place.name].filter(Boolean).join(' ')}}, ...localFaqEntity(questions)]}} />
    <h1>{title}</h1><p className="lede">{lead}</p>
    {place.name === '여울동' && cityLabel === '화성' && <p>화성 동탄구의 옛 오산동 주소는 2026년 명칭 변경 이후 여울동으로 표기됩니다.</p>}
    {recent}
    <LocalQuestions questions={questions} />
    <RegionalServiceEvidence path={path} existingCases={localCases.map(record => record.slug)} />
    {adjacent.length > 0 && <nav aria-label="같은 행정동의 인근 지역" className="related">
      {adjacent.map(other => <Link key={other.slug} href={base + other.slug + '/'}>{other.name} 자동문 수리</Link>)}
    </nav>}
    <section><h2>{place.name} 주소로 어느 지역에 문의하면 되나요?</h2>
      <p>{place.admins.join('·')} {place.admins.length > 1 ? '여러 행정동에 걸친 주소입니다.' : '관할에 속하는 주소입니다.'} 문의 시 {place.roads[0] ? place.roads[0].name + '처럼 도로명과 건물번호' : '도로명과 건물번호'}를 같이 적어 주세요.</p>
      <ul>{place.admins.map(n => <li key={n}><Link href={base+n+'/'}>{city} {n} 출입구 점검·출장 안내</Link></li>)}</ul>
    </section>
    {place.roads.length > 0 && <section><h2>{place.name}에서 도로명과 출입구를 어떻게 전달하나요?</h2>
      <p>{place.name}의 2026년 9월 상가정보에는 사업체 {count(place.count)}건이 수록돼 있습니다. 이 중 {place.sectors.map(sector => sector.name + ' ' + count(sector.count) + '건').join(', ')}이 확인됩니다. 표의 건물번호는 수록된 도로명주소의 예시입니다.</p>
      <div className="rd-table-wrap"><table className="rd-checks"><caption>{place.name} 도로별 건물번호 예시</caption>
      <thead><tr><th scope="col">도로명</th><th scope="col">건물번호 예시</th><th scope="col">서로 다른 주소</th><th scope="col">수록 사업체</th><th scope="col">주요 업종</th></tr></thead>
      <tbody>{place.roads.map(r => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.numbers.join(', ')}</td><td>{count(r.buildings)}곳</td><td>{count(r.businesses)}건</td><td>{r.kind.join('·')}</td></tr>)}</tbody></table></div>
      {sharedRoad && shared && <p>{sharedRoad.name} {shared.number}에는 {shared.sectors.join('·')} 등 사업체 {count(shared.count)}건이 같은 도로명주소로 수록돼 있습니다. 이런 주소라면 층·호수와 건물 공용문인지 점포 전용문인지도 알려 주세요.</p>}
    </section>}
    {intake && <section><h2>{place.name} 주소에서 출장·설치를 문의하려면 무엇을 준비하나요?</h2>
      <dl>{intake.rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>}
    {localCases.length > 0 && <section><h2>{place.name}에서 실제로 어떤 수리를 했나요?</h2>{localCases.map(c => <p key={c.slug}><Link href={'/cases/'+c.slug+'/'}>{c.title}</Link> · {c.result}</p>)}</section>}
    <section><h2>{place.name} 출입구 상담에서는 무엇을 확인하나요?</h2>
      {facilityNotes.slice(0, addressChecks.length ? 1 : 2).map(({ kind, note }) => {
        const road = place.roads.find(item => item.kind.includes(kind));
        return <article key={note.title}>
          <h3>{road ? road.name + ' 일대 ' : ''}{note.title}</h3>
          <dl><dt>수리 전 관찰</dt><dd>{note.repair}</dd><dt>설치 실측</dt><dd>{note.install}</dd></dl>
        </article>;
      })}
      {!!addressChecks.length && <dl>{addressChecks.map(({ label, value }) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      <p><Link href="/faq/">증상별 실제 수리 사례</Link> · <Link href="/guides/g18/">설치·철거 견적 비교표</Link></p>
      <div className="cta-box"><a className="btn btn-primary" href={'tel:'+phone}>전화 상담 {phone}</a><Link className="btn btn-g100" href="/contact/#photo">현장 사진으로 문의</Link></div>
    </section><p><small>지역 근거 · <a href="https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardList.do?bbsId=BBSMSTR_000000000052">행정안전부 관할구역 자료</a>{(place.roads.length > 0 || intake) && <> · <a href="https://www.data.go.kr/data/15083033/fileData.do">소상공인시장진흥공단 상가정보</a></>}</small></p>
  </main></PublicShell>;
}
