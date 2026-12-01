import { BRAND, MAIN_PHONE, abs } from '@/lib/site';
import { ORGANIZATION_ID, type SchemaNode } from '@/seo/entity-jsonld';
import { recordByPath } from '@/lib/registry';
import { contentLastmod } from '@/lib/lastmod';
import type { Metadata } from 'next';
import { searchDescription } from './search-description';
import { searchTitle } from './search-title';

const searchSummaries: Record<string, string> = {
  '/services/motor/': '자동문 모터·컨트롤러 이상으로 생기는 반복 개폐와 소음의 진단, 설정 초기화·교체 범위를 안내합니다.',
  '/guides/g20/': '상가 자동문 설치 전 출입구 폭, 전원, 간판·조명 간섭, 인테리어 공정과 스위치 선택을 확인하세요.',
  '/guides/g22/': '약국 자동문 설치 시 편개형 선택, 감지 범위, 대기시간, 간판 조명과 야간 잠금의 확인 기준을 안내합니다.',
  '/guides/': '자동문 안 열림·반복 개폐·센서 오작동·소음의 원인과 안전하게 확인할 항목, 전문가 점검이 필요한 신호를 안내합니다.',
  '/faq/': '자동문 고장 원인, 수리 비용 기준, 출장 지역과 상담 시간, 타사 제품 수리와 설치 후 A/S에 답합니다.',
};

type PreferredImage = { src: string; alt: string; width?: number; height?: number };

export function pageMeta(o: { title: string; description: string; path: string; image?: PreferredImage; article?: boolean; noindex?: boolean }): Metadata {
  const url = abs(o.path);
  const title = searchTitle(o.title, o.path);
  const description = searchDescription(searchSummaries[o.path] || o.description);
  const image = o.image ?? { src: '/og.png', alt: `${BRAND} 자동문 설치·수리`, width: 1200, height: 630 };
  const { src, ...imageProperties } = image;
  const socialImage = { url: abs(src), ...imageProperties };
  return {
    title: { absolute: title }, description,
    alternates: { canonical: url, types: { 'application/rss+xml': abs('/rss.xml') } },
    robots: o.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title, description, url, siteName: BRAND, locale: 'ko_KR', type: o.article ? 'article' : 'website', images: [socialImage] },
    twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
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
}): SchemaNode {
  const record = recordByPath(article.path);
  const publishedAt = article.publishedAt ?? record?.publishedAt;
  const modifiedAt = article.modifiedAt ?? (record ? contentLastmod(record).toISOString() : undefined);
  const mentions = article.mentions?.filter(Boolean);
  return {
    '@type': 'Article', '@id': abs(article.path) + '#article',
    headline: article.headline, description: article.description, articleSection: article.section, inLanguage: 'ko-KR',
    author: { '@id': ORGANIZATION_ID }, publisher: { '@id': ORGANIZATION_ID },
    ...(article.image ? { image: abs(article.image) } : {}),
    ...(publishedAt ? { datePublished: publishedAt } : {}),
    ...(modifiedAt && (!publishedAt || Date.parse(modifiedAt) >= Date.parse(publishedAt)) ? { dateModified: modifiedAt } : {}),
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
