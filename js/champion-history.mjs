export function championChangedAt(rows) {
  const chronological = rows.map((row,order)=>({
    ...row, order, time:row.updatedAt?.toMillis?.()??0,
  })).sort((a,b)=>a.time-b.time||a.order-b.order);
  let leader, changedAt=0;
  for(const row of chronological){
    if(!leader||row.score>leader.score||(row.score===leader.score&&row.order<leader.order)){
      if(row.uid!==leader?.uid)changedAt=row.time;
      leader=row;
    }
  }
  return changedAt;
}
