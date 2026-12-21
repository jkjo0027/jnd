import { handbookArticle, handbookArticles, handbookTopics, handbookCategory, handbookEditorial, handbookPath, detachedHandbookTopics } from '@/content/handbook';
import { caseById, publicCases } from '@/lib/gate';
import { CASE_DECISION_LINKS, CASE_DETAILS } from '@/content/case-details';
import { areaCasePath, publicAreaCases } from '@/content/area-records';
import { equipmentPath, equipmentRequestDetails, equipmentSource, publicEquipment } from '@/content/equipment';
import { ALL_GUIDES, handbookSlugByGuide } from '@/content/guides';
import { quoteComparison, sensorComparison } from '@/content/guide-comparisons';
import { guideEditorial } from '@/content/guide-editorial';
import { visibleTopics } from '@/content/field-topics';
import { topicGuidePath } from '@/lib/seo-quality-gate';
import { branchCasePath, caseEvidenceForPage, publicBranchCases } from '@/content/branch-cases';
import { parseBody, publicCaseText, publicCaseResult, FIELDS } from '@/lib/content-body';
import { priorityFeatured, priorityRegionRecords, priorityRegions } from '@/lib/priority-regions';
import { serpImage } from '@/lib/serp-image';
import { contentLastmod } from '@/lib/lastmod';
import { isPublic, publicRecords, recordByPath } from '@/lib/registry';
import { answerSummary } from '@/lib/search-description';
import { BRAND, MAIN_PHONE, RSS_PATH, RSS_TITLE, SITE_URL, abs } from '@/lib/site';
import type { AuthoredPage } from '@/lib/server/content';

type FeedItem = { path: string; title: string; html: string; published: string | null; updated: string; creator?: string };
const xml = (value: string) => value.toWellFormed().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch]!);
const cdata = (value: string) => `<![CDATA[${value.replace(/\]\]>/g, ']]]]><![CDATA[>')}]]>`;
const p = (text: string) => `<p>${xml(text)}</p>`;
const heading = (text: string) => `<h2>${xml(text)}</h2>`;
const list = (items: string[], ordered = false) => { const tag = ordered ? 'ol' : 'ul'; return `<${tag}>${items.map(x => `<li>${xml(x)}</li>`).join('')}</${tag}>`; };
const definitions = (pairs: { label: string; value: string }[]) => `<dl>${pairs.map(({ label, value }) => `<dt>${xml(label)}</dt><dd>${xml(value)}</dd>`).join('')}</dl>`;
const date = (value: string) => { const d = new Date(value); if (!Number.isFinite(d.getTime())) throw new Error('Invalid RSS content date'); return d; };
const koreanRssDate = (value: string) => new Date(date(value).getTime() + 9 * 60 * 60 * 1000)
  .toUTCString().replace(/GMT$/u, '+0900');

/** Use the same reviewed article data as the public pages, including the complete editorial body. */
export function handbookFeedItems(): FeedItem[] {
  return handbookArticles.map(group => {
    const path = handbookPath(group.slug), record = recordByPath(path)!;
    const bodies = handbookTopics(group.slug).map(a => {
    const category = handbookCategory(a.category), detail = handbookEditorial(a.slug);
    const fieldCase = a.fieldCase && caseById(a.fieldCase.id);
    const caseRecord = fieldCase && a.fieldCase
      ? heading(`${fieldCase.place} 현장 기록`) + p(a.fieldCase.note) + `<img src="${abs(fieldCase.img)}" alt="${xml(fieldCase.place + ' — ' + fieldCase.title)}"/>` + p(fieldCase.sym) + p(fieldCase.res) + `<p><a href="${abs(`/cases/${fieldCase.id}/`)}">${xml(fieldCase.title)} 사진과 작업 결과 보기</a></p>`
      : '';
    const html = `<article><h1>${xml(a.title)}</h1>${p(a.answer)}`
      + heading('이 상황을 구분하는 방법') + p(detail.explanation)
      + heading('안전한 범위에서 확인할 항목') + list(a.checks, true)
      + p('보이지 않는 장치는 열지 말고 현장 점검에 맡겨 주세요.')
      + heading('관찰 결과에 따른 다음 단계')
      + `<table><caption>${xml(a.title)} — 상황별 확인과 전달</caption><thead><tr><th>관찰한 상황</th><th>다음 행동</th></tr></thead><tbody>${detail.comparisons.map(r => `<tr><th>${xml(r.situation)}</th><td>${xml(r.nextStep)}</td></tr>`).join('')}</tbody></table>`
      + heading('판단과 다음 단계') + p(a.decision) + `<aside><h3>${xml(category.title)} 안내의 적용 범위</h3>${p(category.introduction)}</aside>`
      + caseRecord
      + heading('담당자에게 전달할 자료') + list(a.handoff)
      + p('사진과 메모에서 얼굴·출입 비밀번호·카드 정보는 가려 주세요.')
      + '<h3>메모 작성 예시</h3>' + p(a.example)
      + '<h3>상담할 때 확인할 질문</h3>' + p(detail.question)
      + `<p><a href="tel:${MAIN_PHONE.replaceAll('-', '')}">전화 상담 ${MAIN_PHONE}</a> · <a href="${abs('/contact/#inquiry')}">상담 방법 보기</a></p></article>`;
    return html;
    }).join('');
    const detached = detachedHandbookTopics(group.slug);
    const links = detached.length
      ? heading('상황별 개별 안내') + `<ul>${detached.map(a => `<li><a href="${xml(abs(handbookPath(a.slug)))}">${xml(a.title)}</a></li>`).join('')}</ul>`
      : '';
    return { path, title: group.title, html: `<article><h1>${xml(group.title)}</h1>${p(group.answer)}${bodies}${links}</article>`, published: group.publishedAt, updated: contentLastmod(record).toISOString(), creator: BRAND };
  });
}

export function caseFeedItems(): FeedItem[] {
  const photographed = publicCases().map(record => {
    const path = `/cases/${record.id}/`;
    const page = recordByPath(path)!;
    const title = `${record.place} · ${record.title}`;
    const detail = CASE_DETAILS[record.id];
    const decision = CASE_DECISION_LINKS[record.id];
    const links = decision?.links.filter(link => isPublic(recordByPath(link.href))) ?? [];
    const decisionBody = decision && links.length
      ? heading('비슷한 현장의 견적에서 무엇을 확인하나요?') + p(decision.description)
        + `<ul>${links.map(link => `<li><a href="${xml(abs(link.href))}">${xml(link.label)}</a></li>`).join('')}</ul>`
      : '';
    const facts = detail ? heading('이 현장의 작업 범위') + p(detail.explanation)
      + `<dl>${detail.facts.map(([label, value]) => `<dt>${xml(label)}</dt><dd>${xml(value)}</dd>`).join('')}</dl>`
      + heading('비슷한 현장을 상담할 때') + p(detail.preparation) : '';
    const html = `<article><h1>${xml(title)}</h1><figure><img src="${xml(abs(record.img))}" alt="${xml(title)}"/>`
      + (detail ? `<figcaption>${xml(detail.caption)}</figcaption>` : '') + '</figure>'
      + heading(record.kind === 'repair' ? '증상' : '설치 요청') + p(record.sym)
      + heading('점검') + p(record.check) + heading('조치') + p(record.act) + heading('결과') + p(record.res)
      + heading('현장 정보') + p(`${record.city} · ${record.brand} · ${record.svcT}`) + facts + decisionBody + '</article>';
    return { path, title, html, published: page.publishedAt, updated: contentLastmod(page).toISOString() };
  });
  const archived = publicAreaCases().map(record => {
    const path = areaCasePath(record.slug);
    const page = recordByPath(path)!;
    const html = `<article><h1>${xml(record.title)}</h1>${p(record.summary)}`
      + heading('설치 요청') + p(record.request) + heading('현장 확인과 작업') + p(record.work)
      + heading('시공 사양') + `<dl>${record.facts.map(([label, value]) => `<dt>${xml(label)}</dt><dd>${xml(value)}</dd>`).join('')}</dl>`
      + heading('비슷한 현장에서 상담할 때') + list(record.handoff) + p(record.source) + '</article>';
    return { path, title: record.title, html, published: page.publishedAt, updated: contentLastmod(page).toISOString() };
  });
  const branch = publicBranchCases.map(record => {
    const path = branchCasePath(record.slug);
    const page = recordByPath(path)!;
    const html = `<article><h1>${xml(record.title)}</h1>${p(record.summary)}`
      + heading('현장 점검과 작업 범위') + p(record.work) + heading('작업 뒤 확인한 내용') + p(record.result)
      + heading('비슷한 현장에서 상담할 때') + p(record.handoff)
      + `<p><a href="${xml(record.source)}">제이앤디시스템 화성점 원문과 현장 사진 보기</a></p></article>`;
    return { path, title: record.title, html, published: page.publishedAt, updated: contentLastmod(page).toISOString() };
  });
  return [...photographed, ...archived, ...branch];
}

export function equipmentFeedItems(): FeedItem[] {
  return publicEquipment.map(item => {
    const path = equipmentPath(item.slug);
    const record = recordByPath(path)!;
    const [sourceTitle, sourceUrl] = equipmentSource(item.source);
    const html = `<article><h1>${xml(item.title)}</h1>${p(answerSummary(item.summary, item.fact, item.decision))}`
      + heading('제조사 자료에서 확인할 항목') + definitions([
        { label: '모델 표기', value: item.model }, { label: '제조사 확인 항목', value: item.fact }, ...(item.specs ?? []),
      ])
      + `<p><a href="${xml(sourceUrl)}">${xml(sourceTitle)}</a></p>`
      + heading('현장에서 구분할 상황') + p(item.decision)
      + (item.application ? heading(item.application.question) + item.application.paragraphs.map(p).join('') : '')
      + heading('점검 요청에 전달할 자료') + list(item.checklist)
      + heading(`${item.model} 점검과 교체를 맡길 때 무엇을 구분하나요?`) + definitions(equipmentRequestDetails(item)) + '</article>';
    return { path, title: item.title, html, published: record.publishedAt, updated: contentLastmod(record).toISOString() };
  });
}

export function guideFeedItems(): FeedItem[] {
  return ALL_GUIDES.flatMap(guide => {
    const { record, lead, primary, faqs, notes } = guideEditorial(guide);
    if (!record || !isPublic(record) || record.indexPolicy !== 'index') return [];
    const detail = guide.detail?.paras ?? [];
    const comparison = guide.id === 'g04' ? heading(sensorComparison.heading) + p(sensorComparison.answer) + definitions(sensorComparison.rows)
      : guide.id === 'g18' ? heading(quoteComparison.heading) + p(quoteComparison.answer)
        + `<table><caption>${xml(quoteComparison.caption)}</caption><thead><tr>${quoteComparison.columns.map(label => `<th scope="col">${xml(label)}</th>`).join('')}</tr></thead><tbody>`
        + quoteComparison.rows.map(([label, ...values]) =>
          `<tr><th scope="row">${xml(label)}</th>${values.map(value => `<td>${xml(value)}</td>`).join('')}</tr>`).join('')
        + '</tbody></table>' : '';
    const cases = guide.caseIds.flatMap(id => {
      const entry = caseById(id);
      const path = `/cases/${id}/`;
      if (!entry || !isPublic(recordByPath(path))) return [];
      const label = `${entry.place} ${entry.title}`;
      return [`<figure><a href="${xml(abs(path))}"><img src="${xml(abs(entry.img))}" alt="${xml(label)}"/></a><figcaption>${xml(label)}</figcaption></figure>`];
    });
    const fieldExamples = caseEvidenceForPage(guide.path)
      .map(({ href, title, decision }) => `<h3><a href="${xml(abs(href))}">${xml(title)}</a></h3>${p(decision)}`);
    const practicalGuide = handbookArticle(handbookSlugByGuide[guide.id]);
    const html = `<article><h1>${xml(guide.h1)}</h1>${p(lead)}`
      + heading(primary.q) + p(primary.a) + comparison
      + notes.map(note => p(note.text) + `<p>${note.links.map(link => `<a href="${xml(abs(link.href))}">${xml(link.label)}</a>`).join(' · ')}</p>`).join('')
      + (detail.length ? heading('자세히 알아보기') + detail.map(p).join('') : '')
      + heading(guide.serviceIds[0] === 'install' ? '설치 조건과 선택 기준' : '확인할 항목')
      + definitions(guide.causes.map(({ t, d }) => ({ label: t, value: d })))
      + heading('안전하게 볼 수 있는 것') + list(guide.observe)
      + (guide.stop.length ? heading('여기서 멈추세요') + list(guide.stop) : '')
      + heading('전문가가 하는 진단') + list(guide.pro)
      + (practicalGuide ? heading('현장에서 준비할 자료')
        + `<p><a href="${xml(abs(handbookPath(practicalGuide.slug)))}">${xml(practicalGuide.title)}</a></p>` + p(practicalGuide.answer) : '')
      + (fieldExamples.length ? heading('이 조건과 비교할 현장 작업 기록') + fieldExamples.join('') : '')
      + (cases.length ? heading('관련 시공사례') + cases.join('') : '')
      + (faqs.length ? heading('자주 묻는 질문') + faqs.map(({ q, a }) => `<h3>${xml(q)}</h3>${p(a)}`).join('') : '') + '</article>';
    return [{ path: guide.path, title: guide.h1, html, published: record.publishedAt, updated: contentLastmod(record).toISOString(), creator: BRAND }];
  });
}

/** Input is the approved public snapshot, never the editable drafts collection. */
export function authoredFeedItems(pages: AuthoredPage[]): FeedItem[] {
  const existing = new Set(publicRecords().map(r => r.path));
  return pages.filter(page => ['published', 'publishing', 'error'].includes(page.status)
    && /^\/(?:cases|guides|services|areas)\/[a-z0-9/-]+\/$/.test(page.path) && !existing.has(page.path)).map(page => {
    const fields = FIELDS[page.type].map(f => ({ ...f, value: page.type === 'case' ? (f.key === 'res' ? publicCaseResult(page.fields[f.key] || '') : publicCaseText(page.fields[f.key] || '')) : page.fields[f.key] })).filter(f => f.value);
    const blocks = parseBody(page.type === 'case' ? publicCaseText(page.body) : page.body).map(b => b.t === 'h2' ? heading(b.text) : b.t === 'ul' ? list(b.items) : p(b.text)).join('');
    const photos = page.photos.map(photo => {
      const width = Math.max(...photo.sizes);
      if (!/^[a-z0-9]{12}$/.test(photo.id) || !Number.isFinite(width) || width <= 0) return '';
      return `<figure><img src="${abs(`/uploads/${photo.id}-${width}.webp`)}" alt="${xml(photo.alt)}" ${photo.w > 0 && photo.h > 0 ? `width="${photo.w}" height="${photo.h}"` : ''}/>${photo.caption ? `<figcaption>${xml(photo.caption)}</figcaption>` : ''}</figure>`;
    }).join('');
    return { path: page.path, title: page.title, published: page.publishedAt || page.createdAt, updated: page.updatedAt,
      html: `<article><h1>${xml(page.title)}</h1>${p(page.summary)}${fields.map(f => heading(f.label) + p(f.value)).join('')}${blocks}${photos}</article>` };
  });
}

function topicFeedItems(now: number): FeedItem[] {
  return visibleTopics(now).map(guide => {
    const { comparison } = guide;
    const table = `<table><caption>${xml(comparison.caption)}</caption><thead><tr>${comparison.columns.map(label => `<th scope="col">${xml(label)}</th>`).join('')}</tr></thead><tbody>`
      + comparison.rows.map(row => `<tr><th scope="row">${xml(row.condition)}</th><td>${xml(row.decision)} <a href="${xml(abs(guide.evidence[row.source].path))}">${xml(guide.evidence[row.source].title)}</a></td></tr>`).join('')
      + '</tbody></table>';
    const evidence = guide.evidence.map(item => `<h3><a href="${xml(abs(item.path))}">${xml(item.title)}</a></h3>${p(item.observation)}`).join('');
    const faq = guide.faqs.map(item => `<h3>${xml(item.q)}</h3>${p(item.a)}`).join('');
    const html = `<article><h1>${xml(guide.title)}</h1>${p(guide.summary)}${heading(guide.question)}${p(guide.answer)}${table}`
      + heading('현장 상담 준비') + list(guide.checklist) + heading('현장 근거') + evidence + heading('자주 묻는 질문') + faq + '</article>';
    const updated = new Date(Math.max(Date.parse(guide.updatedAt), Date.parse(guide.publishedAt!))).toISOString();
    return { path: topicGuidePath(guide.parentHubSlug, guide.slug), title: guide.title, html, published: guide.publishedAt, updated, creator: BRAND };
  });
}

function priorityFeedItems(): FeedItem[] {
  const paths = new Set<string>(priorityRegions.flatMap(region => [region.hub, ...priorityFeatured(region).slice(0, 2).map(place => place.path)]));
  return priorityRegionRecords().filter(item => paths.has(item.path)).map(item => {
    const title = item.primaryIntent.split(/\s+[—·|]\s+/u)[0];
    const image = serpImage(item.path);
    const html = `<article><h1>${xml(title)}</h1>${p(item.answerLead || title)}`
      + (image ? `<img src="${xml(abs(image.square))}" alt="${xml(title + ' ' + MAIN_PHONE)}"/>` : '')
      + `<p><a href="${xml(abs(item.path))}">출장 지역별 점검·실측 안내</a></p></article>`;
    return { path: item.path, title, html, published: item.publishedAt || item.updatedAt,
      updated: contentLastmod(item).toISOString() };
  });
}

export function renderRss(pages: AuthoredPage[] = [], now = Date.now()): string {
  const rssItemLimit = 100;
  const authored = authoredFeedItems(pages).filter(item => !item.published || Date.parse(item.published) <= now);
  const authoredPaths = new Set(authored.map(item => item.path));
  const items = [...handbookFeedItems(), ...caseFeedItems(), ...equipmentFeedItems(), ...guideFeedItems(), ...authored, ...priorityFeedItems(), ...topicFeedItems(now)]
    .filter(item => !item.published || Date.parse(item.published) <= now)
    .sort((a, b) => Number(authoredPaths.has(b.path)) - Number(authoredPaths.has(a.path)) || date(b.updated).getTime() - date(a.updated).getTime() || a.path.localeCompare(b.path));
  const selected: string[] = [], seen = new Set<string>();
  let bytes = 0;
  for (const item of items) {
    if (selected.length >= rssItemLimit) break;
    if (seen.has(item.path)) continue;
    const url = xml(abs(item.path));
    const publicationDate = item.published ? `<pubDate>${koreanRssDate(item.published)}</pubDate>` : '';
    const creator = item.creator ? `<dc:creator>${xml(item.creator)}</dc:creator>` : '';
    const entry = `<item><title>${xml(item.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid>${publicationDate}${creator}<atom:updated>${date(item.updated).toISOString()}</atom:updated><description>${cdata(item.html)}</description><content:encoded>${cdata(item.html)}</content:encoded></item>`;
    const size = Buffer.byteLength(entry, 'utf8');
    // Keep complete bodies and stay comfortably below Naver's 10 MB submission limit.
    if (bytes + size > 9_000_000) break;
    seen.add(item.path); bytes += size; selected.push(entry);
  }
  const updated = items[0] ? koreanRssDate(new Date(Math.max(...items.map(item => date(item.updated).getTime()))).toISOString()) : undefined;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>${xml(RSS_TITLE)}</title><link>${SITE_URL}/</link><description>자동문 설치·점검·수리와 출입구 관리에 관한 검수된 안내 및 공개 글의 본문 전체</description><language>ko-KR</language><atom:link href="${abs(RSS_PATH)}" rel="self" type="application/rss+xml"/><atom:link rel="hub" href="https://pubsubhubbub.appspot.com/"/>${updated ? `<lastBuildDate>${updated}</lastBuildDate>` : ''}${selected.join('\n')}</channel></rss>\n`;
}
