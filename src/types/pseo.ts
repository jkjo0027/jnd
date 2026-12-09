export interface TopicHub {
  slug: string;
  title: string;
  summary: string;
}

export interface TopicGuide {
  slug: string;
  parentHubSlug: string;
  title: string;
  primaryKeyword: string;
  searchIntent: string;
  summary: string;
  question: string;
  answer: string;
  comparison: { caption: string; columns: [string, string]; rows: { condition: string; decision: string; source: number }[] };
  checklist: string[];
  evidence: { title: string; path: string; observation: string }[];
  faqs: { q: string; a: string }[];
  relatedSpokeSlugs: string[];
  review: 'draft' | 'approved';
  verifiedBy: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface TopicCatalog {
  hubs: TopicHub[];
  guides: TopicGuide[];
}
