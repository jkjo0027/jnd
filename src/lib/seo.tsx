import { BRAND, MAIN_PHONE, RSS_ALTERNATES, SEARCH_SITE_NAME, abs } from '@/lib/site';
import { ORGANIZATION_ID, type SchemaNode } from '@/seo/entity-jsonld';
import { recordByPath } from '@/lib/registry';
import { publicationDates, type PublicationDates } from '@/lib/lastmod';
import type { Metadata } from 'next';
import { searchDescription } from './search-description';
import { searchTitle } from './search-title';
import { serpImage } from './serp-image';
import snippets from '@/content/search-snippets.json';

const searchSummaries: Record<string, string> = {
  '/services/motor/': '자동문 모터·컨트롤러 이상으로 생기는 반복 개폐와 소음의 진단, 설정 초기화·교체 범위를 안내합니다.',
  '/guides/g20/': '상가 자동문 설치 전 출입구 폭, 전원, 간판·조명 간섭, 인테리어 공정과 스위치 선택을 확인하세요.',
  '/guides/g22/': '약국 자동문 설치 시 편개형 선택, 감지 범위, 대기시간, 간판 조명과 야간 잠금의 확인 기준을 안내합니다.',
};
const articleSnippets: Record<string, string> = snippets;

const focusedSearchPages: Record<string, { title?: string; description?: string }> = {
  '/areas/seoul/': {
    description: '서울 25개 자치구의 상가·사무실·공용현관 자동문 수리와 설치를 안내합니다. 가까운 구의 출장 안내를 열어 현장에서 먼저 확인할 증상과 설치 전에 준비할 사진을 확인하세요. 금천구 안전센서와 용산구 구동부 점검 기록도 함께 볼 수 있습니다.',
  },
  '/': {
    description: '제이앤디시스템은 평택 본사에서 서울·경기의 상가·사무실·공용현관 자동문을 설치하고 수리합니다. 신규 설치는 출입구 실측과 견적, 시공 뒤 1년 무상 A/S까지 안내합니다. 작동 이상은 센서·스위치·모터를 점검한 뒤 교체 범위를 확인합니다.',
  },
};

type PreferredImage = { src: string; alt: string; width?: number; height?: number };

export function pageMeta(o: { title: string; description: string; descriptionContext?: (string | undefined)[]; path: string; image?: PreferredImage; article?: boolean; dates?: PublicationDates; noindex?: boolean; authored?: boolean; explicitDescription?: boolean }): Metadata {
  const url = abs(o.path);
  const record = recordByPath(o.path);
  const focused = focusedSearchPages[o.path];
  const originalTitle = searchTitle(focused?.title ?? o.title, o.path);
  const topic = originalTitle.startsWith(BRAND + ' | ')
    ? originalTitle.slice(BRAND.length + 3) : originalTitle;
  const budget = 42 - MAIN_PHONE.length - 3;
  const heading = topic.length > budget ? topic.split(/\s*[|—]\s*/u)[0] : topic;
  const boundary = heading.lastIndexOf(' ', budget + 1);
  const shortTitle = heading.length > budget ? heading.slice(0, boundary >= 20 ? boundary : budget).trimEnd() : heading;
  const staticTitle = originalTitle.includes(MAIN_PHONE) ? originalTitle
    : o.path.startsWith('/equipment/') ? `${MAIN_PHONE} · ${originalTitle}` : `${shortTitle} · ${MAIN_PHONE}`;
  const authoredTitle = o.title.replace(new RegExp(`(?:\\s*[·|]\\s*)?${MAIN_PHONE}`, 'gu'), '').trim().replace(/[·|\s]+$/u, '');
  const title = o.authored ? `${authoredTitle || o.title} · ${MAIN_PHONE}` : staticTitle;
  const authored = record?.answerLead;
  const preferred = articleSnippets[o.path] ?? authored ?? focused?.description ?? searchSummaries[o.path];
  const phonePattern = new RegExp(`(?:☎\\s*|대표전화\\s*|대표번호\\s*|전화 상담\\s*|상담\\s*)?${MAIN_PHONE}`, 'gu');
  const clean = (value?: string) => value?.replace(phonePattern, '').replace(/\s+([.!?])/gu, '$1').trim();
  const generatedDescription = searchDescription(`상담 ${MAIN_PHONE}. ${clean(preferred ?? o.description) ?? ''}`,
    ...(preferred ? [clean(o.description)] : []), ...(o.descriptionContext ?? []).map(clean));
  const description = o.authored && o.explicitDescription && o.description.length <= 160
    ? (generatedDescription.includes(clean(o.description) ?? '') ? generatedDescription : o.description.trim()) : generatedDescription;
  const card = serpImage(o.path);
  const fieldArticle = o.article && o.path.startsWith('/cases/');
  const cardImage = card && {
    src: card.og, alt: title + ' · ' + card.alt + ' · 대표번호 ' + MAIN_PHONE, width: 1200, height: card.ogHeight, type: 'image/jpeg',
  };
  const image = fieldArticle
    ? (cardImage ?? (o.path.startsWith('/cases/cs-') ? { src: `/case-search-image/${o.path.split('/')[2]}/og.png`, alt: title, width: 1200, height: 630 } : o.image))
    : cardImage ?? o.image ?? { src: '/og.png', alt: `${BRAND} 자동문 설치·수리`, width: 1200, height: 630 };
  const { src, ...imageProperties } = image ?? {};
  const socialImages = src ? [{ url: abs(src), ...imageProperties }] : undefined;
  const noindex = o.noindex || record?.indexPolicy === 'noindex';
  const { publishedAt, modifiedAt } = o.article ? publicationDates(record, o.dates) : {};
  const openGraph = { title, description, url, siteName: SEARCH_SITE_NAME, locale: 'ko_KR', images: socialImages ?? [] };
  return {
    title: { absolute: title }, description,
    alternates: { canonical: url, types: RSS_ALTERNATES },
    robots: noindex ? { index: false, follow: false } : {
      index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large', 'max-video-preview': -1,
    },
    openGraph: o.article
      ? { ...openGraph, type: 'article', publishedTime: publishedAt, modifiedTime: modifiedAt }
      : { ...openGraph, type: 'website' },
    twitter: { card: socialImages ? 'summary_large_image' : 'summary', title, description, images: socialImages ?? [] },
  };
}

/** Markup for published field records whose author is the company. */
export function fieldArticleJsonLd(article: {
  path: string;
  headline: string;
  description: string;
  section: string;
  image?: string;
  publishedAt?: string;
  modifiedAt?: string;
  mentions?: string[];
  location?: string;
  about?: string;
}): SchemaNode {
  const { publishedAt, modifiedAt } = publicationDates(recordByPath(article.path), article);
  const mentions = article.mentions?.filter(Boolean);
  return {
    '@type': 'Article', '@id': abs(article.path) + '#article',
    headline: article.headline, description: article.description, articleSection: article.section, inLanguage: 'ko-KR',
    ...(/^\/(?:cases\/cs-|guides\/gd-)/u.test(article.path) ? { url: abs(article.path) } : {}),
    author: { '@id': ORGANIZATION_ID }, publisher: { '@id': ORGANIZATION_ID },
    ...(article.image ? { image: abs(article.image) } : {}),
    ...(publishedAt ? { datePublished: publishedAt } : {}),
    ...(modifiedAt ? { dateModified: modifiedAt } : {}),
    ...(article.location ? { contentLocation: { '@type': 'Place', name: article.location } } : {}),
    ...(article.about ? { about: { '@type': 'Thing', name: article.about } } : {}),
    ...(mentions?.length ? { mentions: mentions.map(name => ({ '@type': 'Thing', name })) } : {}),
  };
}
/** Matches the visible service lead and the verified business entity. */
export const serviceJsonLd = (s: { h1: string; lead: string; path: string }): SchemaNode => ({
  '@type': 'Service', '@id': abs(s.path) + '#service',
  name: s.h1, description: s.lead, url: abs(s.path), provider: { '@id': ORGANIZATION_ID },
  areaServed: ['서울특별시', '경기도', '천안시', '아산시', '청주시', '세종특별자치시', '대전광역시'],
  availableChannel: { '@type': 'ServiceChannel', serviceUrl: abs('/contact/'), servicePhone: { '@type': 'ContactPoint', telephone: '+82-' + MAIN_PHONE, availableLanguage: ['ko'] } },
});
export function JsonLd({ data }: { data: object | object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
