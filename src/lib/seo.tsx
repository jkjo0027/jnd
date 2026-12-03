import { BRAND, MAIN_PHONE, abs } from '@/lib/site';
import { ORGANIZATION_ID, type SchemaNode } from '@/seo/entity-jsonld';
import { recordByPath } from '@/lib/registry';
import { contentLastmod } from '@/lib/lastmod';
import type { Metadata } from 'next';
import { searchDescription } from './search-description';
import { searchTitle } from './search-title';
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
  '/services/install/': {
    title: '자동문 설치 방법과 시공 절차 | 제이앤디시스템',
    description: '상가·사무실 자동문 설치 방법을 출입구 실측부터 편개·양개·이중슬라이딩 선택, 자재 발주, 시공과 안전 시험 순서로 안내합니다. 기존 여닫이문을 교체할 때 필요한 이동 공간과 바닥 마감, 설치 후 1년 무상 A/S도 확인하세요.',
  },
  '/guides/g04/': {
    title: '자동문 센서 인식 불량과 점검 기준 | 제이앤디시스템',
  },
  '/guides/g18/': {
    title: '자동문 설치 비용과 견적 항목 | 제이앤디시스템',
  },
};

type PreferredImage = { src: string; alt: string; width?: number; height?: number };

export function pageMeta(o: { title: string; description: string; descriptionContext?: (string | undefined)[]; path: string; image?: PreferredImage; article?: boolean; noindex?: boolean }): Metadata {
  const url = abs(o.path);
  const focused = focusedSearchPages[o.path];
  const title = searchTitle(focused?.title ?? o.title, o.path);
  const authored = recordByPath(o.path)?.answerLead;
  const preferred = articleSnippets[o.path] ?? authored ?? focused?.description ?? searchSummaries[o.path];
  const description = searchDescription(preferred ?? o.description,
    ...(preferred ? [o.description] : []), ...(o.descriptionContext ?? []));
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
