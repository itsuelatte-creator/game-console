(() => {
  let stoppedAt = null, skipped = 0;
  const timers = new Set();
  const clock = window.arcadeClock = {
    get paused() { return stoppedAt !== null; },
    time: raw => (stoppedAt ?? raw ?? performance.now()) - skipped,
    pause() {
      if (clock.paused) return;
      stoppedAt = performance.now();
      for (const timer of timers) clearTimeout(timer.handle);
    },
    resume() {
      if (!clock.paused) return;
      skipped += performance.now() - stoppedAt;
      stoppedAt = null;
      for (const timer of timers) schedule(timer);
    },
    later(callback, delay) {
      const timer = { callback, due: clock.time() + delay };
      timers.add(timer);
      if (!clock.paused) schedule(timer);
      return timer;
    },
    cancel(timer) {
      if (!timer) return;
      clearTimeout(timer.handle);
      timers.delete(timer);
    }
  };
  function schedule(timer) {
    timer.handle = setTimeout(() => {
      timers.delete(timer);
      timer.callback();
    }, Math.max(0, timer.due - clock.time()));
  }
})();
