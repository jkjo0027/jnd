import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import Breadcrumb from '@/components/Breadcrumb';
import ContactForm from '@/components/ContactForm';
import { pageMeta } from '@/lib/seo';
import { ops } from '@/lib/registry';
import { smsPhone } from '@/lib/gate';

export const metadata: Metadata = pageMeta({
  title: '문의 남기기 | 자동문 수리·설치 상담 접수 | 제이앤디시스템',
  description: '자동문이 안 열리거나 새 출입문을 설치하려면 이름과 연락처, 현장 위치, 증상을 남겨 주세요. 문의에는 문 전체 모습과 밖에서 보이는 모델 표기를 준비하면 도움이 됩니다. 전화 상담은 평일 오전 8시부터 오후 6시까지입니다.',
  path: '/contact/',
});

export default function Contact() {
  return (
    <PublicShell>
      <main className="page-form contact">
        <Breadcrumb items={[{ name: '홈', path: '/' }, { name: '문의 남기기', path: '/contact/' }]} />
        <ContactForm testMode={process.env.CONTACT_MODE !== 'live'} attachments={!!ops.contactAttachments && process.env.CONTACT_ATTACHMENTS === 'on'} smsPhone={smsPhone()} retention={ops.privacyRetentionDays ? `${ops.privacyRetentionDays}일` : null} />
        <section aria-labelledby="consult-preparation">
          <h2 id="consult-preparation">문의 전에 무엇을 준비하면 좋을까요?</h2>
          <p>방문 위치와 출입문이 쓰이는 곳을 먼저 알려 주세요. 같은 건물에 자동문이 여러 대라면 공동현관, 건물 후문, 매장 안쪽 출입문처럼 어느 문에서 문제가 생겼는지 함께 적어 주세요. 시설 출입 절차나 작업하기 어려운 시간이 있다면 일정 상담에 알려 주시면 됩니다.</p>
          <h3>수리 접수</h3>
          <p>문이 열리기 시작할 때 멈추는지, 닫히는 도중 다시 열리는지, 안과 밖 중 한쪽 버튼만 반응하지 않는지 알려 주세요. 반복되는 경우에는 문제가 처음 보인 시간과 이미 진행한 수리·교체 내역을 적어 주세요. 안에서 보이는 배선이나 기계 부품을 확인하려고 커버를 열 필요는 없습니다.</p>
          <p><Link href="/guides/">증상별로 안전하게 확인할 항목</Link></p>
          <p>증상을 설명하기 어렵다면 <Link href="/#diagnose">30초 자동문 고장 판별기</Link>로 관찰한 동작을 정리해 주세요.</p>
          <h3>설치·교체 문의</h3>
          <p>현재 문이 있는지와 문짝이 열리는 방향, 출입구 전체와 양쪽 공간이 보이는 사진, 희망 공사 시점을 준비해 주세요. 인테리어 공사 중이라면 문틀과 바닥 마감의 예정일도 도움이 됩니다. 설치 가능 규격과 작업 범위는 현장을 실측한 뒤 확인합니다.</p>
          <p><Link href="/services/install/">실측부터 시운전까지 자동문 설치 절차</Link></p>
          <p>사진에 입주자의 얼굴, 카드 번호, 출입 비밀번호가 보인다면 가린 뒤 보내 주세요. 위험한 움직임이나 유리 파손이 보이면 경로를 비우고 시설 관리자에게 알려 주세요.</p>
          <p>상담 시간과 사업자 정보는 <Link href="/about/">제이앤디시스템 업체 안내</Link>에서, 비용과 무상 A/S는 <Link href="/faq/">자주 묻는 질문</Link>에서 확인할 수 있습니다.</p>
        </section>
      </main>
    </PublicShell>
  );
}
