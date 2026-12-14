export function initialPlayOffset(plays) {
  return plays * 4 + 150;
}

export function publicPlayTotal(plays = 0, displayOffset = initialPlayOffset(plays)) {
  return plays + displayOffset;
}

export function formatPlayTotal(total) {
  if (total < 1000) return total + "회";
  const unit = total < 10000 ? 1000 : 10000;
  const amount = Math.floor(total / (unit / 10)) / 10;
  return amount.toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + (unit === 1000 ? "천회" : "만회");
}
