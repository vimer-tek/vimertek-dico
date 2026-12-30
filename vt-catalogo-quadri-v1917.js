/* Vimer Tek Di.Co. 37/08 · Catalogo assistito quadri precablati FV.
   Solo dati generali di catalogo verificabili; NON creare dispositivi montati per deduzione.
   Le ricerche web esterne sono link espliciti, non scraping dal browser statico. */
(function(){
'use strict';
const enabled=()=>state.doc==='Di.Co.'&&state.installationType==='Fotovoltaico';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&#39;'}[c]));
const clean=v=>String(v??'').trim();
const code=v=>clean(v).toUpperCase().replace(/[\s._-]/g,'');
const BRANDS=[
 ['CHINT','CHINT'],['GEWISS','Gewiss'],['ABB','ABB'],
 ['SCHNEIDER ELECTRIC','Schneider Electric'],['HAGER','Hager'],['EATON','Eaton'],
 ['SIEMENS','Siemens'],['BTICINO','BTicino'],['OTHER','Altra marca']
];
const CATALOG=[
 {
  brand:'CHINT',model:'CHTSB2102S',board:'QDC',
  name:'Quadro di stringa DC con sezionatori · 2 stringhe / 2 MPPT',
  features:[
   '2 stringhe FV e 2 MPPT indipendenti',
   'Tensione massima nominale di catalogo: 1.000 V DC',
   'Sezionamento dichiarato: 2 × (4 poli, 32 A)',
   'SPD lato DC tipo 2 riportato nel catalogo CHINT 2022',
   'Contenitore IP65, 24 moduli DIN (2 × 12)'
  ],
  fields:{
   sigla:'CHINT CHTSB2102S',
   sez:'2 × sezionatori DC 4 poli 32 A (catalogo CHINT; verificare targa e cablaggio)',
   spd:'SPD DC tipo 2 (catalogo CHINT 2022; controllare dotazione e modello reale)'
  },
  sources:[
   {title:'CHINT · Catalogo prodotti 2025, quadro con sezionatori',url:'https://chint.it/wp-content/uploads/2025/07/Catalogo-prodotti-Chint-2025_EC-2.pdf#page=359'},
   {title:'CHINT · Catalogo sintetico 2022, SPD DC tipo 2',url:'https://chint.it/wp-content/uploads/2022/02/Catalogo-Sintetico-Chint-2022.pdf#page=194'}
  ],
  warnings:[
   'Il catalogo non identifica la marca e il modello di ciascun apparecchio montato.',
   'La presenza e le caratteristiche delle cartucce gPV NON sono dimostrate dal solo codice CHTSB2102S. Verificare targa e contenuto del quadro.',
   'CHTSB2102S (sezionatore) non va confuso con CHTSB2102 (magnetotermico) o con le varianti SF.'
  ]
 },
 {
  brand:'CHINT',model:'CHTAC32300',board:'QAC',
  name:'Quadro AC monofase con magnetotermico differenziale e SPD',
  features:[
   'Quadro monofase 230 V AC, potenza di catalogo 6 kW',
   'Protezione dichiarata: MTD 2 poli, 32 A, soglia differenziale 300 mA',
   'Scaricatore di sovratensione AC 1P+N tipo 2',
   'Contenitore IP65, 8 moduli DIN'
  ],
  fields:{
   sigla:'CHINT CHTAC32300',
   mt:'MTD 2 poli 32 A, IΔn 300 mA (catalogo CHINT; verificare codice dell’interruttore)',
   spd:'SPD AC 1P+N tipo 2 (catalogo CHINT; verificare modello e dati di targa)'
  },
  sources:[
   {title:'CHINT · Scheda ufficiale CHTAC32300',url:'https://chint.it/prodotto/chtac32300/'},
   {title:'CHINT · Catalogo prodotti 2025',url:'https://chint.it/wp-content/uploads/2025/07/Catalogo-prodotti-Chint-2025_EC-2.pdf#page=361'}
  ],
  warnings:[
   'Il produttore non identifica con certezza sul riepilogo online il codice esatto dell’interruttore interno.',
   'Non è possibile attribuire automaticamente il tipo differenziale F: confermarlo dalla targhetta e dalla scheda dell’apparecchio.',
   'Alcuni testi generici di famiglia del produttore contengono valori diversi dalla scheda del modello: prevalgono codice, targa e documenti specifici.'
  ]
 }
];
let last={brand:'CHINT',model:'',item:null,practice:''};
const currentPractice=()=>String(state.practiceNo||'');
const chosen=()=>CATALOG.find(x=>code(x.brand)===code(last.brand)&&code(x.model)===code(last.model))||null;
const boardLabels={QDC:'Quadro DC',QAC:'Quadro AC'};
const sourceLinks=item=>item.sources.map(x=>'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>').join(' · ');
function detailed(item){
 const sec=state.vtPvBoardData?.sections?.[item.board]||{};
 const rows=Object.entries(item.fields).map(([field,text])=>{
  const existing=String(sec[field]||'').trim();
  return '<tr><th style="text-align:left">'+esc(({sigla:'Codice quadro',sez:'Sezionamento DC',spd:'Scaricatore SPD',mt:'Protezione AC'}[field]||field))+'</th>'+
   '<td>'+esc(text)+'</td><td>'+(existing?esc(existing):'<span class="muted">Vuoto, importabile</span>')+'</td>'+
   '<td>'+(existing&&existing!==text?'Esistente: non verrà modificato':existing?'Già presente':'Proposto')+'</td></tr>';
 }).join('');
 const notes=item.warnings.map(x=>'<li>'+esc(x)+'</li>').join('');
 return '<div class="card" style="border-left:4px solid #d5a047"><h3>Risultato documentato: '+esc(item.brand+' '+item.model)+'</h3>'+
 '<p><b>'+esc(item.name)+'</b> · '+esc(boardLabels[item.board])+'</p>'+
 '<ul>'+item.features.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+
 '<p><b>Fonti:</b> '+sourceLinks(item)+'</p>'+
 '<h4>Confronto con i dati già presenti nella pratica</h4>'+
 '<div style="overflow-x:auto"><table class="table"><thead><tr><th>Dato</th><th>Catalogo</th><th>Già registrato</th><th>Azione</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
 '<h4>Da verificare sul quadro realmente consegnato</h4><ul>'+notes+'</ul>'+
 '<div class="actions"><button type="button" onclick="vtBoardCatalog.importData()">Importa solo dati generali nei campi vuoti</button>'+
 '<button type="button" class="secondary" onclick="vtBoardCatalog.openOfficial()">Apri fonte del produttore</button></div>'+
 '<p class="muted">Non aggiunge automaticamente interruttori, fusibili o SPD alla lista dispositivi finché non sono identificati singolarmente. Non convalida la Di.Co. o il progetto.</p></div>';
}
const box=()=>enabled()?'<div class="card" id="vt-board-catalog">'+
 '<h2>Ricerca quadro precablato per marca e modello</h2>'+
 '<p class="muted">Cerca prima nel catalogo tecnico verificato. Per i modelli non presenti puoi aprire una ricerca web mirata alle schede del produttore. L’importazione riguarda solo caratteristiche generali documentate; i dispositivi interni devono essere confermati.</p>'+
 '<div class="grid"><label>Marca / produttore<input id="vt-lookup-brand" list="vt-catalog-brands" value="'+esc(last.brand)+'" placeholder="Es. CHINT, ABB, GEWISS">'+
 '<datalist id="vt-catalog-brands">'+BRANDS.filter(x=>x[0]!=='OTHER').map(([v])=>'<option value="'+esc(v)+'"></option>').join('')+'</datalist></label>'+
 '<label>Codice / modello esatto del quadro<input id="vt-lookup-model" value="'+esc(last.model)+'" placeholder="Es. CHTSB2102S"></label></div>'+
 '<div class="actions"><button type="button" onclick="vtBoardCatalog.search()">Verifica modello nel catalogo</button>'+
 '<button type="button" class="secondary" onclick="vtBoardCatalog.openWeb()">Cerca online scheda tecnica</button></div>'+
 (last.model&&last.practice===currentPractice()?(chosen()?detailed(chosen()):
  '<p><b>Codice non presente nel catalogo verificato dell’app.</b> Usa «Cerca online scheda tecnica». Una ricerca web non importa dati automaticamente; per un riconoscimento automatico generalizzato serve un servizio online dedicato.</p>'):'')+
 '</div>':'';
const oldCircuits=circuits;
circuits=function(){return enabled()?box()+oldCircuits():oldCircuits();};
const read=()=>{last.brand=document.getElementById('vt-lookup-brand')?.value||'CHINT';last.model=clean(document.getElementById('vt-lookup-model')?.value);last.practice=currentPractice();return !!last.model;};
const external=(q)=>'https://www.google.com/search?q='+encodeURIComponent(q);
window.vtBoardCatalog={
 catalog:CATALOG,
 search(){if(!enabled())return;if(!read())return alert('Inserisci il modello esatto stampato sul quadro.');last.item=chosen();render();},
 openWeb(){
  if(!enabled())return;
  if(!read())return alert('Inserisci prima il modello esatto del quadro.');
  const d=BRANDS.find(([id])=>id===last.brand)?.[1]||last.brand;
  const site=code(last.brand)==='CHINT'?' site:chint.it':'';
  const q=d+' '+last.model+' quadro precablato scheda tecnica PDF'+site;
  window.open(external(q),'_blank','noopener,noreferrer');
 },
 openOfficial(){
  const item=chosen();if(!enabled()||!item||last.practice!==currentPractice())return;
  window.open(item.sources[0].url,'_blank','noopener,noreferrer');
 },
 importData(){
  const item=chosen();if(!enabled()||!item||last.practice!==currentPractice())return alert('Esegui di nuovo la ricerca per questa pratica.');
  if(state.vtPro?.locked)return alert('Questa revisione è bloccata. Apri una revisione modificabile.');
  const desc=Object.entries(item.fields).filter(([k])=>!String(state.vtPvBoardData?.sections?.[item.board]?.[k]||'').trim()).map(([k])=>k);
  if(!confirm('Importare esclusivamente i '+desc.length+' campi attualmente vuoti del '+boardLabels[item.board]+'? I dati esistenti non saranno sovrascritti. Nessun dispositivo sarà considerato verificato o aggiunto automaticamente.'))return;
  if(!state.vtPvBoardData||typeof state.vtPvBoardData!=='object')state.vtPvBoardData={};
  if(!state.vtPvBoardData.sections)state.vtPvBoardData.sections={};
  const section=state.vtPvBoardData.sections[item.board]||{};
  for(const [k,v] of Object.entries(item.fields))if(!String(section[k]||'').trim())section[k]=v;
  state.vtPvBoardData.sections[item.board]=section;
  if(!Array.isArray(state.vtBoardCatalogRefs))state.vtBoardCatalogRefs=[];
  const old=state.vtBoardCatalogRefs.findIndex(x=>x.board===item.board&&x.model===item.model);
  const rec={board:item.board,brand:item.brand,model:item.model,sources:item.sources.map(x=>({url:x.url,title:x.title})),importedAt:new Date().toISOString().slice(0,10),kind:'Dati generali di catalogo; non verifica dispositivi installati'};
  if(old>=0)state.vtBoardCatalogRefs[old]=rec;else state.vtBoardCatalogRefs.push(rec);
  state.vtPvSchemaValidated='';state.vtPvSchemaValidatedOn='';state.vtPvSchemaFingerprint='';
  save(false);render();
 }
};
})();