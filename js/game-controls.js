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
