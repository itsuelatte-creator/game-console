if(location.hash==="#arcade-play"){
  const parts=location.pathname.split("/").filter(Boolean);
  const game=parts.at(-1)==="index.html" ? parts.at(-2) : parts.at(-1);
  history.replaceState(history.state,"",location.pathname+location.search);
  if(/^[-a-z0-9]+$/.test(game ?? "")){
    void Promise.all([import("./auth.js"),import("./game-popularity.js?v=profile-game-plays")]).then(async ([auth,activity])=>{
      await auth.initAuth();
      await activity.recordPlay(game);
    }).catch(error=>console.warn("게임 입장을 집계하지 못했습니다.",error));
  }
}
