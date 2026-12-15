import { serpImage } from '@/lib/serp-image';
import { EXTERNAL_LINKS } from '@/content/external-links';
import { SVCS } from '@/content/site-data';
import { abs, BRAND, HEADQUARTERS, INFO, MAIN_PHONE, OFFICE_HOURS, SEARCH_SITE_NAME, SITE_URL } from '@/lib/site';

export type SchemaNode = { '@type': string | string[]; [key: string]: unknown };
export type BreadcrumbItem = { name: string; path: string };
export const ORGANIZATION_ID = abs('/#org');
const WEBSITE_ID = abs('/#website');

function organization(): SchemaNode {
  return {
    '@type': ['Organization', 'HomeAndConstructionBusiness'],
    '@id': ORGANIZATION_ID,
    name: SEARCH_SITE_NAME,
    alternateName: [BRAND, 'J&D SYSTEM'],
    url: abs('/'),
    telephone: '+82-' + MAIN_PHONE,
    image: abs('/og.png'),
    logo: abs('/icon.svg'),
    vatID: INFO.biz,
    taxID: INFO.biz,
    address: {
      '@type': 'PostalAddress',
      streetAddress: HEADQUARTERS.streetAddress,
      addressLocality: HEADQUARTERS.addressLocality,
      addressRegion: HEADQUARTERS.addressRegion,
      addressCountry: HEADQUARTERS.addressCountry,
    },
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      ...OFFICE_HOURS,
    }],
    sameAs: EXTERNAL_LINKS.filter(link => link.id === 'PL01').map(link => link.href),
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+82-' + MAIN_PHONE,
      contactType: 'customer service',
      availableLanguage: ['ko'],
      url: abs('/contact/'),
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: '자동문 설치·수리 서비스',
      itemListElement: SVCS.map(s => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.f || s.t, url: abs(s.route), provider: { '@id': ORGANIZATION_ID } },
      })),
    },
    areaServed: ['경기도', '서울특별시', '천안시', '아산시', '청주시', '세종특별자치시', '대전광역시'],
    foundingDate: '2018-01-16',
    knowsAbout: ['자동문 설치', '자동문 수리', '자동문 센서', '자동문 컨트롤러', '자동문 스위치'],
  };
}

export function faqJsonLd(faqs: { q: string; a: string }[]): SchemaNode[] {
  if (!faqs.length) return [];
  return [{
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ q, a }) => ({
      '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }];
}

export function buildEntityJsonLd(input: {
  path: string;
  name: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  entities?: SchemaNode[];
}) {
  const url = abs(input.path);
  const card = serpImage(input.path);
  const authoredCase = /^\/cases\/cs-\d{8}-[a-f0-9]{8}\/$/u.test(input.path);
  const image = card
    ? { '@type': 'ImageObject', url: abs(card.og), width: 1200, height: card.ogHeight, caption: card.alt }
    : authoredCase ? { '@type': 'ImageObject', url: abs(`/case-search-image/${input.path.split('/')[2]}/og.png`), width: 1200, height: 630, caption: input.name }
    : undefined;
  const pageId = url + '#webpage';
  const breadcrumbs = input.breadcrumbs ?? [];
  const breadcrumb = breadcrumbs.length > 1 ? {
    '@type': 'BreadcrumbList',
    '@id': url + '#breadcrumb',
    itemListElement: breadcrumbs.map(({ name, path }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item: abs(path),
    })),
  } : undefined;
  const entities = (input.entities ?? []).map(entity => {
    const type = entity['@type'];
    return {
      '@id': url + (type === 'FAQPage' ? '#faq' : '#detail'),
      ...entity,
      ...(image && !entity.image && [type].flat().some(t => /Article$/.test(t)) ? { image } : {}),
      mainEntityOfPage: { '@id': pageId },
    };
  });
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization(),
      {
        '@type': 'WebSite', '@id': WEBSITE_ID, url: SITE_URL + '/', name: SEARCH_SITE_NAME,
        alternateName: [BRAND, '제이앤디시스템 자동문', 'jndsystem.kr'], inLanguage: 'ko-KR', publisher: { '@id': ORGANIZATION_ID },
      },
      {
        '@type': 'WebPage', '@id': pageId, url, name: input.name,
        ...(input.description ? { description: input.description } : {}),
        ...(image ? { primaryImageOfPage: image } : {}),
        isPartOf: { '@id': WEBSITE_ID }, about: { '@id': ORGANIZATION_ID }, inLanguage: 'ko-KR',
        ...(breadcrumb ? { breadcrumb: { '@id': breadcrumb['@id'] } } : {}),
        ...(entities.length ? { mainEntity: entities.map(node => ({ '@id': node['@id'] })) } : {}),
      },
      ...(breadcrumb ? [breadcrumb] : []),
      ...entities,
    ],
  };
}
