const $=id=>document.getElementById(id);
let mode='goals';
let league='nhl',data=null,sort=0,desc=false,token=0;
const fmt=n=>Number.isFinite(n)?n.toLocaleString('cs-CZ',{maximumFractionDigits:2,minimumFractionDigits:2}):'—';
function options(el,items){el.replaceChildren(...items.map(([v,t])=>new Option(t,v)))}
function opponents(){options($('opponent'),[['all','Všichni'],...Object.entries(data.teams).filter(([k])=>k!==$('team').value).sort((a,b)=>a[1].localeCompare(b[1]))])}
async function load(l){league=l;document.body.classList.toggle('nhl-mode',l==='nhl');const t=++token;data=null;$('table').replaceChildren();$('metrics').replaceChildren();$('distribution').replaceChildren();$('updated').textContent='';$('status').textContent='Načítám data…';document.querySelectorAll('[data-league]').forEach(b=>b.classList.toggle('active',b.dataset.league===l));try{const r=await fetch('data/'+l+'.json',{cache:'no-cache'});if(!r.ok)throw Error();const d=await r.json();if(t!==token)return;data=d;options($('team'),[...(l==='nhl'?[['all','Všechny týmy']]:[]),...Object.entries(d.teams).sort((a,b)=>a[1].localeCompare(b[1]))]);opponents();sort=l==='nhl'?9:0;desc=false;render()}catch(e){if(t===token)$('status').textContent='Data zatím nejsou dostupná. Je potřeba dokončit první aktualizaci.'}}
function table(headers,rows){const el=$('table');el.replaceChildren();const head=el.createTHead().insertRow();headers.forEach((h,i)=>{const c=document.createElement('th');c.textContent=h;c.tabIndex=0;c.onclick=()=>{desc=sort===i?!desc:false;sort=i;render()};c.onkeydown=e=>{if(e.key==='Enter')c.click()};head.append(c)});const body=el.createTBody();rows.sort((a,b)=>{let x=a[sort],y=b[sort];return (typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'cs'))*(desc?-1:1)});for(const row of rows){const tr=body.insertRow();row.forEach((v,i)=>tr.insertCell().textContent=typeof v==='number'&&!Number.isInteger(v)?fmt(v):v)}}
function render(){if(!data)return;if(league==='nhl'){renderNhl();return;}const team=$('team').value,s=$('season').value,p=$('period').value,v=$('venue').value,o=$('opponent').value;let games=data.games.filter(g=>(s==='both'||g.season===data.seasons[s==='current'?1:0])&&(g.home===team||g.away===team)&&(v==='all'||g[v]===team)&&(o==='all'||(g.home===team?g.away:g.home)===o));if(p==='custom')games=games.filter(g=>(!$('from').value||g.date>=$('from').value)&&(!$('to').value||g.date<=$('to').value));games.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);if(/^\d+$/.test(p))games=games.slice(0,+p);$('status').textContent=data.teams[team]+' · '+games.length+' zápasů';$('updated').textContent='Aktualizace: '+new Date(data.updated).toLocaleString('cs-CZ');$('metrics').replaceChildren();$('distribution').replaceChildren();if(league==='nhl'){const m=new Map();for(const g of games)for(const [id,name,club,goals,points] of g.players){if(club!==team)continue;const a=m.get(id)||[name,0,0,0];a[1]++;a[2]+=+(goals>0);a[3]+=+(points>0);m.set(id,a)}table(['Hráč','GP','G+','G %','Kurz G','P+','P %','Kurz P'],[...m.values()].map(([n,g,a,b])=>[n,g,a,100*a/g,a?g/a:'—',b,100*b/g,b?g/b:'—']))}else{const rows=games.map(g=>{const h=g.home===team,a=h?g.hr:g.ar,b=h?g.ar:g.hr;return [g.date,data.teams[h?g.away:g.home]||'?',h?'D':'V',a,b,a+b]});const labels=['Tým','Soupeř','Celkem'];for(let i=0;i<3;i++){const sum=rows.reduce((a,r)=>a+r[i+3],0);const d=document.createElement('div');const strong=document.createElement('strong');strong.textContent=fmt(rows.length?sum/rows.length:NaN);d.append(labels[i]+' · průměr',strong,'Součet: '+sum);$('metrics').append(d);const counts=new Map();rows.forEach(r=>counts.set(r[i+3],(counts.get(r[i+3])||0)+1));const p=document.createElement('p');p.textContent=labels[i]+': '+[...counts].sort((a,b)=>a[0]-b[0]).map(([n,c])=>n+' doběhů: '+c+'× ('+fmt(100*c/rows.length)+' %)').join(' · ');$('distribution').append(p)}table(['Datum','Soupeř','D/V','R+','R−','Celkem'],rows)}}
document.querySelectorAll('[data-league]').forEach(b=>b.onclick=()=>load(b.dataset.league));for(const id of ['season','period','venue','opponent','from','to'])$(id).onchange=render;$('team').onchange=()=>{opponents();render()};$('theme').onclick=()=>{document.body.classList.toggle('light');try{localStorage.setItem('light',document.body.classList.contains('light')?'1':'0')}catch(e){}};try{if(localStorage.getItem('light')==='1')document.body.classList.add('light')}catch(e){}load('nhl');
function renderNhl(){
 const filter=$('schedule-mode')?.value||'all';
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const date=['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
 const daily=(data.schedule||[]).filter(g=>g.date===date);
 const eligible=new Set(daily.flatMap(g=>filter==='home'?[g.home]:filter==='away'?[g.away]:[g.home,g.away]));
 const team=$('team').value, current=data.seasons[1], all=new Map(), latest=new Map();
 const games=[...data.games].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 for(const g of games)for(const [id,name,club,goals,points] of g.players){
   if(!latest.has(id))latest.set(id,club);
   if(!all.has(id))all.set(id,{name,history:[]});
   all.get(id).history.push({season:g.season,hit:mode==='goals'?goals>0:mode==='points2'?points>=2:points>0});
 }
 const rows=[];
 for(const [id,p] of all){
   if(team!=='all'&&latest.get(id)!==team)continue;
   if(filter!=='all'&&!eligible.has(latest.get(id)))continue;
   const h=p.history, periods=[h.slice(0,5),h.slice(0,10),h.slice(0,25)];
   const hits=periods.map(a=>a.filter(g=>g.hit).length);
   const fair=periods[2].length===25&&hits[2]>0?25/hits[2]:null;
   const target=fair===null?null:fair*1.10;
   const qualifies=target!==null&&hits[0]>=2&&hits[1]>=3&&hits[2]>=5;
   rows.push([(data.names?.[id]||p.name)+(team==='all'?' · '+latest.get(id):''),h.filter(g=>g.season===current).length,periods[0].length,hits[0],periods[1].length,hits[1],periods[2].length,hits[2],periods[2].length?100*hits[2]/periods[2].length:null,fair,qualifies?target:null]);
 }
 $('status').textContent=(team==='all'?'Všechny týmy':data.teams[team])+' · '+rows.length+' hráčů'+(filter==='all'?'':!Array.isArray(data.schedule)?' · Rozpis zatím není dostupný':' · Program NHL '+date+' · '+eligible.size+' týmů');
 $('updated').textContent='Aktualizace: '+new Date(data.updated).toLocaleString('cs-CZ');
 $('metrics').replaceChildren();$('distribution').textContent='Posledních 25 zápasů: kurz = 25 / počet úspěšných zápasů. Hledaný kurz = kurz × 1,10; minimálně 2/5, 3/10, 5/25, plných 25 GP.';
 const el=$('table');el.replaceChildren();const head=el.createTHead(), top=head.insertRow(), sub=head.insertRow();
 function th(tr,label,col,span=1,rowspan=1){const c=document.createElement('th');c.textContent=label;c.colSpan=span;c.rowSpan=rowspan;if(col!==null){c.tabIndex=0;c.onclick=()=>{desc=sort===col?!desc:col!==0;sort=col;render()};c.onkeydown=e=>{if(e.key==='Enter')c.click()};if(sort===col)c.textContent+=desc?' ↓':' ↑';}tr.append(c);return c}
 th(top,'Hráč',0,1,2).className='sticky-name';th(top,'GP letos',1,1,2).className='sticky-gp';
 const hitLabel=mode==='goals'?'G+':mode==='points2'?'2+ P':'P+';
 ['Posledních 5','Posledních 10','Posledních 25'].forEach((label,i)=>{th(top,label,null,i===2?3:2);th(sub,'GP',2+i*2);th(sub,hitLabel,3+i*2);if(i===2)th(sub,'%',8)});
 th(top,'Kurz 25',9,1,2);th(top,'Hledaný kurz',10,1,2);
 rows.sort((a,b)=>{const x=a[sort],y=b[sort];if(x===null)return y===null?0:1;if(y===null)return -1;return (typeof x==='number'?x-y:String(x).localeCompare(String(y),'cs'))*(desc?-1:1)});
 const body=el.createTBody();for(const row of rows){const tr=body.insertRow();row.forEach((v,i)=>{const td=tr.insertCell();td.textContent=v===null?'—':i===8?fmt(v)+' %':i>=9?fmt(v):v;if(i===0)td.className='sticky-name';if(i===1)td.className='sticky-gp';if(i>=9)td.className='weighted'})}
}
$('schedule-mode')?.addEventListener('change',render);
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));render()});
// Experimentalni model v1.0
const recommendationVersion = '1.0';

function defenseRanks(date, current) {
  const clubs = Object.keys(data.teams);
  const stats = Object.fromEntries(
    clubs.map(t => [t, []])
  );

  const games = data.games
    .filter(g => g.date < date && g.season === current)
    .sort((a,b) => b.date.localeCompare(a.date) || b.id-a.id);

  for (const g of games) {
    if (!stats[g.home] || !stats[g.away]) continue;
    if (!Array.isArray(g.players) || !g.players.length) continue;

    let homeGoals = 0, awayGoals = 0;
    for (const p of g.players) {
      if (p[2] === g.home) homeGoals += Number(p[3]) || 0;
      if (p[2] === g.away) awayGoals += Number(p[3]) || 0;
    }

    stats[g.home].push(awayGoals);
    stats[g.away].push(homeGoals);
  }

  if (clubs.length !== 32 ||
      clubs.some(t => stats[t].length < 10)) return null;

  function rank(limit) {
    return Object.fromEntries(
      clubs.map(t => {
        const a = stats[t].slice(0,limit);
        return [t,a.reduce((s,n)=>s+n,0)/a.length];
      })
      .sort((a,b)=>a[1]-b[1] || a[0].localeCompare(b[0]))
      .map(([t],i)=>[t,i+1])
    );
  }

  return {season:rank(Infinity),l10:rank(10)};
}

const scheduleSelect = $('schedule-mode');

scheduleSelect.add(
  new Option('Dnes doporučení střelci','recommended')
);

const originalRenderNhl = renderNhl;

renderNhl = function() {
  const selected = scheduleSelect.value;

  if (selected === 'recommended' && mode !== 'goals') {
    mode = 'goals';
    document.querySelectorAll('[data-mode]').forEach(b =>
      b.classList.toggle('active',b.dataset.mode === 'goals')
    );
  }

  originalRenderNhl();

  if (mode !== 'goals') return;

  const parts = new Intl.DateTimeFormat('en-US',{
    timeZone:'America/New_York',
    year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date());

  const date = ['year','month','day']
    .map(k=>parts.find(p=>p.type===k).value).join('-');

  const ranks = defenseRanks(date,data.seasons[1]);
  const opponentsToday = new Map();

  for (const g of data.schedule || []) {
    if (g.date !== date) continue;
    opponentsToday.set(g.home,g.away);
    opponentsToday.set(g.away,g.home);
  }

  const team = $('team').value;
  const rows = [...$('table').tBodies[0].rows];
  let count = 0;

  for (const row of rows) {
    const c = row.cells;
    const club = team === 'all'
      ? c[0].textContent.split(' · ').pop()
      : team;

    const opp = opponentsToday.get(club);
    const seasonRank = ranks?.season[opp];
    const l10Rank = ranks?.l10[opp];

    const recommended =
      Number(c[3].textContent) >= 2 &&
      Number(c[5].textContent) >= 3 &&
      Number(c[6].textContent) === 25 &&
      Number(c[7].textContent) >= 5 &&
      seasonRank >= 25 &&
      l10Rank >= 17;

    if (recommended) {
      count++;
      c[0].textContent += ' ★';
      c[0].title = 'Model v1.0 | ' + opp +
        ' | Sezona: ' + seasonRank +
        ' | L10: ' + l10Rank;
      c[0].style.color = '#16a34a';
      c[0].style.fontWeight = 'bold';
    } else if (selected === 'recommended') {
      row.remove();
    }
  }

  if (selected === 'recommended') {
    $('status').textContent = ranks
      ? 'Experimentální model v1.0 · ' +
        count + ' doporučených střelců'
      : 'Nedostatek dat pro hodnocení obran';
  }

  $('distribution').textContent +=
    ' | ★ Experimentální model v1.0: ' +
    'obrana soupeře 25.–32. v sezoně ' +
    'a 17.–32. za posledních 10 zápasů.';
};
