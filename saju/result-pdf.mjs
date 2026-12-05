const encoder = new TextEncoder();
const encode = text => encoder.encode(text);

export function pdfFromJpegs(pages) {
  const parts = [], offsets = [0];
  let length = 0;
  function append(data) {
    const bytes = typeof data === "string" ? encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  }
  function object(id, content) {
    offsets[id] = length;
    append(id + " 0 obj\n");
    for (const part of content) append(part);
    append("\nendobj\n");
  }
  append("%PDF-1.4\n");
  object(1,["<< /Type /Catalog /Pages 2 0 R >>"]);
  object(2,["<< /Type /Pages /Count "+pages.length+" /Kids ["+pages.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>"]);
  for(const [i,page] of pages.entries()){
    const index=3+i*3, action="q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
    object(index,["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 "+(index+1)+" 0 R >> >> /Contents "+(index+2)+" 0 R >>"]);
    object(index+1,["<< /Type /XObject /Subtype /Image /Width "+page.width+" /Height "+page.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+page.jpeg.length+" >>\nstream\n",page.jpeg,"\nendstream"]);
    object(index+2,["<< /Length "+encode(action).length+" >>\nstream\n"+action+"\nendstream"]);
  }
  const xref=length;
  append("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(const offset of offsets.slice(1))append(String(offset).padStart(10,"0")+" 00000 n \n");
  append("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  return new Blob(parts,{type:"application/pdf"});
}

const tidy = node => node?.textContent.replace(/\s+/gu," ").trim()??"";
export function reportBlocks(report, notes) {
  const output=[];
  function read(node) {
    if(node.matches(".pillars")){
      output.push({type:"pillars",items:[...node.children].map(card=>{
        const letters=[...card.querySelectorAll("button")].map(button=>button.firstChild.textContent+" ("+tidy(button.querySelector("small"))+")");
        return {label:tidy(card.querySelector("strong")),letters,detail:tidy(card.querySelector(":scope > small"))};
      })});
    } else if(node.matches(".bars,.month-grid")){
      output.push({type:node.matches(".bars")?"bars":"months",items:[...node.children].map(row=>{
        const meter=row.querySelector("meter");
        return {label:tidy(row.firstElementChild),value:meter.value,max:meter.max};
      })});
    } else if(node.matches(".timeline")){
      output.push({type:"timeline",items:[...node.children].map(period=>({
        cells:[...period.children].filter(child=>child.tagName!=="BR").map(tidy),
        current:period.getAttribute("aria-current")==="true"
      }))});
    } else if(node.matches("h2,h3,summary,p,li")) {
      const text=tidy(node);
      if(text)output.push({type:node.tagName==="H2"?"heading":node.matches("h3,summary")?"sub":"text",text:node.tagName==="LI"?"• "+text:text});
    } else {
      // Walk closed details too, so all five topic sections are always exported.
      for(const child of node.children)read(child);
    }
  }
  read(report);
  if(notes){
    output.push({type:"sub",text:"계산 기준 및 이용 안내"});
    for(const paragraph of notes.querySelectorAll("p"))read(paragraph);
  }
  return output;
}

export function resultPdf(report, notes) {
  const W=1190,H=1684,margin=91,content=W-margin*2,limit=H-130;
  const fonts='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR",system-ui,sans-serif';
  const pages=[];
  let canvas,ctx,y;
  const font=(size,weight=400)=>{ctx.font=weight+" "+size+"px "+fonts;};
  function newPage() {
    if(canvas)finishPage();
    canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;
    ctx=canvas.getContext("2d",{alpha:false});
    if(!ctx)throw new Error("PDF canvas unavailable");
    ctx.fillStyle="#fffefa";ctx.fillRect(0,0,W,H);
    ctx.fillStyle="#392544";ctx.fillRect(0,0,W,13);
    font(23,700);ctx.fillText("달콤한 오락실   /   사주운세",margin,77);
    ctx.fillStyle="#c4a878";ctx.fillRect(margin,99,content,2);
    y=150;
  }
  function finishPage() {
    ctx.fillStyle="#c4a878";ctx.fillRect(margin,H-93,content,1);
    ctx.fillStyle="#6e5d6d";font(21);
    ctx.fillText("사주운세 · 오락 및 참고용",margin,H-53);
    const number=String(pages.length+1);ctx.fillText(number,W-margin-ctx.measureText(number).width,H-53);
    const binary=atob(canvas.toDataURL("image/jpeg",.91).split(",")[1]);
    pages.push({width:W,height:H,jpeg:Uint8Array.from(binary,char=>char.charCodeAt(0))});
  }
  function need(height){if(y+height>limit)newPage();}
  function lines(text,size,weight,width=content){
    font(size,weight);
    const output=[];
    let line="";
    for(const word of text.split(" ")){
      const next=(line+" "+word).trim();
      if(ctx.measureText(next).width<=width){line=next;continue;}
      if(line){output.push(line);line="";}
      for(const char of word){
        if(line&&ctx.measureText(line+char).width>width){output.push(line);line="";}
        line+=char;
      }
    }
    if(line)output.push(line);
    return output;
  }
  function paragraph(text,size,weight,color,lead,after){
    for(const line of lines(text,size,weight)){
      need(lead);font(size,weight);ctx.fillStyle=color;ctx.fillText(line,margin,y+size);y+=lead;
    }
    y+=after;
  }
  function box(x,top,w,h,fill){
    ctx.fillStyle=fill;ctx.fillRect(x,top,w,h);
    ctx.strokeStyle="#dcccae";ctx.lineWidth=1;ctx.strokeRect(x,top,w,h);
  }
  function printLine(text,x,top,size,weight,fill="#32263a",max=content){
    font(size,weight);ctx.fillStyle=fill;ctx.fillText(text,x,top+size,max);
  }
  newPage();
  const blocks=reportBlocks(report,notes);
  for(const [index,block] of blocks.entries()){
    if(block.type==="heading"||block.type==="sub"){
      const large=block.type==="heading";
      const follow=blocks[index+1]?.type;
      const nextPillars=follow==="sub"&&blocks[index+2]?.type==="pillars";
      need((large?64:42)+(follow==="pillars"?154:nextPillars?196:follow==="heading"||follow==="sub"?75:34));
      paragraph(block.text,large?39:29,750,"#492f56",large?49:36,large?9:5);
    } else if(block.type==="text") {
      paragraph(block.text,25,400,"#322a37",33,8);
    } else if(block.type==="pillars"){
      need(154);
      const slot=content/block.items.length;
      block.items.forEach((item,i)=>{
        const x=margin+i*slot;
        box(x,y,slot-8,136,item.label==="일주"?"#fff0d0":"#f7f0f8");
        printLine(item.label,x+12,y+6,24,750);
        item.letters.forEach((letter,j)=>printLine(letter,x+12,y+38+30*j,24,600,"#40264e",slot-25));
        printLine(item.detail,x+12,y+100,21,500,"#655573",slot-25);
      });
      y+=154;
    } else if(block.type==="bars"){
      need(block.items.length*37+12);
      const colors=["#61935d","#ca6268","#bd8a49","#8d8797","#5083b1"];
      block.items.forEach(({label,value,max},i)=>{
        printLine(label,margin,y,24,700);
        ctx.fillStyle="#eae2ed";ctx.fillRect(margin+82,y+10,content-150,15);
        ctx.fillStyle=colors[i];ctx.fillRect(margin+82,y+10,(content-150)*value/max,15);
        printLine(String(value),W-margin-38,y,23,700);y+=37;
      });
      y+=12;
    } else if(block.type==="months"){
      need(184);
      const slot=content/6;
      block.items.forEach(({label,value,max},i)=>{
        const x=margin+(i%6)*slot, top=y+Math.floor(i/6)*85;
        box(x,top,slot-8,74,"#f8f1f8");
        printLine(label,x+8,top+2,22,700);
        printLine(String(value),x+slot-37,top+2,22,700);
        ctx.fillStyle="#ded1e4";ctx.fillRect(x+8,top+44,slot-24,11);
        ctx.fillStyle="#9373ad";ctx.fillRect(x+8,top+44,(slot-24)*value/max,11);
      });
      y+=184;
    } else if(block.type==="timeline"){
      const slot=content/3;
      for(let i=0;i<block.items.length;i+=3){
        need(100);
        block.items.slice(i,i+3).forEach((item,j)=>{
          const x=margin+j*slot;
          box(x,y,slot-8,91,item.current?"#ffedc3":"#f7f0f8");
          item.cells.forEach((text,k)=>printLine(text,x+12,y+4+26*k,21,k===1?750:400,"#533962",slot-25));
        });
        y+=100;
      }
      y+=10;
    }
  }
  finishPage();
  return pdfFromJpegs(pages);
}


