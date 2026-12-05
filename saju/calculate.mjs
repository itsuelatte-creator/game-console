import KoreanCalendar from "./vendor/korean/dist/korean-lunar-calendar.mjs";

export const elements = ["목", "화", "토", "금", "수"];
const stems = "甲乙丙丁戊己庚辛壬癸";
const branches = "子丑寅卯辰巳午未申酉戌亥";
const ganKo = "갑을병정무기경신임계";
const zhiKo = "자축인묘진사오미신유술해";
const branchElement = [4,2,0,0,2,1,1,2,3,3,2,4];
const stages = ["장생","목욕","관대","건록","제왕","쇠","병","사","묘","절","태","양"];
const stageStart = [11,6,2,9,2,9,5,0,8,3];
const inner = ["癸","己癸辛","甲丙戊","乙","戊乙癸","丙庚戊","丁己","己丁乙","庚壬戊","辛","戊辛丁","壬甲"];
const mod = (n, m) => ((n % m) + m) % m;
export const stemElement = char => Math.floor(stems.indexOf(char) / 2);
export const korean = pair => [...pair].map(char => ganKo[stems.indexOf(char)] ?? zhiKo[branches.indexOf(char)] ?? char).join("");
const dayWords = ["성장과 개척","섬세한 조율","표현과 활력","꾸준한 집중","안정과 책임","현실적인 돌봄","결단과 실행","정교한 기준","넓은 탐색","관찰과 성찰"];
export const branchHours = [...branches].map((char, i) => ({
  char, name: zhiKo[i] + "시", start: mod(i * 2 + 23, 24), center: i * 2
}));

export function convertDate({ year, month, day, calendar, leap }) {
  if (![year, month, day].every(Number.isInteger) || year < 1900 || year > 2050 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error("1900~2050년 범위의 생년월일을 정확히 입력해 주세요.");
  }
  if (calendar === "lunar") {
    const converter = new KoreanCalendar();
    const valid = converter.setLunarDate(year, month, day, Boolean(leap));
    if (!valid || (leap && !converter.getLunarCalendar().intercalation)) {
      throw new Error("유효한 음력 날짜가 아니에요. 윤달 여부를 확인해 주세요.");
    }
    return converter.getSolarCalendar();
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1) throw new Error("유효한 양력 날짜가 아니에요.");
  return { year, month, day };
}

export const hourIndex = (hour, minute) => Math.floor(mod(hour * 60 + minute + 30, 1440) / 120);
export function tenGod(day, other) {
  const a = stems.indexOf(day), b = stems.indexOf(other);
  const relation = mod(Math.floor(b / 2) - Math.floor(a / 2), 5);
  return [["비견","겁재"],["식신","상관"],["편재","정재"],["편관","정관"],["편인","정인"]][relation][mod(a - b, 2)];
}

function describePillar(label, pair, day) {
  const [gan, zhi] = pair;
  const branch = branches.indexOf(zhi);
  const self = stems.indexOf(day);
  return { label, pair, gan, zhi, ganElement: stemElement(gan), zhiElement: branchElement[branch],
    god: label === "일주" ? "일간" : tenGod(day, gan),
    hidden: [...inner[branch]].map(char => korean(char) + " " + tenGod(day, char)),
    stage: stages[mod((branch - stageStart[self]) * (self % 2 ? -1 : 1), 12)] };
}

const toSolar = (Solar, timestamp) => {
  const date = new Date(timestamp);
  return Solar.fromYmdHms(date.getUTCFullYear(), date.getUTCMonth()+1, date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds());
};
const nowKst = () => new Date(Date.now() + 9 * 3600000);
const pairs = value => value.split(" ");
const grouped = (zhi, values) => ["申子辰","寅午戌","巳酉丑","亥卯未"].map((group, i) => group.includes(zhi) ? values[i] : null).find(Boolean);
const noble = ["丑未","子申","亥酉","亥酉","丑未","子申","丑未","寅午","卯巳","卯巳"];

export function calculate(Solar, person, now = nowKst()) {
  const birth = convertDate(person);
  const known = person.timeMode !== "unknown";
  const hour = known ? person.hour : 12, minute = known ? person.minute : 0;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) throw new Error("출생 시간을 확인해 주세요.");
  const local = Date.UTC(birth.year,birth.month-1,birth.day,hour,minute);
  // lunar-javascript solar-term clock uses UTC+8. The civil day and hour remain KST.
  const chart = toSolar(Solar, local - 3600000).getLunar().getEightChar();
  const civil = toSolar(Solar, local).getLunar().getEightChar();
  civil.setSect(2);
  const dayPair = civil.getDay(), day = dayPair[0], index = hourIndex(hour, minute);
  const hourPair = stems[(stems.indexOf(day) % 5 * 2 + index) % 10] + branches[index];
  const raw = [["연주",chart.getYear()],["월주",chart.getMonth()],["일주",dayPair]];
  if (known) raw.push(["시주",hourPair]);
  const pillars = raw.map(([label,pair]) => describePillar(label,pair,day));
  const counts = elements.map(() => 0);
  pillars.forEach(p => { counts[p.ganElement]++; counts[p.zhiElement]++; });
  const self = stemElement(day), resource = mod(self-1,5);
  const relevant = pillars.filter(p => p.label !== "일주");
  const supported = e => e === self || e === resource;
  const weight = relevant.reduce((sum,p) => sum + Number(supported(p.ganElement))+ Number(supported(p.zhiElement)), Number(supported(pillars[2].zhiElement))) + Number(supported(pillars[1].zhiElement))*2;
  const threshold = known ? 4.5 : 3.5;
  const strength = weight === Math.floor(threshold) ? "중화에 가까움" : weight > threshold ? "신강 경향" : "신약 경향";
  const favored = strength === "신강 경향" ? mod(self + 1,5) : resource;
  const annual = toSolar(Solar, now.getTime()-3600000).getLunar().getEightChar().getYear();
  const year = now.getUTCFullYear();
  const months = Array.from({length:12}, (_,i) => Solar.fromYmd(year,i+1,15).getLunar().getEightChar().getMonth());
  const yun = chart.getYun(person.gender === "male" ? 1 : 0, 2);
  const periods = yun.getDaYun(11).filter(period => period.getGanZhi()).map(period => ({
    start:period.getStartYear(), end:period.getEndYear(), pair:period.getGanZhi()
  }));
  const start = yun.getStartSolar();
  const startDate = toSolar(Solar, Date.UTC(start.getYear(),start.getMonth()-1,start.getDay(),start.getHour(),start.getMinute())+3600000).toYmd();
  const positions = new Set(pillars.map(p => p.zhi));
  const signs = [["도화",grouped(dayPair[1], "酉卯午子")],["역마",grouped(dayPair[1], "寅申亥巳")],
    ["천을귀인",noble[stems.indexOf(day)]]].flatMap(([label,match]) => [...match].some(zhi => positions.has(zhi) && zhi !== dayPair[1]) ? [label] : []);
  const assumedTime = !known;
  // Detect whether the solar year or month is ambiguous without an hour.
  const boundary = assumedTime && [local-13*3600000,local+11*3600000-60000].some(time => {
    const check = toSolar(Solar,time).getLunar().getEightChar();
    return check.getYear() !== pillars[0].pair || check.getMonth() !== pillars[1].pair;
  });
  return { birth,pillars,counts,self,strength,favored,dayPair,word:dayWords[stems.indexOf(day)],annual,year,months,periods,
    startDate, forward:yun.isForward(), signs, assumedTime,boundary, currentTime:now.toISOString().slice(0,10) };
}

export function compatibility(a, b) {
  const relation = mod(b.self-a.self,5);
  const branchA = a.dayPair[1], branchB = b.dayPair[1], branchPair = branchA + branchB;
  const has = values => pairs(values).some(pair => pair === branchPair || pair === branchB+branchA);
  const union = has("子丑 寅亥 卯戌 辰酉 巳申 午未");
  const clash = mod(branches.indexOf(branchA)-branches.indexOf(branchB),12) === 6;
  const penalty = has("子卯 寅巳 巳申 申寅 丑戌 戌未 未丑 辰辰 午午 酉酉 亥亥");
  const complement = elements.filter((_,i) => (!a.counts[i] && b.counts[i]) || (!b.counts[i] && a.counts[i]));
  const helpful = Number(a.favored === b.self) + Number(b.favored === a.self);
  const relationName = ["같은 오행","내 일간이 상대 일간을 생함","내 일간이 상대 일간을 극함","상대 일간이 내 일간을 극함","상대 일간이 내 일간을 생함"][relation];
  const score = Math.max(0,Math.min(100,65 + (relation===0?5:relation===1||relation===4?8:-5) + (union?9:0) - (clash?10:0) - (penalty?5:0) + complement.length*3 + helpful*4));
  return {score,relationName,union,clash,penalty,complement,helpful};
}


