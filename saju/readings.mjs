import { elements, korean, stemElement, tenGod } from "./calculate.mjs";

export const topics = {
  overview: { title:"총운·성격·기질", focus:0 },
  wealth: { title:"재물", focus:2 },
  love: { title:"연애·결혼", focus:1 },
  work: { title:"직업·적성", focus:3 },
  health: { title:"건강", focus:4 }
};
export const topicFor = key => topics[key] ?? topics.overview;
export const strongElement = chart => chart.counts.indexOf(Math.max(...chart.counts));

const elementNotes = ["작게 시도하며 성장하는 방식","감정과 생각을 분명하게 표현하는 방식","꾸준함과 생활의 안정감을 중시하는 방식","경계를 정하고 기준을 명확히 하는 방식","관찰하고 시간을 두고 다듬는 방식"];
const positive = ["새로운 출발점을 찾기","생각을 행동으로 옮기기","맡은 일을 꾸준히 이어가기","핵심과 불필요한 일을 구분하기","상황 변화를 차분히 살피기"];
const caution = ["계획을 한꺼번에 늘리기","표현 속도가 상대보다 빨라지기","익숙한 방식만 고집하기","기준이 너무 단단해지기","판단을 지나치게 미루기"];
const moneyStyle = [
  "새로운 수입원을 직접 시험하면서 돈의 흐름을 파악하는 편으로 읽습니다. 실험 비용과 생활비를 분리하면 도전이 부담으로 커지는 일을 줄일 수 있어요.",
  "반응이 빠른 제안이나 활동에 마음이 가기 쉽다는 해석이에요. 판매 금액과 실제 남는 금액을 구분하는 습관이 보탬이 됩니다.",
  "수입 규모보다 매달 어느 정도가 남는지 살필 때 안정감을 얻는 유형으로 읽습니다. 반복 지출을 관리하는 힘을 활용해 보세요.",
  "가격·기간·조건을 여러 번 대조하고 결정하는 편으로 봅니다. 비교 기준을 미리 정해 두면 준비가 결정을 끝없이 미루는 일로 이어지지 않아요.",
  "상황이 어떻게 달라질지 살핀 뒤 돈을 쓰는 쪽에 가깝게 읽습니다. 여러 시나리오를 고려하되 보류 기한도 함께 정해 보세요."
];
const affection = [
  "함께 새로운 경험을 하면서 거리를 좁히는 쪽으로 읽어요. 제안이 잘 받아들여지더라도 상대가 원하는 속도를 한 번 물어보면 편안하게 이어집니다.",
  "마음을 말과 표정에 드러낼 때 관계가 살아나는 유형으로 봅니다. 상대가 조용하더라도 대답을 재촉하기보다 생각할 시간을 주세요.",
  "약속을 지키거나 생활 속 일을 챙기는 방식으로 애정을 보여 주기 쉬워요. 상대에게도 그 행동이 애정 표현으로 읽히는지 대화를 나눠 보세요.",
  "서로의 약속과 경계가 분명하면 안정감을 느끼는 쪽에 가깝습니다. 단정적인 표현 대신 어떤 상황에서 무엇이 필요한지 구체적으로 말해 보세요.",
  "먼저 분위기를 보고 신뢰가 생기면 마음을 여는 흐름으로 해석합니다. 생각을 다 정리한 뒤 말하려다 중요한 이야기가 늦어지지 않도록 짧게라도 표현해 보세요."
];
const vocation = [
  "새 과제를 정의하고 작은 실험을 해 보는 환경에서 장점을 살리기 쉬운 유형으로 해석해요. 기획 초안이나 새 업무의 시범 운영처럼 결과를 빠르게 확인할 수 있는 일과 연결할 수 있습니다.",
  "생각을 다른 사람에게 전달하고 반응을 받아 개선하는 과정에 강점이 있다고 봅니다. 발표나 교육, 콘텐츠 제작처럼 소통이 결과물에 직접 반영되는 일을 살펴보세요.",
  "흩어진 작업을 정리해 매일 돌아가는 형태로 만드는 데 강점이 있다고 읽어요. 운영과 일정 관리처럼 끈기와 책임감이 필요한 업무에서 성과를 설명하기 좋습니다.",
  "기준을 세우고 부족한 부분을 찾아 수정하는 과정에서 강점이 드러난다고 해석합니다. 검토·품질 관리·편집처럼 무엇이 달라졌는지 보여 줄 수 있는 과제에 잘 맞을 수 있어요.",
  "자료를 비교하거나 복잡한 문제에서 여러 가능성을 찾는 일에 흥미를 느끼기 쉽다는 풀이입니다. 조사한 내용을 짧은 결론으로 정리하는 역할도 함께 살펴보세요."
];

export function flow(chart, pair, key) {
  const focus = (chart.self + topicFor(key).focus) % 5;
  const relation = (stemElement(pair[0]) - focus + 5) % 5;
  return [4,5,2,2,4][relation];
}

export function summary(chart) {
  const strong = strongElement(chart);
  const weak = chart.counts.indexOf(Math.min(...chart.counts));
  return {
    key: elementNotes[chart.self],
    strengths: [positive[chart.self], positive[strong === chart.self ? (chart.self+1)%5 : strong], "상황을 기록하고 선택을 되돌아보기"],
    cautions: [caution[strong], caution[weak === strong ? (strong+1)%5 : weak], "한 번의 판단을 모든 상황에 일반화하기"],
    balance: strong === weak ? "겉글자의 오행 분포가 고르게 나타납니다." : "겉글자 기준 " + elements[strong] + "의 비중이 상대적으로 높고 " + elements[weak] + "의 비중이 낮습니다.",
    shares: elementNotes[chart.self] + "을 참고해, 작은 행동 한 가지를 선택해 보세요."
  };
}

const phrase = (pair, text) => korean(pair) + "(" + pair + ")의 " + text;
function periodText(chart, key, open, steady, early) {
  const active = chart.periods.find(p => p.start <= chart.year && chart.year <= p.end);
  if (!active) return early;
  const action = flow(chart, active.pair, key) >= 4 ? open : steady;
  const upcoming = chart.periods.find(p => p.start > active.end);
  const next = upcoming ? " " + upcoming.start + "년부터의 대운은 " + phrase(upcoming.pair, "흐름") + "으로 바뀌니 변화 전후를 나눠 보세요." : "";
  return active.start + "년부터 " + active.end + "년까지는 " + phrase(active.pair,"대운") + "입니다. " + action + next;
}

function overview(chart, year) {
  const strong = strongElement(chart);
  return [
    "일주 " + korean(chart.dayPair) + "(" + chart.dayPair + ")의 일간을 " + chart.word + "이라는 키워드로 읽습니다. " + elementNotes[chart.self] + "이 낯선 상황에 접근하는 단서가 될 수 있어요.",
    positive[strong] + "를 생활 속에서 활용해 보세요. 중요한 일은 자신이 편한 방식으로 정리한 뒤, 한 번에 하나씩 끝낼 때 장점이 실제 결과로 이어지기 쉽습니다.",
    "일이 겹치면 " + caution[strong] + " 쉬운 상황을 먼저 알아차려 보세요. 할 수 있는 일과 건너뛰어도 될 일을 나누면 선택 기준이 분명해집니다.",
    periodText(chart,"overview","관심 있는 일을 작은 단위에서 시작하고 반응을 보며 넓혀 보세요.","한꺼번에 방향을 바꾸기보다 기존 방식에서 한 가지 습관만 바꿔 보세요.","첫 대운이 시작되기 전이라면 환경을 급하게 바꾸기보다 편안한 일상과 작은 관심사에 집중해 보세요."),
    year + " " + (flow(chart,chart.annual,"overview")>=4 ? "새로운 역할이 궁금하다면 짧은 과제부터 맡아 적성을 살펴보세요." : "이미 맡은 일과 미뤄 둔 약속을 정리하는 데 시간을 써 보세요."),
    "일주 키워드가 실제로 잘 맞았던 경험 한 가지와 잘 맞지 않았던 경험 한 가지를 적어 보세요. 풀이에서 자신에게 도움이 되는 부분만 골라 볼 수 있어요."
  ];
}

function wealth(chart, year) {
  const visible = chart.pillars.some(p => /재$/.test(p.god));
  return [
    moneyStyle[chart.self] + (visible ? " 겉으로 드러난 편재·정재는 매출, 생활비처럼 실제 자원이 움직이는 장면에 관심을 기울이기 쉽다는 전통 풀이로 연결합니다." : " 재성이 겉에 드러나지 않아도 수입 규모를 뜻하지는 않아요. 돈을 다루는 방식과 실제 생활 여건을 함께 살피세요."),
    "결제를 미루는 것보다 선택 기준을 정해 두는 쪽이 실용적이에요. 큰 지출은 목적, 사용 횟수, 유지비를 비교하고 구매 뒤에도 남겨야 할 비상금 기준을 정하세요.",
    "매출이 늘어도 세금, 수수료, 고정비를 빼면 체감이 다를 수 있어요. 다른 사람과 비용을 나눌 때는 기대만으로 지출하지 말고 실제 정산 시점과 부담 범위를 확인하세요.",
    periodText(chart,"wealth","부수입이나 거래 기회를 검토할 때 지출 한도를 먼저 정해 소규모로 검증해 보세요.","반복 지출과 납부일을 목록으로 만들고 자동 결제부터 점검해 보세요.","저축의 크기보다 수입과 지출을 분리하는 습관을 들이는 시기로 보세요."),
    year + " " + (flow(chart,chart.annual,"wealth")>=4 ? "수입 아이디어가 생기면 총수입보다 실제 남는 금액과 소요 시간을 먼저 계산해 보세요." : "새 금융 결정을 서두르기보다 비상금, 보험료, 연간 지출 일정을 확인하는 데 집중해 보세요."),
    "이번 달 변동비 한 항목을 골라 실제 결제액을 합산해 보세요. 다음 달 사용할 한도를 정하고 한 달 뒤 차이를 비교하면 자신의 소비 기준을 알 수 있어요."
  ];
}

function love(chart, year) {
  const social = chart.signs.includes("도화");
  return [
    affection[chart.self] + (social ? " 도화가 표시되면 표현과 교류를 돌아보는 참고점으로 쓸 수 있어요." : ""),
    "마음을 전할 때 상대가 직접 확인할 수 있는 행동으로 표현하면 오해가 줄어요. 두 사람이 편한 연락 빈도나 함께 보내고 싶은 시간을 구체적으로 말해 보세요.",
    "서운한 일을 성격에 대한 평가로 넓히기 전에 어떤 상황에서 어떤 감정을 느꼈는지 말해 보세요. 상대의 침묵을 동의나 거절로 해석하기보다 대답을 기다리는 편이 좋습니다.",
    periodText(chart,"love","새 관계라면 만나고 싶은 이유와 서로 기대하는 거리부터 이야기해 보세요.","지금 관계에서 반복되는 갈등 한 가지를 골라 각자가 바라는 변화를 구체화해 보세요.","관계에 이름을 붙이기 전에 서로 편안한 약속과 경계를 대화해 보세요."),
    year + " " + (flow(chart,chart.annual,"love")>=4 ? "관심을 표현하고 싶다면 상대가 정중하게 거절할 여지도 있는 작은 제안부터 해 보세요." : "이미 가까운 사이라면 당연하게 넘겼던 약속이나 일정의 기준을 다시 확인해 보세요."),
    "상대에게 요즘 언제 함께 있으면 편한지 물어보고, 들은 내용을 자신의 말로 한 번 확인해 보세요. 결혼이나 이별의 시기를 풀이로 정하지 마세요."
  ];
}

function work(chart, year) {
  const structured = chart.pillars.some(p => /관$/.test(p.god));
  return [
    vocation[chart.self] + (structured ? " 관성이 드러난 구성은 역할·책임·평가 기준이 명확할 때 집중하기 쉬운 성향으로도 읽습니다." : " 업무 범위를 한 문장으로 정리할 수 있으면 실력이 결과로 남기 쉽습니다."),
    "직책 이름보다 어떤 결과물을 남겼는지 설명하는 연습이 도움이 됩니다. 맡은 일, 바꾼 점, 성과를 각 한 문장으로 정리해 두면 피드백을 받거나 역할을 제안할 때 활용할 수 있어요.",
    "기대가 모호한 채로 새 일을 받아들이면 노력과 평가가 어긋나기 쉬워요. 마감, 결정권자, 완료 기준부터 확인하고 이미 맡은 일과 우선순위를 맞추세요.",
    periodText(chart,"work","바꾸고 싶은 업무가 있다면 시범 프로젝트나 학습 과제로 실제 흥미를 확인해 보세요.","진행 중인 프로젝트의 완료 조건을 분명히 하고 반복 업무를 줄여 보세요.","직함보다 관심 있는 기술을 작은 결과물로 만들어 보는 것이 도움이 됩니다."),
    year + " " + (flow(chart,chart.annual,"work")>=4 ? "역할을 넓힐 기회가 있다면 담당 범위와 검토일을 먼저 합의해 보세요." : "새로운 자리를 서두르기보다 지금의 기술, 업무량, 보상을 분리해 비교하는 데 시간을 써 보세요."),
    "지금 맡은 일 하나를 골라 누구를 위한 결과물인지, 언제까지 어떤 상태가 되어야 하는지 적어 보세요. 한 달 뒤 설명할 수 있는 변화 한 가지를 남기는 것이 목표입니다."
  ];
}

function health(chart, year) {
  const prompts = ["새 일정을 많이 넣은 날의 휴식","사람을 많이 만난 날의 회복 시간","반복되는 작업 사이의 짧은 휴식","집중이 길어진 날의 일정 간격","머릿속 생각이 많아진 날의 취침 습관"];
  return [
    "건강 풀이는 생활 리듬을 돌아보는 질문으로 읽어 주세요. 일간 키워드와 연결해 " + prompts[chart.self] + "을 살펴볼 수 있습니다.",
    "일정이 달라져도 지키기 쉬운 습관 하나를 정해 보세요. 기상 시각이나 짧은 휴식처럼 생활 여건에 맞는 항목은 꾸준히 확인하기 좋습니다.",
    "바쁠 때 쉬는 시간을 가장 먼저 줄이고 있지는 않은지 확인해 보세요. 한두 날의 기분만으로 상태를 단정하기보다 여러 날의 생활 패턴을 살펴보는 편이 도움이 됩니다.",
    periodText(chart,"health","활동량을 늘릴 일이 생기면 일정이 바뀌는 기간에 휴식 계획도 함께 세워 보세요.","이미 있는 일과표에서 꾸준히 과밀한 시간대를 찾아 간격을 넓혀 보세요.","생활 여건에 맞춰 수면과 휴식 시간을 안정적으로 마련하는 데 초점을 두세요."),
    year + " " + (flow(chart,chart.annual,"health")>=4 ? "새 생활 습관을 시작한다면 한꺼번에 여러 가지를 바꾸지 말고 가능한 한 가지부터 해 보세요." : "새로운 목표를 늘리기보다 현재 수면과 휴식 시간이 충분한지 돌아보세요."),
    "일주일 동안 취침 시각과 피로감을 짧게 기록해 보세요. 증상이 지속되거나 통증이 있다면 사주풀이와 관계없이 의료 전문가와 상담하세요."
  ];
}

const writers = { overview, wealth, love, work, health };
export function reading(chart, key, detailed) {
  const influence = tenGod(chart.dayPair[0], chart.annual[0]);
  const year = "현재 절기 기준 세운은 " + phrase(chart.annual, "기운") + "이며, 일간과의 관계는 " + influence + "입니다.";
  const labels = ["타고난 성향", "강점", "주의점", "대운에서 살필 시기", "올해 세운", "실천 조언"];
  const content = (writers[key] ?? overview)(chart,year);
  return (detailed ? [0,1,2,3,4,5] : [0,2,5]).map(i => [labels[i],content[i]]);
}

export const relationAdvice = {
  lovers:"서로 원하는 연락 빈도와 쉬고 싶은 시간을 맞춰 보세요.",
  married:"가사·지출처럼 반복되는 책임의 기준을 함께 정해 보세요.",
  dating:"관계의 속도나 다음 만남에 대한 기대를 솔직히 물어보세요.",
  partner:"업무의 결정권과 지출 한도를 미리 합의하고 변경은 기록해 두세요.",
  family:"익숙한 사이라도 도움을 줄 범위와 거절할 수 있는 경계를 이야기해 보세요."
};
