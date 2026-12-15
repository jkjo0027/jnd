import Link from 'next/link';
import DirectorySearch from './DistrictDirectory';
import Breadcrumb from './Breadcrumb';
import { LegalDistrictLinks } from './LegalPlaceService';
import PublicShell from './PublicShell';
import { gyeonggiCityPath } from '@/content/gyeonggi-paths';
import fieldCases from '@/content/branch-cases.json';
import { isPublicPath } from '@/lib/registry';
import { districtCity, districtLead, districtsFor, facilityNotes, type District } from '@/content/district-service';
import { abs, INFO } from '@/lib/site';
import { ORGANIZATION_ID } from '@/seo/entity-jsonld';
import RegionalServiceEvidence from './RegionalServiceEvidence';

const count = (n: number) => n.toLocaleString('ko-KR');
const share = (n: number, total: number) => (100 * n / total).toFixed(1) + '%';
export function DistrictDirectory({ rid, path }: { rid: string; path: string }) {
  const places = districtsFor(rid);
  if (!places.length) return null;
  return <DirectorySearch path={path} places={places.map(d => ({ name:d.name, gu:d.gu, legal:d.legal, roads:d.roads.map(r => r.name) }))} />;
}
export function DistrictFacts({ rid, d }: { rid: string; d: District }) {
  const city = districtCity(rid);
  const others = city.places.filter(item => item.code !== d.code && item.legal.some(name => d.legal.includes(name)));
  const road = d.roads[0];
  const splitRoads = d.roads.filter(r => r.neighbors.length);
  const address = (r: District['roads'][number]) => r.low === r.high ? String(r.low) : r.low + '–' + r.high;
  const leading = d.roads.slice(0,2);
  const examples = d.roads.filter(r => r.shared).sort((a,b) => b.shared!.count-a.shared!.count).slice(0,3);
  const localExamples = (kind: string) => d.roads.filter(r => r.kinds.includes(kind)).slice(0,3).map(r => r.name).join('·');
  return <>
    <section><h2>{d.name} 접수 주소는 어떻게 확인하나요?</h2>
      <p>{[city.city, d.gu, d.name].filter(Boolean).join(' ')}에서 쓰이는 법정동·리 이름은 {d.legal.join('·')}입니다.
        {road && <> {road.name}에 있는 건물이라면 도로명 뒤의 건물번호와 출입구 위치까지 알려 주세요. 같은 도로도 여러 행정동을 지날 수 있습니다.</>}</p>
      {others.length > 0 && <p>법정동·리 이름이 겹치는 같은 시·군의 다른 접수 지역 · {others.map((p,i) => <span key={p.code}>{i > 0 && ', '}<Link prefetch={false} href={gyeonggiCityPath(rid) + p.name + '/'}>{p.name}</Link></span>)}</p>}
    </section>
    <section><h2>{d.name}에서 어떤 출입구를 접수하시나요?</h2>
      <p>공개 상가 자료에는 {d.name}에 사업체 {count(d.total)}건이 수록돼 있습니다. 등록 건수가 많은 업종은 {d.industries.slice(0,3).map(f => f.kind + ' ' + count(f.count) + '건').join(', ')}입니다.
        {' '}{d.focus.map(f => `${f.kind} 비중은 ${d.name} ${share(f.count, d.total)}, ${city.city} 전체 ${share(f.cityCount, city.total)}`).join('이고, ')}입니다.</p>
      {facilityNotes(d).map(({kind,note}) => <article key={note.title}><h3>{localExamples(kind) || d.name} · {note.title}</h3>
        <p>{note.repair.split('. ')[0].replace(/\.$/u,'')}. {note.install.split('. ')[0].replace(/\.$/u,'')}.</p>
      </article>)}
      {leading.length > 0 && <p>{leading.map(r => `${r.name}의 ${d.name} 구간은 자료에 건물 본번 ${address(r)}번이 나타나고, ${r.legal.join('·') || d.name}에서 ${r.kinds.slice(0,2).join('·')} 업종을 확인할 수 있습니다.`).join(' ')} 아래 표의 본번은 수록 주소의 양 끝값입니다. 중간의 모든 건물이 같은 행정동에 속한다는 뜻은 아닙니다.</p>}
      <div style={{ overflowX: 'auto' }}><table><caption>{d.name} 안에서 상가 자료에 많이 나타나는 도로</caption>
        <thead><tr><th scope="col">도로명</th><th scope="col">자료상 건물 본번</th><th scope="col">서로 다른 도로명주소</th><th scope="col">법정동·리</th><th scope="col">수록 사업체</th><th scope="col">해당 구간의 주요 업종</th><th scope="col">여러 사업체가 등록된 주소 예시</th></tr></thead>
        <tbody>{d.roads.map(r => <tr key={r.name}><th scope="row">{r.name}</th><td>{address(r)}번</td><td>{count(r.buildings)}곳</td><td>{r.legal.join('·') || '미기재'}</td><td>{count(r.count)}건</td><td>{r.kinds.join(' · ')}</td><td>{r.shared ? r.name + ' ' + r.shared.number + ' · ' + r.shared.count + '건 (' + r.shared.kinds.join('·') + ')' : '—'}</td></tr>)}</tbody>
      </table></div>
       {examples.length > 0 && <section><h3>{examples[0].name} 등 여러 점포가 주소를 함께 쓰는 곳</h3>
        <p>{examples.map(r => r.name + ' ' + r.shared!.number + '에는 ' + r.shared!.kinds.join('·') + ' 등 ' + count(r.shared!.count) + '개 사업체가 같은 주소로 수록돼 있습니다.').join(' ')}
          {' '}이런 주소에서 접수할 때는 층·호수와 함께 도로변 점포문, 건물 정문, 주차장 연결문 중 어느 쪽인지 표시해 주세요.</p>
      </section>}
      <details><summary>{d.name}와 도로명이 겹치는 지역 확인</summary>
        {splitRoads.length ? <ul>{splitRoads.map(r => <li key={r.name}>{r.name} · {r.neighbors.map((name,i) => <span key={name}>{i > 0 && ', '}<Link prefetch={false} href={gyeonggiCityPath(rid) + name + '/'}>{name}</Link></span>)}</li>)}</ul> : <p>위 표의 도로에서 같은 시·군의 다른 행정동으로 등록된 상가 자료는 확인되지 않았습니다.</p>}
      </details>
      <p><small>행정구역은 <a href="https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000052&amp;nttId=131063">행정안전부 행정기관·관할구역 코드</a>(2026년 11월 자료), 업종·도로 집계는 <a href="https://www.data.go.kr/data/15083033/fileData.do">소상공인시장진흥공단 상가(상권)정보</a>(2026년 9월 기준)를 사용했습니다. 건수는 해당 자료의 사업체 수이며 자동문 설치·출동 건수와는 별개입니다.</small></p>
    </section>
  </>;
}
export default function DistrictService({ rid, d, cityPath, phone, recent }: { rid: string; d: District; cityPath: string; phone: string; recent?: React.ReactNode }) {
  const city = districtCity(rid).city;
  const path = cityPath + d.name + '/';
  const title = city + ' ' + d.name + ' 자동문 수리·설치';
  const lead = districtLead(d, city);
  const cityLabel = cityPath.split('/')[1];
  const cases = fieldCases.filter(c => c.title.split(' ').includes(cityLabel) && c.title.split(' ').includes(d.name) && isPublicPath('/cases/' + c.slug + '/'));
  return <PublicShell pinned={phone}><main className="page-narrow svcd">
    <Breadcrumb items={[{name:'홈',path:'/'},{name:'경기도 출장 지역',path:'/areas/gyeonggi/'},{name:city,path:cityPath},{name:d.name,path}]} schema={{name:title, description:lead, entities:[{
      '@type':'Service','@id':abs(path)+'#service',name:title,url:abs(path),description:lead,provider:{'@id':ORGANIZATION_ID},areaServed:{'@type':'AdministrativeArea',name:['경기도',city,d.gu,d.name].filter(Boolean).join(' ')},
    }]}} />
    <h1>{title}</h1><p className="lede">{lead}</p>
    {recent}
    <RegionalServiceEvidence path={path} existingCases={cases.map(record => record.slug)} />
    <DistrictFacts rid={rid} d={d} />
    <LegalDistrictLinks base={cityPath} district={d.name} />
    {cases.length > 0 && <section><h2>{d.name}에서 진행한 작업</h2>{cases.map(c => <article key={c.slug}><h3><Link href={'/cases/' + c.slug + '/'}>{c.title}</Link></h3><p>{c.work}</p><p>{c.result}</p></article>)}</section>}
    <h2>{d.name} 현장 상담은 어떻게 신청하나요?</h2>
    <p>수리 문의에는 문 전체 사진과 멈추는 위치를, 신규 설치 문의에는 문이 열려 들어갈 벽면과 바닥 단차가 보이는 사진을 함께 보내 주세요. 상담 시간은 {INFO.hours}입니다.</p>
    <div className="cta-box"><a className="btn btn-primary" href={'tel:'+phone}>전화 상담 {phone}</a><Link className="btn btn-g100" href="/contact/#photo">사진으로 상담</Link></div>
    <p><Link href={cityPath+'#neighborhoods'}>{city} 전체 읍·면·동과 수리·설치 안내</Link> · <Link href="/services/install/">신규 설치 현장 실측 절차</Link></p>
  </main></PublicShell>;
}
