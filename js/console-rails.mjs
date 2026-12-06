export function rankRecommendations(cards, plays, likes, compare, limit = 5) {
  return [...cards].sort((a,b)=>
    (likes.get(b.id)??0)-(likes.get(a.id)??0)
    || (plays.get(b.id)??0)-(plays.get(a.id)??0)
    || compare(a.title,b.title)
  ).slice(0,limit);
}

export function shuffleCards(cards, random = Math.random) {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
