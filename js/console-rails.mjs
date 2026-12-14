export const recentPlayWindows = [10, 30, 60, 90];
export const seoulPlayDay = (time = Date.now()) => Math.floor((time + 32400000) / 86400000);

export function rankRecommendations(cards, recentCounts, totalCounts, compare, limit = 5) {
  const selected = new Set();
  for (const counts of [...recentCounts, totalCounts]) {
    const eligible = cards.filter(card => !selected.has(card.id) && (counts.get(card.id) ?? 0) > 0);
    eligible.sort((a, b) => counts.get(b.id) - counts.get(a.id) || compare(a.title, b.title));
    for (const card of eligible.slice(0, limit - selected.size)) selected.add(card.id);
    if (selected.size >= limit) break;
  }
  return [...selected];
}

export function shuffleCards(cards, random = Math.random) {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
