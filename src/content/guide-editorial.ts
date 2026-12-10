import type { Guide } from './guides';
import { answerSummary } from '@/lib/search-description';
import { recordByPath } from '@/lib/registry';

type GuideNote = {
  text: string;
  links: { href: string; label: string }[];
};

const notes: Record<string, GuideNote[]> = {
  g01: [{
    text: '접수 사진을 준비할 때는 얼굴과 출입 정보를 가려 주세요. 문의 자료의 보관·파기 기준은 개인정보처리방침에서 확인할 수 있습니다.',
    links: [{ href: '/privacy/', label: '개인정보처리방침' }],
  }],
  g03: [{
    text: '반복 개폐가 시작되는 위치를 기록해 두세요. 고장 원인 판별기에서 증상을 선택하면 상담할 내용을 정리할 수 있습니다.',
    links: [{ href: '/#diagnose', label: '고장 원인 판별기' }],
  }],
  g04: [{
    text: '사람이 지나가는 중 문이 닫히거나 문짝에 접촉했다면 통행을 관리하고 점검을 요청하세요. 금천구 현장에서는 렌즈를 교체한 뒤 닫힘 중 재개방을 확인했습니다.',
    links: [{ href: '/cases/c2/', label: '금천구 빌라 안전센서 렌즈 교체 기록' }],
  }, {
    text: '현대 센서가 기울어 보인다면 상부센서 고정 가이드의 제품 표시와 현재 부착 상태를 대조해 주세요.',
    links: [{ href: '/equipment/parts/384/', label: '현대 상부센서 고정 가이드' }],
  }, {
    text: '실내 퇴실 버튼에서만 반응이 없던 수원 영통 지식산업센터는 기존 유선 장치를 확인한 뒤 PS-100 근접터치를 설치했습니다. 한쪽 입력만 끊길 때 점검 부위를 좁힌 기록입니다.',
    links: [{ href: '/cases/suwon-industrial-center-ps100/', label: '수원 지식산업센터의 유선 근접터치 교체 기록' }],
  }],
  g12: [{
    text: '레일 지지 상태에 이상이 있을 때는 고정 부속의 모델과 결합 상태도 담당자에게 확인받으세요.',
    links: [{ href: '/equipment/parts/497/', label: '태양 레일 고정 클립 브라켓' }],
  }],
  g18: [{
    text: '견적서 두 장의 합계가 다르면 철거·마감, 전원 공사, 유지할 장치의 범위부터 대조하세요. 신규 설치와 기존 문 교체는 현장에서 확인할 항목이 달라집니다.',
    links: [
      { href: '/cases/c7/', label: '경기광주 상가 신규 설치 기록' },
      { href: '/cases/c6/', label: '안양 상가 여닫이문 교체 기록' },
    ],
  }],
  g20: [{
    text: '수원 평동 사무실은 기존 여닫이문의 열림 반경이 보행 통로와 사무실 가구 배치에 각각 어떤 제약을 주는지 확인했습니다. 출입구 정면 치수와 함께 문 옆 벽과 가구 위치도 사진에 담아 두세요.',
    links: [
      { href: '/cases/suwon-office-new-sliding-door/', label: '수원 평동 사무실 슬라이딩 자동문 시공 기록' },
      { href: '/services/b2b/', label: '목공·금속·시설팀의 자동문 시공 인계 기준' },
    ],
  }],
};

export function guideEditorial(guide: Guide) {
  const record = recordByPath(guide.path);
  return {
    record,
    lead: record?.answerLead ?? answerSummary(guide.answer, guide.detail?.paras[0], guide.causes[0]?.d),
    primary: { q: guide.question, a: guide.answer },
    faqs: (guide.detail?.faq ?? []).filter(entry => entry.q !== guide.question),
    notes: notes[guide.id] ?? [],
  };
}
