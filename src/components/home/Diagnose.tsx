'use client';

import Link from 'next/link';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import Icon from '@/components/Icon';

const symptoms = [
  { label: '다가가도 열리지 않음', part: '열림 감지센서·제어기 입력' },
  { label: '닫히다가 다시 열림', part: '안전센서·문짝 주행부' },
  { label: '버튼 한쪽만 반응하지 않음', part: '터치 스위치·수신기' },
  { label: '천천히 움직이거나 중간에 멈춤', part: '롤러·벨트·모터 구동부' },
  { label: '문짝이 부딪치거나 통행 중 닫힘', part: '안전 감지·주행 장치' },
];
const reactions = ['잠시 정상으로 돌아옴', '같은 증상이 계속됨', '아무 반응도 없었음', '전원을 다시 켠 적 없거나 모름'];
const lights = ['평소와 비슷함', '꺼져 있거나 평소와 다르게 깜빡임', '보이지 않거나 안전빔이 있는지 모름'];

function resultFor([symptom, reaction, light]: number[]) {
  if (symptom === 4) {
    return {
      part: symptoms[symptom].part,
      scope: '출입을 관리한 뒤 현장 점검을 받으세요. 감지, 문짝 고정과 레일을 확인한 뒤 부품 수리와 구동부 교체 범위를 정합니다.',
    };
  }
  if (reaction === 2 && symptom !== 2) {
    return { part: '전원 공급·제어기·구동부', scope: '전원과 다른 개방 입력부터 기사에게 점검받으세요. 불량 지점이 한 곳이면 단품 수리를, 제어기와 모터가 함께 손상됐거나 호환되지 않으면 세트 교체를 검토합니다.' };
  }
  if (light === 1 && (symptom === 0 || symptom === 1)) {
    return { part: '안전빔 렌즈·정렬·배선', scope: '표시등 의미는 모델마다 다릅니다. 구동부가 정상이고 이상이 렌즈나 센서에 국한되면 단품 수리를 검토합니다. 센서 신호와 주행 문제가 함께 나타나면 각각 확인한 뒤 범위를 정합니다.' };
  }
  if (symptom === 2) {
    return { part: symptoms[symptom].part, scope: '다른 위치의 버튼으로 문이 정상 작동하면 해당 스위치 또는 수신기의 단품 수리를 먼저 검토합니다. 교체 부품의 통신 방식과 모델 호환을 확인하세요.' };
  }
  if (symptom === 3) {
    return { part: symptoms[symptom].part, scope: '레일과 문짝이 온전하고 벨트나 롤러만 닳았다면 단품 교체가 가능할 수 있습니다. 레일 손상이나 모터·제어기 이상이 겹치면 구동부 수리 범위를 현장에서 확인합니다.' };
  }
  return { part: symptoms[symptom].part, scope: '동일 증상이 여러 입력에서 나타나는지 기사에게 알려주세요. 감지 부품만 이상이면 단품 수리를, 단종·비호환 또는 복수 부품 손상이 확인되면 세트 교체를 검토합니다.' };
}

const steps = [
  { prompt: '문이 어떻게 고장 났나요?', hint: '가장 가까운 증상을 골라 주세요.', options: symptoms.map(item => item.label) },
  { prompt: '전원이 돌아왔을 때 어땠나요?', hint: '이미 전원을 다시 켠 적이 있다면 당시 반응을 골라 주세요.', options: reactions },
  { prompt: '하단 안전빔 표시등은 어떤가요?', hint: '안전한 위치에서 이미 본 상태를 골라 주세요. 확인하기 어렵다면 모름을 선택하세요.', options: lights },
];

export default function Diagnose({ smsPhone, compact = false }: { smsPhone: string | null; compact?: boolean }) {
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const current = steps[answers.length];
  const result = current ? null : resultFor(answers);
  const progress = Math.min(answers.length + 1, steps.length);
  useLayoutEffect(() => {
    if (moveFocus.current) heading.current?.focus({ preventScroll: true });
  }, [answers]);
  function select(next: number[]) {
    moveFocus.current = true;
    setAnswers(next);
  }
  return (
    <section id="diagnose" aria-labelledby={titleId} className={compact ? 'diag diag-inline' : 'sec sec-g50 diag'}>
      <div className={compact ? undefined : 'wrap'}>
        <div>
          <h2 id={titleId} className="t">30초 자동문 고장 원인 판별기</h2>
          <p className="lede">관찰한 증상을 고르면 의심 부품과 수리 범위를 살펴볼 수 있어요. 사람이 지나갈 때 문이 닫히거나 문짝이 흔들리면 문 가까이에서 시험하지 말고 통행을 관리해 주세요.</p>
        </div>
        <div className="diag-card">
          <div className="head">
            {answers.length > 0 && <button type="button" className="back" aria-label="이전 단계" onClick={() => select(answers.slice(0, -1))}><Icon name="arrow-left" size={20}/></button>}
            <span className="k">{result ? '점검 결과' : '증상 확인'}</span>
            <progress className="diag-progress" value={progress} max={steps.length} aria-label="진단 단계"/>
            <span className="n">{progress} / {steps.length}</span>
          </div>
          <div className="body">
            {current && <div className="diag-step" key={answers.length}>
              <h3 ref={heading} tabIndex={-1}>{current.prompt}</h3>
              <p className="sub">{current.hint}</p>
              <div className="sym-list">
                {current.options.map((label, index) => <button type="button" key={label} className="sym-btn" onClick={() => select([...answers, index])}>
                  <span className="t">{label}</span><Icon name="chevron-right" className="ch"/>
                </button>)}
              </div>
            </div>}
            {result && <div className="diag-step diag-res">
              <h3 ref={heading} tabIndex={-1}>어디부터 점검할까요?</h3>
              <dl>
                <div><dt>우선 확인할 부품</dt><dd>{result.part}</dd></div>
                <div><dt>단품 수리와 세트 교체 판단</dt><dd>{result.scope}</dd></div>
                <div><dt>사진 상담에 필요한 정보</dt><dd>멈춰 있는 문을 안전한 거리에서 찍어 주세요. 출입문 정면, 상부 기계 커버 외관, 밖에서 보이는 모델 라벨과 증상 발생 시점을 보내 주세요. 커버는 열지 마세요.</dd></div>
              </dl>
              <div className="diag-actions">
                {smsPhone ? <a href={'sms:' + smsPhone} className="btn btn-primary">문자로 사진 상담</a> : <Link href="/contact/#inquiry" className="btn btn-primary">사진 전송 방법 문의</Link>}
                <button type="button" className="restart" onClick={() => select([])}>처음부터 다시 진단하기</button>
              </div>
            </div>}
          </div>
        </div>
      </div>
    </section>
  );
}
