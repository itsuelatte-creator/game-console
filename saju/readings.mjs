import { elements, stemElement } from "./calculate.mjs";

export const topics = {
  overview: { title:"총운·성격·기질", focus:0, tendency:"새로운 과제를 작게 나눠 시작하는 방식", strength:"우선순위를 분명히 하고 진행 상황을 확인하기", caution:"계획이 많아져 현재의 과제를 놓치기", advice:"이번 주에 끝낼 일 하나와 미룰 일 하나를 적어 보세요." },
  wealth: { title:"재물", focus:2, tendency:"돈이 들어오고 나가는 흐름을 기록하는 방식", strength:"예산을 확인하고 지출 결정을 잠시 보류하기", caution:"기대 수익이나 주변 분위기만으로 결정을 서두르기", advice:"한 달 고정비와 변동비를 나누고 검토일을 달력에 적어 보세요." },
  love: { title:"연애·결혼", focus:1, tendency:"관심과 배려를 말이나 구체적인 행동으로 전하는 방식", strength:"상대의 기대와 자신의 경계를 함께 말하기", caution:"표현하는 속도의 차이를 마음의 차이로 판단하기", advice:"상대가 편한 소통 방식 한 가지를 먼저 물어보세요." },
  work: { title:"직업·적성", focus:3, tendency:"역할과 성과 기준을 구체적으로 정의하는 방식", strength:"결과물을 남겨 피드백을 받고 개선하기", caution:"기준이 모호한 상황에서 혼자 모든 책임을 떠맡기", advice:"진행 중인 일에서 기한, 결과물, 검토자를 한 줄씩 적어 보세요." },
  health: { title:"건강", focus:4, tendency:"생활의 규칙성과 휴식 시간을 돌아보는 방식", strength:"과부하를 알아차리고 일정을 조정하기", caution:"피곤할 때도 수면과 휴식을 미루기", advice:"무리하지 않는 생활 기록을 써 보세요. 증상이 있으면 의료 전문가에게 상담하세요." }
};

const elementNotes = ["작게 시도하며 성장하는 방식","감정과 생각을 분명하게 표현하는 방식","꾸준함과 생활의 안정감을 중시하는 방식","경계를 정하고 기준을 명확히 하는 방식","관찰하고 시간을 두고 다듬는 방식"];
const positive = ["새로운 출발점을 찾기","생각을 행동으로 옮기기","맡은 일을 꾸준히 이어가기","핵심과 불필요한 일을 구분하기","상황 변화를 차분히 살피기"];
const caution = ["계획을 한꺼번에 늘리기","표현 속도가 상대보다 빨라지기","익숙한 방식만 고집하기","기준이 너무 단단해지기","판단을 지나치게 미루기"];
export const topicFor = key => topics[key] ?? topics.overview;
export const strongElement = chart => chart.counts.indexOf(Math.max(...chart.counts));

export function flow(chart, pair, key) {
  const focus = (chart.self + topicFor(key).focus) % 5;
  const index = stemElement(pair[0]);
  const relation = (index - focus + 5) % 5;
  return [4,5,2,2,4][relation];
}

export function summary(chart) {
  const strong = strongElement(chart);
  const weak = chart.counts.indexOf(Math.min(...chart.counts));
  return {
    key: elementNotes[chart.self],
    strengths: [positive[chart.self], positive[(chart.self + (strong === chart.self ? 1 : (strong-chart.self+5)%5)) % 5], "상황을 기록하고 선택을 되돌아보기"],
    cautions: [caution[strong], caution[weak === strong ? (strong+1)%5 : weak], "한 번의 판단을 모든 상황에 일반화하기"],
    balance: strong === weak ? "겉글자의 오행 분포가 고르게 나타납니다." : "겉글자 기준 " + elements[strong] + "의 비중이 상대적으로 높고 " + elements[weak] + "의 비중이 낮습니다.",
    shares: elementNotes[chart.self] + "을 참고해, 작은 행동 한 가지를 선택해 보세요."
  };
}

export function reading(chart, key, detailed) {
  const topic = topicFor(key);
  const current = chart.periods.find(p => p.start <= chart.year && chart.year <= p.end);
  const intensity = flow(chart, chart.annual, key);
  const tone = intensity >= 4 ? "새 시도에 앞서 목표와 점검 기준을 정해 보세요." : "큰 변경보다 이미 하고 있는 일을 한 번 정리하고 점검해 보세요.";
  const core = ["타고난 성향", "강점", "주의점", "대운의 관찰 포인트", "올해 세운", "실천 조언"];
  const messages = [
    chart.word + "이라는 일간 키워드와 " + topic.tendency + "을 함께 살펴볼 수 있어요.",
    topic.strength + "가 도움이 되는 장면을 떠올려 보세요.",
    topic.caution + " 쉬운 상황에서 속도를 잠시 늦춰 보세요.",
    current ? current.start + "–" + current.end + "년의 " + current.pair + " 대운은 " + (flow(chart, current.pair, key) >= 4 ? "시도와 반복" : "정리와 조정") + " 관점으로 해석합니다." : "첫 대운 이전에는 연·월·일주의 기본 흐름을 먼저 살펴보세요.",
    chart.year + "년 현재 절기 기준 " + chart.annual + " 흐름입니다. " + tone,
    topic.advice
  ];
  if (!detailed) return [[core[0],messages[0]], [core[4],messages[4]], [core[5],messages[5]]];
  const phases = chart.periods.slice(0, 3).map(p => p.start + "–" + p.end + "년 " + (flow(chart,p.pair,key)>=4 ? "기회 점검" : "기반 정리")).join(" / ");
  const extras = [
    "일간 오행은 " + elements[chart.self] + "이며, " + elementNotes[chart.self] + "을 상징적으로 연결했어요.",
    "작은 단위에서 한번 해보고 결과를 기록한 뒤 반복 여부를 결정하면 변화가 눈에 잘 보입니다.",
    "판단이 겹치는 시기에는 결정 내용을 말이나 메모로 남기고, 다음 점검 날짜를 정해 보세요.",
    "초반 대운의 관찰 주제는 " + phases + "입니다. 구체적 사건이나 성공 시점을 뜻하지는 않아요.",
    "아래 월별 그래프는 각 달 15일 절기 월주와 선택 주제의 오행 관계를 비교한 값입니다.",
    "이번 달 한 번 실행해 보고, 잘 맞는 부분과 부담스러운 부분을 메모해 다음 달 계획에 반영해 보세요."
  ];
  return core.map((label,i) => [label,messages[i] + " " + extras[i]]);
}

export const relationAdvice = {
  lovers:"서로 원하는 연락 빈도와 쉬고 싶은 시간을 맞춰 보세요.",
  married:"가사·지출처럼 반복되는 책임의 기준을 함께 정해 보세요.",
  dating:"관계의 속도나 다음 만남에 대한 기대를 솔직히 물어보세요.",
  partner:"업무의 결정권과 지출 한도를 미리 합의하고 변경은 기록해 두세요.",
  family:"익숙한 사이라도 도움을 줄 범위와 거절할 수 있는 경계를 이야기해 보세요."
};

