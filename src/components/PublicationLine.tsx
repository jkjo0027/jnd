import { BRAND } from '@/lib/site';

const displayDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });

export default function PublicationLine({ publishedAt, modifiedAt }: { publishedAt?: string; modifiedAt?: string }) {
  const date = (value: string) => <time dateTime={value}>{displayDate.format(new Date(value))}</time>;
  return <p className="au-meta">
    작성 {BRAND}
    {publishedAt && <> · 최초 발행 {date(publishedAt)}</>}
    {modifiedAt && <> · 최종 수정 {date(modifiedAt)}</>}
  </p>;
}
