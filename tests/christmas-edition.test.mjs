import { championChangedAt } from "../js/champion-history.mjs";
import { freezeTimeScore } from "../mini/christmas-edition.mjs";
import { towerFinishScore, towerFinishScoreMinimum } from "../mini/christmas-edition.mjs";
import { santaSprintHouses, santaSprintSeconds, santaSprintStage, santaSprintRankingId } from "../mini/santa-sprint.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { christmasGameIds, miniScoreText } from "../mini/catalog.mjs";
import { deliveryGravity, deliverySpeed, deliveryTargets, poseInterval, poseScore, snowSafeLane,
  snowWaveInterval, towerGravity, towerJumpSpeed, towerPlatforms,
  towerScoreBase, winterTime } from "../mini/christmas-edition.mjs";
import { isGameVisible } from "../js/game-visibility-policy.mjs";
import { christmasEditionKey, gameVisibilityFields } from "../js/public-game-visibility.js";

test("the seasonal games and the seasonal category start unpublished", () => {
  assert.equal(christmasGameIds.length, 5);
  for (const id of christmasGameIds) {
    assert.equal(isGameVisible(id, new Map()), false);
    assert.equal(isGameVisible(id, new Map(), true), true);
    assert.equal(isGameVisible(id, new Map([[id, true]])), true);
  }
  const settings = { published: true, games: [christmasGameIds[0]] };
  assert.deepEqual(new Map(gameVisibilityFields(christmasEditionKey, settings)).get(christmasEditionKey), settings);
});

test("every delivery layout offers a descending trajectory to every door", () => {
  assert.ok(deliverySpeed(70,.1) > deliverySpeed(70,.5));
  for (const rng of [() => 0, () => .5, () => .9999]) {
    for (let stage = 1; stage <= 12; stage++) {
      const houses = deliveryTargets(stage, rng);
      assert.equal(houses.length, Math.min(8, stage + 1));
      for (const {x,y} of houses) {
        const reachable = Array.from({length:446}, (_, i) => 130 + i).some(vertical => {
          const discriminant = vertical ** 2 - 2 * deliveryGravity * (466 - y);
          if (discriminant < 0) return false;
          const seconds = (vertical + Math.sqrt(discriminant)) / deliveryGravity;
          const horizontal = (x - 48) / seconds;
          const speed = Math.hypot(horizontal, vertical);
          return speed >= deliverySpeed(12,1) && speed <= deliverySpeed(100,.05);
        });
        assert.ok(reachable, "Unreachable door at stage " + stage);
      }
    }
  }
});

test("tower checkpoints and moving platforms stay within jump range", () => {
  for (let run = 0; run < 10; run++) {
    const platforms = towerPlatforms();
    assert.equal(platforms.length, 100);
    for (const [i, platform] of platforms.entries()) {
      assert.equal(platform.checkpoint, i === 0 || (i + 1) % 10 === 0);
      if (!i) continue;
      const previous = platforms[i - 1];
      const maximumHeight = previous.y - platform.y + previous.ay + platform.ay;
      const remaining = towerJumpSpeed ** 2 - 2 * towerGravity * maximumHeight;
      assert.ok(remaining > 0);
      assert.ok(platform.ax > 0);
      assert.equal(previous.x, platform.x);
    }
  }
  assert.ok(towerScoreBase - 1000 > towerScoreBase - 1001);
  assert.equal(miniScoreText("santa-tower", towerScoreBase - 8345), "01:23.45");
});

test("snowfall always has an adjacent safe lane at a reachable spawn interval", () => {
  for (let lane = 0; lane < 6; lane++) {
    for (let i = 0; i < 20; i++) {
      const next = snowSafeLane(lane);
      assert.ok(next >= 0 && next < 6 && Math.abs(next - lane) <= 1);
    }
  }
  assert.ok(snowWaveInterval(100) * 230 > 420 / 6);
  assert.equal(winterTime(63.455), "01:03.45");
});

test("pose records prioritize cleared stages, correct matches, then elapsed time", () => {
  assert.equal(poseInterval(1), 1);
  for (let stage=2;stage<=18;stage++) assert.ok(poseInterval(stage)<poseInterval(stage-1));
  assert.equal(poseInterval(9), .45);
  assert.equal(poseInterval(100), .25);
  assert.ok(poseScore(3, 4, 45) > poseScore(2, 7, 1));
  assert.ok(poseScore(3, 5, 45) > poseScore(3, 4, 1));
  assert.ok(poseScore(3, 5, 44) > poseScore(3, 5, 45));
  assert.equal(miniScoreText("freeze-santa", poseScore(3, 5, 45)), "3단계 · 5명 · 00:45.00");
});


test("all five Christmas games start and render the first frame", async () => {
  const { giftDelivery, santaTower, snowballStorm, freezeSanta, santaGiftTrain } = await import("../mini/christmas-edition.mjs");
  class Element {
    children = [];
    dataset = {};
    events = new Map();
    append(...items) { this.children.push(...items); }
    replaceChildren(...items) { this.children = items; }
    setAttribute(name,value) { this[name] = value; }
    addEventListener(name,callback) { this.events.set(name,callback); }
    getContext() { return context; }
  }
  const calls = [];
  const context = new Proxy({}, {get(target,key) {
    if (key in target) return target[key];
    if (String(key).startsWith("create")) return () => ({addColorStop() {}});
    return (...args) => { if (key === "fillText") calls.push(args[0]); };
  }});
  const previousWindow = globalThis.window;
  globalThis.window = new EventTarget();
  try {
    for (const game of [giftDelivery,santaTower,snowballStorm,freezeSanta,santaGiftTrain]) {
      const board = new Element();
      let frame, hud;
      const ui = {
        board, signal:new AbortController().signal,
        node(tag,text,className) { return Object.assign(new Element(),{tag,textContent:text,className}); },
        loop(callback) { frame = callback; },
        hud(...values) { hud = values; },
        control() { return {style:{setProperty() {}}}; }, message() {}, pulse() {}
      };
      game(ui);
      frame(performance.now()+16);
      assert.ok(hud.length >= 3,game.name);
      if (game === santaTower) {
        assert.ok(calls.includes("1층"));
        board.children[0].events.get("pointerdown")({isPrimary:true,button:0});
        frame(performance.now()+32);
      }
      if (game === snowballStorm) assert.equal(board.children[1].className,"storm-drag-zone");
      if (game === freezeSanta) {
        assert.equal(board.children[2].children.length,1);
        assert.match(board.children[2].children[0]["aria-label"],/^루돌프/);
      }
    }
  } finally { globalThis.window = previousWindow; }
});


test("chimney sprint streams houses continuously and accelerates every fifteen seconds",()=>{
  assert.equal(santaSprintSeconds,60);
  const speeds=[74,96,120,148];
  for(let stage=1;stage<=4;stage++){
    const time=(stage-1)*15+1;
    assert.equal(santaSprintStage(time),stage);
    const house=santaSprintHouses(time).find(item=>item.x>145&&item.x<400);
    const later=santaSprintHouses(time+.1).find(item=>item.id===house.id);
    assert.ok(Math.abs(house.x-later.x-speeds[stage-1]/10)<1e-6);
  }
  for(let time=0;time<60;time+=.1){
    assert.ok(santaSprintHouses(time).some(house=>house.x>=0&&house.x<=360));
  }
  assert.notEqual(santaSprintRankingId,"christmas-santa");
});

test("tower ranks only completions and prioritizes the shorter elapsed time",()=>{
  assert.ok(towerFinishScore(89.99)>towerFinishScore(90));
  assert.ok(towerFinishScore(360)>=towerFinishScoreMinimum);
  assert.ok(99*1000000<towerFinishScoreMinimum);
});

test("freeze Santa ranks higher reached stages first and shorter total times second",()=>{
  assert.ok(freezeTimeScore(1,15)>0);
  assert.ok(freezeTimeScore(3,90)>freezeTimeScore(2,1));
  assert.ok(freezeTimeScore(3,20.01)>freezeTimeScore(3,20.02));
  assert.equal(miniScoreText("freeze-santa-stage-time",freezeTimeScore(3,20)),"3단계 · 00:20.00");
});

test("champion recency changes at a takeover, while score improvements keep the same recency",()=>{
  const row=(uid,score,time)=>({uid,score,updatedAt:{toMillis:()=>time}});
  const rows=[row("a",50,700),row("b",40,500),row("a",35,400),row("b",30,300),row("a",20,100),row("a",15,50)];
  assert.equal(championChangedAt(rows),700);
  assert.equal(championChangedAt([row("a",60,900),...rows]),700);
});
