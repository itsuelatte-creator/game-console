import assert from "node:assert/strict";
import { test } from "node:test";
import { christmasGameIds, miniScoreText } from "../mini/catalog.mjs";
import { deliveryGravity, deliverySpeed, deliveryTargets, poseInterval, poseScore, snowSafeLane,
  snowWaveInterval, towerGravity, towerJumpSpeed, towerPlatforms,
  towerScoreBase, winterTime } from "../mini/christmas-edition.mjs";
import { isGameVisible } from "../js/game-visibility-policy.mjs";
import { christmasEditionKey, gameVisibilityFields } from "../js/public-game-visibility.js";

test("the four new games and the seasonal category start unpublished", () => {
  assert.equal(christmasGameIds.length, 4);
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
  assert.equal(miniScoreText("santa-tower", towerScoreBase - 8345), "100층 · 01:23.45");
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
  assert.equal(poseInterval(9), .45);
  assert.equal(poseInterval(100), .25);
  assert.ok(poseScore(3, 4, 45) > poseScore(2, 7, 1));
  assert.ok(poseScore(3, 5, 45) > poseScore(3, 4, 1));
  assert.ok(poseScore(3, 5, 44) > poseScore(3, 5, 45));
  assert.equal(miniScoreText("freeze-santa", poseScore(3, 5, 45)), "3단계 · 5명 · 00:45.00");
});

