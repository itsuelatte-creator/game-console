function shape(ctx,points,fill,stroke,lineWidth=1){
  ctx.beginPath();
  points.forEach(([x,y],index)=>index===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
  ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke();}
}

function rounded(ctx,x,y,w,h,r,fill,stroke){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
}

function glow(ctx,x,y,r,color){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,"transparent");
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2);
}

function fir(ctx,x,y,scale){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.fillStyle="#53394b";ctx.fillRect(-4,-13,8,19);
  for(let i=0;i<3;i++){
    const level=-5-i*17,width=20-i*4;
    shape(ctx,[[-width,level],[0,level-39],[width,level],[0,level+5]],i%2?"#296968":"#205459");
    shape(ctx,[[-width*.67,level-10],[0,level-39],[width*.67,level-10],[width*.28,level-12],[1,level-4],[-width*.25,level-12]],"#dcecf7");
  }
  ctx.restore();
}

export function santaBackdrop(ctx,width,height,now){
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,"#0a1435");sky.addColorStop(.64,"#3b4079");sky.addColorStop(1,"#93abc9");
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  glow(ctx,82,66,49,"#a2edff58");glow(ctx,281,119,93,"#2bc8bc27");glow(ctx,118,183,86,"#9b80f035");
  const moon=ctx.createRadialGradient(77,60,2,82,66,16);
  moon.addColorStop(0,"#fff");moon.addColorStop(1,"#afccea");
  ctx.fillStyle=moon;ctx.beginPath();ctx.arc(82,66,16,0,Math.PI*2);ctx.fill();
  for(let i=0;i<72;i++){
    ctx.fillStyle=i%7?"#eef8ff98":"#fff0b6";
    ctx.beginPath();ctx.arc((i*97+Math.sin(now/1800+i)*8)%width,(i*59+now*(.013+(i%4)*.006))%height,i%7?1.05:1.8,0,Math.PI*2);ctx.fill();
  }
  shape(ctx,[[0,343],[46,308],[92,337],[146,307],[210,340],[276,311],[360,350],[360,420],[0,420]],"#7791ba");
  for(let i=0;i<11;i++)fir(ctx,15+i*34,348+(i%2)*5,.47+(i%3)*.13);
  const snow=ctx.createLinearGradient(0,350,0,420);
  snow.addColorStop(0,"#e7f6ff");snow.addColorStop(1,"#a9bfe7");
  shape(ctx,[[0,366],[52,350],[122,358],[191,349],[271,356],[360,347],[360,420],[0,420]],snow);
  fir(ctx,19,398,1);fir(ctx,341,393,.98);
}

export function santaCottage(ctx,x,mouth){
  ctx.save();ctx.translate(x,0);
  glow(ctx,0,343,87,"#ffd49453");
  rounded(ctx,-69,298,138,79,9,"#633b36","#3e2a40");
  for(let i=0;i<8;i++){
    rounded(ctx,-70,302+i*8,140,6,3,i%2?"#916044":"#794c3e");
  }
  shape(ctx,[[-78,301],[0,250],[78,301],[65,306],[0,266],[-67,306]],"#3d2a3b");
  shape(ctx,[[-86,298],[0,242],[86,298],[75,306],[57,300],[42,287],[27,281],[0,260],[-27,281],[-43,284],[-67,304]],"#e5f3ff","#a9badf",1.4);
  rounded(ctx,-mouth/2-4,249,mouth+8,42,5,"#62617a","#b4bfd5");
  for(let i=0;i<4;i++){
    const y=255+i*8;
    ctx.strokeStyle="#333d54";ctx.beginPath();ctx.moveTo(-mouth/2,y);ctx.lineTo(mouth/2,y);
    ctx.moveTo(i%2?mouth*.16:-mouth*.17,y);ctx.lineTo(i%2?mouth*.16:-mouth*.17,y+8);ctx.stroke();
  }
  glow(ctx,0,248,mouth*.9,"#56fce150");
  rounded(ctx,-mouth/2-2,244,mouth+4,11,5,"#cfeaf6","#b5fff5");
  rounded(ctx,-mouth/2,247,mouth,7,3,"#14213c","#75fff0");
  for(const dx of [-43,37]){
    glow(ctx,dx,336,32,"#ffba624f");
    rounded(ctx,dx-13,324,26,25,4,"#ffcc83","#492e35");
    ctx.strokeStyle="#885043";ctx.beginPath();ctx.moveTo(dx,325);ctx.lineTo(dx,348);ctx.moveTo(dx-12,337);ctx.lineTo(dx+12,337);ctx.stroke();
  }
  rounded(ctx,-12,327,24,47,8,"#321f31","#df9c61");
  rounded(ctx,-16,372,32,7,3,"#ab9daa");
  ctx.restore();
}

export function santaSleigh(ctx,x,now){
  ctx.save();ctx.translate(x,0);
  glow(ctx,-22,104,35,"#ffe19b46");
  ctx.strokeStyle="#ffcf78";ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(-32,107);ctx.quadraticCurveTo(-34,114,-22,114);
  ctx.lineTo(24,114);ctx.quadraticCurveTo(35,114,36,106);ctx.stroke();
  const paint=ctx.createLinearGradient(0,85,0,112);paint.addColorStop(0,"#f97a65");paint.addColorStop(1,"#842641");
  shape(ctx,[[-35,88],[-24,93],[19,93],[31,84],[30,101],[20,109],[-21,109],[-31,101]],paint,"#ffcd8f",1.8);
  rounded(ctx,-30,81,14,13,2,"#db993b","#fff2a5");rounded(ctx,-24,81,3,13,1,"#fa6558");
  rounded(ctx,11,83,12,11,2,"#398975","#aaffca");rounded(ctx,16,83,3,11,1,"#ffda78");
  ctx.strokeStyle="#ebd3a5";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(31,94);ctx.lineTo(53,89);ctx.stroke();
  ctx.font="31px system-ui";ctx.save();ctx.translate(68,101+Math.sin(now/102)*2);ctx.scale(-1,1);ctx.fillText("🦌",-14,0);ctx.restore();
  glow(ctx,82,92,10,"#ff624dbd");
  ctx.restore();
}

export function arcadeCabinet(ctx,width,height,bonus){
  const room=ctx.createLinearGradient(0,0,0,height);
  room.addColorStop(0,"#14162f");room.addColorStop(.55,"#273158");room.addColorStop(1,"#202442");
  ctx.fillStyle=room;ctx.fillRect(0,0,width,height);
  glow(ctx,180,51,120,bonus?"#ffbd544b":"#50b4fa40");
  for(let i=0;i<6;i++){
    const x=12+i*58;
    ctx.strokeStyle="#56618c40";ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(180+(x-180)*.6,140);ctx.stroke();
  }
  const wood=ctx.createLinearGradient(0,205,0,height);
  wood.addColorStop(0,"#80567d");wood.addColorStop(.42,"#a7704c");wood.addColorStop(1,"#dda466");
  shape(ctx,[[94,199],[266,199],[322,420],[38,420]],wood,"#a6b8ff",2);
  for(let i=1;i<12;i++){
    const x=94+i*14;
    ctx.strokeStyle=i%2?"#5c3c4277":"#f8c48a77";ctx.beginPath();ctx.moveTo(x,199);ctx.lineTo(38+i*24,420);ctx.stroke();
  }
  ctx.strokeStyle="#fff2d1b5";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(180,324,57,22,0,0,Math.PI*2);ctx.stroke();
  const neon=bonus?"#ffdc7e":"#7cd7ff";
  for(const side of [-1,1]){
    ctx.save();ctx.translate(180,0);ctx.scale(side,1);
    shape(ctx,[[79,38],[83,196],[143,420],[175,420],[115,152]],"#1b2040cc","#2f445e",2);
    ctx.strokeStyle="#8ea7d75a";ctx.lineWidth=.65;
    for(let i=1;i<10;i++){ctx.beginPath();ctx.moveTo(79+i*3.7,38+i*11.4);ctx.lineTo(83+i*9.2,196+i*22.4);ctx.stroke();}
    for(let i=1;i<12;i++){ctx.beginPath();ctx.moveTo(79+i*.36,38+i*14.3);ctx.lineTo(115+i*5.5,152+i*24.4);ctx.stroke();}
    ctx.strokeStyle=neon;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(79,38);ctx.lineTo(115,152);ctx.lineTo(175,420);ctx.stroke();
    ctx.restore();
  }
  glow(ctx,180,66,101,bonus?"#ffbe5b4f":"#eb7bcd49");
  rounded(ctx,103,57,154,137,11,"#171e42",neon);
  rounded(ctx,99,54,162,19,5,"#35436e",neon);
  ctx.fillStyle=bonus?"#ffe79a":"#b5faff";ctx.font="bold 10px system-ui";ctx.textAlign="center";
  ctx.fillText(bonus?"3 POINT TIME":"ARCADE HOOPS",180,67);ctx.textAlign="start";
}
