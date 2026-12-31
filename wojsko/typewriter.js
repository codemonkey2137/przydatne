/* WOJSKO / opcjonalny efekt maszyny do pisania, bez bibliotek. */
(() => {
  'use strict';
  const selector = '.typewriter-ink';
  const blocked = 'script,style,textarea,input,select,option,button,pre,code,kbd,samp,svg,math,[contenteditable]:not([contenteditable="false"]),[aria-hidden="true"],.tw-run';
  const split = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('pl',{granularity:'grapheme'}) : null;
  function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.codePointAt(0),16777619);}return h>>>0;}
  function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
  function restore(el){for(const run of el.querySelectorAll('.tw-run')){if(run.closest(selector)!==el)continue;run.replaceWith(document.createTextNode(run.dataset.original||''));}el.normalize();}
  function apply(el,opts={}){
    if(!(el instanceof Element))return;
    restore(el);
    const strength=Math.max(0,Math.min(1.5,Number(opts.strength ?? el.dataset.twStrength ?? .65)||0));
    if(!strength)return;
    const random=rng(hash((opts.seed??el.dataset.twSeed??'wojsko')+'|'+el.textContent));
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode(n){const p=n.parentElement;return p&&p.closest(selector)===el&&!p.closest(blocked)&&/\S/.test(n.data)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}});
    const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    const signed=()=>random()*2-1;
    const unit=(v,u)=>`${v.toFixed(4)}${u}`;
    for(const n of nodes){
      const run=document.createElement('span');run.className='tw-run';run.dataset.original=n.data;
      const readable=document.createElement('span');readable.className='tw-readable';readable.textContent=n.data;run.append(readable);
      const visual=document.createElement('span');visual.setAttribute('aria-hidden','true');
      for(const token of n.data.split(/(\s+)/u)){
        if(!token)continue;if(/^\s+$/u.test(token)){visual.append(document.createTextNode(token));continue;}
        const word=document.createElement('span');word.className='tw-word';
        const letters=split?Array.from(split.segment(token),x=>x.segment):Array.from(token);
        if(letters.length>18)word.classList.add('tw-long');
        for(const letter of letters){
          const g=document.createElement('span');g.className='tw-glyph';g.textContent=letter;
          const props={'--tw-ink':unit(100-random()*9*strength,'%'),'--tw-tint':random()<.5?'black':'white','--tw-lh':unit(1.48+signed()*.07*strength,'em'),'--tw-opacity':(1-random()*.26*strength).toFixed(3),'--tw-x':unit(signed()*.025*strength,'em'),'--tw-y':unit(signed()*.085*strength,'em'),'--tw-rot':unit(signed()*3.8*strength,'deg'),'--tw-space':unit(signed()*.042*strength,'em'),'--tw-sx':unit(signed()*.028*strength,'em'),'--tw-sy':unit(signed()*.035*strength,'em'),'--tw-blur':unit(random()*.018*strength,'em')};
          for(const [k,v] of Object.entries(props))g.style.setProperty(k,v);
          word.append(g);
        }visual.append(word);
      }run.append(visual);n.replaceWith(run);
    }
  }
  function each(root,fn,opts){if(root instanceof Element&&root.matches(selector))fn(root,opts);for(const el of root.querySelectorAll(selector))fn(el,opts);}
  window.WojskoTypewriter={apply:(root=document,opts={})=>each(root,apply,opts),restore:(root=document)=>each(root,restore)};
  function start(){window.WojskoTypewriter.apply();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();