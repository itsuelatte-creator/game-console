import { cleanRecord, shareGames } from './share-model.mjs?v=chimney-santa';

export function mountChallengeShare(actions,game,{record=()=>'',label=()=>shareGames[game]}={}){
  if(!actions||actions.querySelector(':scope > .friend-challenge')||!Object.hasOwn(shareGames,game))return;
  const button=document.createElement('button');
  button.type='button';button.className='friend-challenge';button.textContent='친구에게 도전장 보내기';
  const status=document.createElement('span');
  status.className='friend-challenge-status';status.role='status';
  status.hidden=true;
  actions.append(button,status);

  button.addEventListener('click',async()=>{
    const target=cleanRecord(record());
    const url=new URL('./',import.meta.url);
    url.searchParams.set('game',game);
    if(target)url.searchParams.set('record',target);
    const title='친구 도전장';
    const text=target
      ?label()+'에서 '+target+'을 기록했어요. 내 기록에 도전해 보세요!'
      :label()+'에 도전해 보세요!';
    status.hidden=true;
    if(typeof navigator.share==='function'){
      try {await navigator.share({title,text,url:url.href});return;}
      catch(error){if(error.name==='AbortError')return;}
    }
    status.hidden=false;
    try{
      await navigator.clipboard.writeText(text+'\n'+url.href);
      status.textContent='도전장 링크를 복사했어요.';
    }catch{
      const field=document.createElement('input');
      field.type='url';field.readOnly=true;field.value=url.href;
      field.setAttribute('aria-label','도전장 링크');
      status.replaceChildren(field);field.select();
    }
  });
}
