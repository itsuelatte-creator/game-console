import { branchHours, calculate, compatibility, convertDate, elements, korean } from "./calculate.mjs";
import { flow, reading, relationAdvice, summary, topicFor } from "./readings.mjs";

const select = id => document.getElementById(id);
const make = (tag, text = "", className = "") => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const form = select("question");
const status = select("form-status");
const results = select("results");
const glossary = select("glossary");
let shareCard;

function createFields(container, prefix, heading, partner) {
  container.innerHTML = `<fieldset><legend>${heading}</legend><div class="fields">
  <div class="date-grid full"><label>년<input name="year" type="number" min="1900" max="2050" inputmode="numeric" required></label><label>월<input name="month" type="number" min="1" max="12" inputmode="numeric" required></label><label>일<input name="day" type="number" min="1" max="31" inputmode="numeric" required></label></div>
  <label>달력<select name="calendar"><option value="solar">양력</option><option value="lunar">음력</option></select></label>
  <label>성별<select name="gender" required><option value="">선택</option><option value="male">남</option><option value="female">여</option></select></label>
  <label class="toggle full" data-leap hidden><input type="checkbox" name="leap" disabled> 윤달</label>
  <p class="muted full" data-preview aria-live="polite" hidden></p>
  <label>태어난 시간<select name="timeMode" required><option value="">선택</option><option value="exact">시·분 입력</option><option value="branch">12지시 선택</option><option value="unknown">모름</option></select></label>
  <label data-exact hidden>시·분<input type="time" name="exact" disabled></label>
  <label data-branch hidden>출생 12지시<select name="branch" disabled>${branchHours.map((b,i) => `<option value="${i}">${b.name} · ${String(b.start).padStart(2,"0")}:30부터</option>`).join("")}</select></label>
  <label>이름 (선택)<input name="personName" type="text" maxlength="24" autocomplete="off"></label>
  <label>이름 한자 (선택)<input name="hanja" type="text" maxlength="24" autocomplete="off" disabled></label>
  ${partner ? '<label class="full">관계 유형<select name="relation"><option value="lovers">연인</option><option value="married">부부</option><option value="dating">썸</option><option value="partner">직장·동업</option><option value="family">친구·가족</option></select></label>' : ""}
  </div></fieldset>`;
  const input = name => container.querySelector(`[name="${prefix + name}"]`);
  for (const node of container.querySelectorAll("[name]")) node.name = prefix + node.name;
  const box = container.querySelector("fieldset");
  function dateInput() {
    return { year: Number(input("year").value), month: Number(input("month").value), day: Number(input("day").value), calendar:input("calendar").value, leap:input("leap").checked };
  }
  function revise() {
    const lunar = input("calendar").value === "lunar";
    container.querySelector("[data-leap]").hidden = !lunar;
    input("leap").disabled = !lunar;
    if (!lunar) input("leap").checked = false;
    const preview = container.querySelector("[data-preview]");
    preview.hidden = !lunar || !["year","month","day"].every(key => input(key).value);
    if (!preview.hidden) {
      try {
        const d=dateInput(), converted=convertDate(d);
        preview.textContent = (d.leap ? "윤달 " : "음력 ") + [d.year,d.month,d.day].join(".") + " → 양력 " + [converted.year,converted.month,converted.day].join(".");
      } catch (error) { preview.textContent = error.message; }
    }
    const mode = input("timeMode").value;
    for (const key of ["exact","branch"]) {
      container.querySelector("[data-"+key+"]").hidden = mode !== key;
      input(key).disabled = mode !== key;
      input(key).required = mode === key;
    }
    input("hanja").disabled = !input("personName").value.trim();
    if (input("hanja").disabled) input("hanja").value = "";
  }
  container.addEventListener("input", revise);
  container.addEventListener("change", revise);
  revise();
  return { box, read() {
    const timeMode = input("timeMode").value;
    const [hour,minute] = timeMode === "branch" ? [branchHours[Number(input("branch").value)].center,0] :
      timeMode === "exact" ? input("exact").value.split(":").map(Number) : [12,0];
    const name = input("personName").value.trim(), hanja = input("hanja").value.trim();
    return { ...dateInput(), timeMode,hour,minute, gender:input("gender").value, 
      label:name ? name + (hanja ? " (" + hanja + ")" : "") : heading, relation:partner ? input("relation").value : null };
  }};
}

const self = createFields(select("self"), "self-", "본인", false);
const other = createFields(select("other"), "other-", "상대방", true);
function togglePartner() {
  const enabled = select("compare").checked;
  select("other").hidden = !enabled;
  other.box.disabled = !enabled;
}
select("compare").addEventListener("change", togglePartner);
togglePartner();

function panel(title) {
  const node = make("section","","panel");
  node.append(make("h2",title));
  return node;
}
function pillarsView(chart) {
  const group = make("div","","pillars");
  group.style.setProperty("--columns",chart.pillars.length);
  for (const p of chart.pillars) {
    const card = make("div","","pillar" + (p.label === "일주" ? " self" : ""));
    card.append(make("strong",p.label));
    for (const [char,index,label,note] of [[p.gan,p.ganElement,"천간",p.god],[p.zhi,p.zhiElement,"지지",p.hidden.join(" · ")]]) {
      const button = make("button",char,"element-"+index);
      button.type="button";
      button.append(make("small",korean(char)));
      button.addEventListener("click",() => {
        select("term-title").textContent = char + " " + korean(char);
        select("term-info").textContent = p.label + "의 " + label + " · 오행 " + elements[index] + " · 십성 " + note;
        glossary.showModal();
      });
      card.append(button);
    }
    card.append(make("small",p.god + " · " + p.stage));
    group.append(card);
  }
  return group;
}
function bar(label,value,max,unit) {
  const row=make("div","","bar"), meter=make("meter"), text=make("span",String(value));
  meter.min=0;meter.max=max;meter.value=value;meter.setAttribute("aria-label",label+" "+value+unit);
  row.append(make("span",label),meter,text);
  return row;
}
function corePanels(person, chart) {
  const original = panel(person.label + "의 사주 원국");
  original.append(pillarsView(chart),make("p","주요 신살 · "+(chart.signs.join(" · ") || "해당 없음"),"muted"));
  if(chart.assumedTime) original.append(make("p","출생 시간을 알면 더 정확합니다. 시주를 제외했고, 절기와 대운 시작은 정오를 임시 기준으로 계산했어요.","muted"));
  else if(person.timeMode === "branch") original.append(make("p","12지시의 대표 시각으로 계산했어요. 절기 경계에 태어났다면 시·분을 입력해 주세요.","muted"));
  if(chart.boundary) original.append(make("p","출생일에 절기가 바뀌어 실제 시각에 따라 연주 또는 월주가 달라질 수 있어요.","muted"));
  const overview=summary(chart);
  const distribution=panel("오행 분포");
  const bars=make("div","","bars");
  chart.counts.forEach((value,i)=>bars.append(bar(elements[i],value,chart.pillars.length*2,"개")));
  distribution.append(bars,make("p",overview.balance));
  const key=panel("핵심 요약");
  key.append(make("p",korean(chart.dayPair)+"("+chart.dayPair+") · "+chart.word),make("p",chart.strength+" · 보완 오행(용신 후보) "+elements[chart.favored]));
  const lists=make("div","","keywords");
  for(const [title,items] of [["강점",overview.strengths],["주의점",overview.cautions]]) {
    const block=make("div"), ul=make("ul");
    ul.append(...items.map(item=>make("li",item)));
    block.append(make("h3",title),ul);lists.append(block);
  }
  key.append(lists);
  return [original,distribution,key];
}
function topicPanel(chart,key) {
  const node=panel(key==="all" ? "종합 풀이" : topicFor(key).title+" 풀이");
  for(const category of key==="all" ? ["overview","wealth","love","work","health"] : [key]) {
    const group=key==="all" ? make("details") : make("div");
    if(key==="all") {
      group.open=category==="overview";
      group.append(make("summary",topicFor(category).title));
    }
    for(const [title,text] of reading(chart,category,key!=="all")) group.append(make("h3",title),make("p",text));
    node.append(group);
  }
  return node;
}
function timeline(chart,key) {
  const node=panel("대운과 "+chart.year+"년 흐름");
  node.append(make("p",(chart.forward?"순행":"역행")+" · 첫 대운 시작 "+chart.startDate+" · "+topicFor(key).title+" 관점"));
  const rail=make("div","","timeline");
  rail.tabIndex=0;
  rail.setAttribute("aria-label","10년 단위 대운");
  for(const p of chart.periods) {
    const current=p.start<=chart.year && chart.year<=p.end;
    const period=make("div","","period");
    if(current) period.setAttribute("aria-current","true");
    period.append(make("small",p.start+"–"+p.end),make("br"),make("strong",p.pair+" "+korean(p.pair)),make("br"),make("small",current?"현재":flow(chart,p.pair,key)>=4?"시도·반복":"정리·조정"));
    rail.append(period);
  }
  node.append(rail,make("p","올해 세운 "+chart.annual+"("+korean(chart.annual)+") · 매월 15일 기준 주제 흐름 1~5","muted"));
  const graph=make("div","","month-grid");
  chart.months.forEach((pair,i)=>graph.append(bar((i+1)+"월",flow(chart,pair,key),5,"점")));
  node.append(graph);
  return node;
}
function pairing(a, b, p, q, key) {
  const node=panel("궁합 풀이");
  node.append(make("h3",p.label),pillarsView(a),make("h3",q.label),pillarsView(b));
  if(b.assumedTime) node.append(make("p","상대방은 시간 미상으로 시주를 제외했어요.","muted"));
  const result=compatibility(a,b);
  const tag=result.score>=75?"강점을 나누기 쉬운 조합":result.score>=60?"역할과 기대를 맞춰가는 조합":"차이를 먼저 합의하면 좋은 조합";
  const topics=[
    ["성향 조화",result.relationName],
    ["일지 관계", [result.union?"합":null,result.clash?"충":null,result.penalty?"형":null].filter(Boolean).join(" · ") || "이 계산 기준에 해당하는 합·충·형 없음"],
    ["오행 보완", (result.complement.join("·") || "뚜렷한 결핍 보완 없음")+" · 상대 일간과 용신 후보가 맞닿는 방향 "+result.helpful+"개"],
    ["갈등 포인트",result.clash||result.penalty?"의견이 갈릴 때 먼저 기대와 역할을 확인하고, 결론을 내기 전 짧게 쉬어 보세요.":"비슷한 부분도 서로 당연하게 여기는 기준이 다를 수 있어요."],
    ["관계 조언",relationAdvice[q.relation]+(key==="wealth"||key==="work"?" 협력할 때는 비용·성과 배분과 정산 일정을 한 번 더 확인하세요.":"")]
  ];
  node.append(make("p",result.score+" / 100 · 참고 점수 · "+tag));
  for(const [label,text] of topics) node.append(make("h3",label),make("p",text));
  return node;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  status.textContent="";
  results.hidden=true;
  shareCard=null;
  try {
    if(!globalThis.Solar) throw new Error("만세력 파일을 불러오지 못했어요. 새로고침해 주세요.");
    const person=self.read(), chart=calculate(globalThis.Solar,person), key=form.elements.topic.value;
    const title=make("h2","풀이 결과");title.id="result-title";title.tabIndex=-1;
    const blocks=[title,...corePanels(person,chart),topicPanel(chart,key),timeline(chart,key)];
    if(select("compare").checked) {
      const partner=other.read();
      blocks.push(pairing(chart,calculate(globalThis.Solar,partner),person,partner,key));
    }
    select("report").replaceChildren(...blocks);
    shareCard={ title:key==="all"?"종합":topicFor(key).title, text:summary(chart).shares };
    results.hidden=false;
    title.focus();
  } catch(error) { status.textContent=error.message; }
});

form.querySelector("button[type=submit]").disabled = false;
function shareLink() {
  const url = new URL(location.href);
  url.search = "";
  // Only anonymized copy travels in the fragment; no birth data or IDs are serialized.
  url.hash = "summary=" + encodeURIComponent(JSON.stringify(shareCard));
  return url.href;
}
if(location.hash.startsWith("#summary=")) {
  try {
    const body=JSON.parse(decodeURIComponent(location.hash.slice(9)));
    if(typeof body.title==="string" && typeof body.text==="string" && body.title.length<=30 && body.text.length<=160) {
      select("shared-summary").textContent=body.title+" · "+body.text;
      select("shared").hidden=false;
    }
  } catch { /* Invalid shared link is ignored. */ }
}
const shareStatus = select("share-status");
async function copy() {
  if(!shareCard) return;
  try { await navigator.clipboard.writeText(shareLink());shareStatus.textContent="요약 링크를 복사했어요."; }
  catch { window.prompt("요약 링크",shareLink()); }
}
select("copy").addEventListener("click",copy);
select("share").addEventListener("click",async()=>{
  if(!shareCard) return;
  if(navigator.share) {
    try { await navigator.share({title:"사주운세",url:shareLink()});return; }
    catch(error) { if(error.name==="AbortError") return; }
  }
  await copy();
});
select("image").addEventListener("click",()=>{
  if(!shareCard) return;
  const canvas=make("canvas");
  canvas.width=1000;canvas.height=570;
  const ctx=canvas.getContext("2d");
  if(!ctx) return;
  const shade=ctx.createLinearGradient(0,0,1000,570);
  shade.addColorStop(0,"#42284b");shade.addColorStop(1,"#161021");
  ctx.fillStyle=shade;ctx.fillRect(0,0,1000,570);
  ctx.strokeStyle="#ffce83";ctx.strokeRect(28,28,944,514);
  ctx.fillStyle="#ffdea0";ctx.font="bold 62px system-ui";ctx.fillText("사주운세",70,140);
  ctx.fillStyle="#f6e9ff";ctx.font="bold 40px system-ui";ctx.fillText(shareCard.title+" 풀이 요약",70,228);
  ctx.font="32px system-ui";
  let line="", y=315;
  for(const word of shareCard.text.split(" ")) {
    const next=(line+" "+word).trim();
    if(ctx.measureText(next).width>860 && line) { ctx.fillText(line,70,y);y+=48;line=word; }
    else line=next;
  }
  ctx.fillText(line,70,y);
  ctx.fillStyle="#e9cdbb";ctx.font="24px system-ui";ctx.fillText("달콤한 오락실 · 오락 및 참고용",70,495);
  canvas.toBlob(blob=>{
    if(!blob) return;
    const href=URL.createObjectURL(blob), a=make("a");
    a.href=href;a.download="sweet-arcade-saju.png";a.click();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
  },"image/png");
});

