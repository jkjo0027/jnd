import { BRAND } from '@/lib/site';

const displayDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });

export default function PublicationLine({ createdAt, publishedAt, modifiedAt, reviewedAt }: {
  createdAt?: string; publishedAt?: string; modifiedAt?: string; reviewedAt?: string;
}) {
  const date = (value: string) => <time dateTime={value}>{displayDate.format(new Date(value))}</time>;
  return <p className="au-meta">
    작성 {BRAND}
    {createdAt && <> · 작성일 {date(createdAt)}</>}
    {publishedAt && <> · 최초 발행 {date(publishedAt)}</>}
    {modifiedAt && <> · 최종 수정 {date(modifiedAt)}</>}
    {reviewedAt && <> · 검토일 {date(reviewedAt)}</>}
  </p>;
}
