import type { SchemaNode } from '@/seo/entity-jsonld';

export type LocalQuestion = { question: string; answer: string };

export function localFaqEntity(questions: LocalQuestion[]): SchemaNode[] {
  return questions.length ? [{
    '@type': 'FAQPage',
    mainEntity: questions.map(({ question, answer }) => ({
      '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }] : [];
}

export default function LocalQuestions({ questions }: { questions: LocalQuestion[] }) {
  if (!questions.length) return null;
  return <section className="local-questions" aria-label="지역 출장 자주 묻는 질문">
    <h2>지역 출장 자주 묻는 질문</h2>
    <dl>{questions.map(({ question, answer }) => <div key={question}><dt>{question}</dt><dd>{answer}</dd></div>)}</dl>
  </section>;
}
