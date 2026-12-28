const CATS=['Gaming','Autos','Natur','Landschaften','Weltraum','Architektur','Minimalistisch','Dark Wallpapers','Anime','Technologie','Abstrakt','Tiere'];
const ADJ=['Aurora','Glut','Nebel','Mitternacht','Koralle','Eis','Dämmerung','Smaragd','Violett'];
const W=Array.from({length:100},(_,i)=>{const c=i%12,n=Math.floor(i/12);return{id:i,c,title:`${ADJ[n]} ${CATS[c].split(' ')[0]}`,pro:[3,6,9].includes(i%10),hue:(n*40+c*23)%360}});
const store=k=>{try{return new Set(JSON.parse(localStorage[k]||'[]'))}catch{return new Set}};
const save=(k,s)=>{try{localStorage[k]=JSON.stringify([...s])}catch{}};
const fav=store('fav'),own=store('own');
let view='home',cat=-1,price='all',dev='phone',q='';
const $=s=>document.querySelector(s);

let D={};
const tile=p=>`<button class="tile" data-open="${p.id}" aria-label="${p.title}">${D[p.id]?`<img loading="lazy" alt="" src="img/thumb/${dev}/${p.id}.webp">`:''}<span>${p.title}</span>${p.pro?`<b>${own.has(p.id)?'✓':'★'}</b>`:''}</button>`;
const btns=(list,key,cur)=>list.map(([v,t])=>`<button data-set="${key}" data-v="${v}" class="${v==cur?'on':''}">${t}</button>`).join('');

function render(){
  $('#cats').innerHTML=btns([[-1,'Alle'],...CATS.map((c,i)=>[i,c])],'cat',cat);
  $('#filters').innerHTML=btns([['phone','Smartphone'],['pc','PC']],'dev',dev)+btns([['all','Alle Preise'],['free','Kostenlos'],['pro','Premium']],'price',price);
  $('#nav').innerHTML=btns([['home','Start'],['all','Entdecken'],['fav','Favoriten'],['own','Gekauft']],'view',view);
  const list=W.filter(p=>(cat<0||p.c==cat)&&(price=='all'||p.pro==(price=='pro'))&&(p.title+' '+CATS[p.c]).toLowerCase().includes(q)&&(view!='fav'||fav.has(p.id))&&(view!='own'||own.has(p.id)));
  const sec=(t,l,k)=>`<h2>${t}</h2><div class="${k} ${dev=='pc'?'pc':''}">${l.map(tile).join('')}</div>`;
  const likes=new Set([...fav].map(i=>W[i].c)),rec=W.filter(p=>likes.size?likes.has(p.c)&&!fav.has(p.id):p.id%7==2).slice(0,10);
  $('#main').innerHTML=view=='home'&&cat<0&&price=='all'&&!q
    ?sec('Beliebte Wallpaper',W.filter(p=>p.id%9==1),'row')+sec('Neu hinzugefügt',W.slice(-10).reverse(),'row')+sec('Premium Wallpapers',W.filter(p=>p.pro).slice(0,10),'row')+sec('Für dich empfohlen',rec,'grid')
    :sec(`${list.length} Wallpaper`,list,'grid')+(list.length?'':'<p>Hier ist noch nichts. Wähle einen anderen Filter oder tippe bei einem Wallpaper auf Favorit oder Kaufen.</p>');
  if(!Object.keys(D).length)$('#main').insertAdjacentHTML('afterbegin','<p>Die Fotos fehlen noch. Starte bei GitHub unter Actions den Lauf „Bilder laden“.</p>');
}

let open,confirmBuy=false;
function show(){
  const p=W[open],locked=p.pro&&!own.has(p.id),d=$('#dlg');
  d.innerHTML=`<h2 style="margin-top:0">${p.title}</h2><p>${CATS[p.c]}, ${D[open]?D[open][dev].join(' × ')+' px':'noch kein Bild'}${p.pro?', Premium':''}</p>${D[open]?`<div class="prev ${locked?'lock':''}"><img alt="${p.title}" src="img/${locked?'thumb/':''}${dev}/${open}.${locked?'webp':'jpg'}"></div><p><a href="${D[open].source}" target="_blank" rel="noopener">Quelle, ${D[open].license}</a></p>`:''}
  <div class="row">${btns([['phone','Smartphone'],['pc','PC']],'dev',dev)}<button data-act="fav">${fav.has(p.id)?'♥ Gemerkt':'♡ Favorit'}</button>
  <button class="on" data-act="${locked?'buy':'load'}">${locked?(confirmBuy?'Demo-Kauf bestätigen':'Für 0,99 € freischalten (Demo)'):'Herunterladen'}</button><button data-act="close">Schließen</button></div>
  ${locked?'<p>Testmodus: Es wird kein Geld abgebucht.</p>':''}`;
  if(!d.open)d.showModal();
}
document.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const{open:o,set,v,act}=b.dataset;
  if(o){open=+o;confirmBuy=false;show()}
  if(set){if(set=='cat'){cat=+v;if(view=='home')view='all'}if(set=='dev')dev=v;if(set=='price')price=v;if(set=='view'){view=v;cat=-1;price='all';scrollTo(0,0)}render();if($('#dlg').open)show()}
  if(act=='close')$('#dlg').close();
  if(act=='fav'){fav.has(open)?fav.delete(open):fav.add(open);save('fav',fav);show();render()}
  if(act=='buy'){if(confirmBuy){own.add(open);save('own',own);render()}confirmBuy=!confirmBuy;show()}
  if(act=='load'&&D[open])download(open,dev);
};
async function download(id,v){
  try{const r=await fetch(`img/${v}/${id}.jpg`);if(!r.ok)throw 0;
    const l=document.createElement('a');l.href=URL.createObjectURL(await r.blob());l.download=`wallora-${id+1}-${v}.jpg`;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),5000)
  }catch{alert('Download fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.')}
}
$('#q').oninput=e=>{q=e.target.value.toLowerCase();render()};
render();
fetch('data.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{j.forEach(d=>{D[d.id]=d;W[d.id].title=d.title.replace(/[<>&"]/g,'')});render()}).catch(()=>{});
if('serviceWorker'in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js');
