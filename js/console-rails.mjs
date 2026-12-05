export function rankRecommendations(cards, plays, likes, compare) {
  return [...cards].sort((a,b)=>
    (plays.get(b.id)??0)-(plays.get(a.id)??0)
    || (likes.get(b.id)??0)-(likes.get(a.id)??0)
    || compare(a.title,b.title)
  ).slice(0,5);
}
