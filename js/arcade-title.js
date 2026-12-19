import { gameTitleKey, visibilityCollection } from "./public-game-visibility.js?v=game-names";

const heading=document.querySelector("[data-arcade-title]");
if(heading){
  const id=location.pathname.split("/").filter(part=>part&&part!=="index.html").at(-1);
  const fallback=heading.dataset.arcadeTitle;
  function apply(title){
    heading.dataset.displayTitle=title;
    const label=heading.querySelector("[data-play-title-text]")??heading;
    if(label.textContent.trim()!==title)label.textContent=title;
    const intro=document.querySelector("#intro h1,#arcade-flow-title,.arcade-direct-intro h1");
    if(intro)intro.textContent=title;
    document.title=title+" · 달콤한 오락실";
  }
  apply(fallback);
  const url="https://firestore.googleapis.com/v1/projects/honeygame/databases/(default)/documents/"+visibilityCollection+"/"+gameTitleKey(encodeURIComponent(id));
  void fetch(url,{cache:"no-store",signal:AbortSignal.timeout(5000)})
    .then(response=>response.ok?response.json():null)
    .then(doc=>{const name=doc?.fields?.title?.stringValue?.trim();if(name)apply(name);})
    .catch(()=>{});
}
