export const tiers = [
  { id: "legend", title: "전설의 후원", metal: "gold", minimum: 100000 },
  { id: "backer", title: "든든한 지원", metal: "silver", minimum: 50000 },
  { id: "pizza", title: "피자 한 판", metal: "copper", minimum: 30000 },
  { id: "snack", title: "간식 한 상자", metal: "copper", minimum: 10000 },
  { id: "coffee", title: "커피 한 잔", metal: "copper", minimum: 5000 },
  { id: "candy", title: "사탕 한 개", metal: "copper", minimum: 1000 }
];
export const tierFor = amount => tiers.find(tier => amount >= tier.minimum);
export const won = amount => new Intl.NumberFormat("ko-KR").format(amount) + "원";

