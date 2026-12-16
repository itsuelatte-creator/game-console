document.addEventListener("click", event => {
  const button = event.target.closest("[data-arcade-restart]");
  if (!button) return;
  const action = button.dataset.arcadeRestart;
  const target = document.getElementById(action);
  if (target?.disabled) return;
  button.closest("dialog")?.close();
  if (target) target.click();
  else document.dispatchEvent(new Event("arcade-restart"));
});

const playSurface = "body[data-arcade-phase=playing], canvas, #board:not(dialog), #grid, .keypad, #play.mini-panel:not([hidden]), #galaga-rail";
for (const type of ["contextmenu", "selectstart"]) {
  document.addEventListener(type, event => {
    const target = event.target;
    if (!(target instanceof Element) ||
        target.closest("dialog, a[href], input:not([type=range]), textarea, select, [contenteditable]")) return;
    if (target.closest(playSurface)) event.preventDefault();
  }, { capture: true });
}
