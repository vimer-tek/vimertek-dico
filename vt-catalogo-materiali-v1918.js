/* Vimer Tek Di.Co. 37/08 — catalogo multimarca materiali, sorgenti e importazione guidata.
 * GitHub Pages è statico: nessuno scraping implicito di cataloghi esterni.
 * Il catalogo iniziale comprende solo codici controllati con fonti del produttore.
 * I modelli sconosciuti richiedono validazione manuale e fonte, non dati inventati.
 */
(function(){
'use strict';
const LIBRARY_KEY='vt_dico_catalogo_materiali_v1';
const CATEGORIES=[
 'Modulo fotovoltaico','Inverter ibrido','Inverter di stringa','Batteria accumulo',
 'Quadro DC / sezionatore','Quadro AC / protezione','Fusibili di stringa','SPD DC','SPD AC',
 'Interruttore magnetotermico','Interruttore differenziale','Magnetotermico differenziale',
 'Cavo solare DC','Cavo AC','Cavo elettrico','Connettori FV','Struttura fissaggio / zavorre',
 'Frutto / presa','Interruttore / deviatore serie civile','Presa dati RJ45','Presa TV/SAT',
 'Corpo illuminante','Telecamera IP','NVR / DVR','Switch PoE','Switch di rete',
 'Router / firewall','Centrale antintrusione','Sensore PIR','Sirena esterna',
 'Armadio rack','Alimentatore','UPS','Sensore / comando','Altro'
];
const BRANDS=[
 'ABB','AVE','Beghelli','BTicino','CHINT','Deye','Eaton','Finder','Gewiss',
 'Hager','Hikvision','Legrand','MikroTik','Schneider Electric','Siemens',
 'SUNERG','Tenda','Trina Solar','UNIKS','V-TAC','Vimar','Urmet'
];
// A product family is not interchangeable with another model or suffix.
const BUILT_IN=[
 {
  brand:'V-TAC',model:'VT-51201-W',type:'Batteria accumulo',
  title:'Batteria rack LV LiFePO4 5,12 kWh',
  specs:'Energia nominale 5,12 kWh; tensione nominale 51,2 V; capacità nominale 100 Ah; tecnologia LiFePO4. Verificare compatibilità inverter, BMS, connessioni e manuale.',
  series:'',source:'https://www.v-tac.eu/images/certificates/Technical-Specs/12323-VT-51201-W-Technical-Specs-1.pdf',
  sourceTitle:'V-TAC · scheda tecnica VT-51201-W',status:'Fonte produttore · modello esatto'
 },
 {
  brand:'Deye',model:'SUN-6K-SG05LP1-EU',type:'Inverter ibrido',
  title:'Inverter ibrido monofase LV 6 kW · 2 MPPT',
  specs:'Potenza AC nominale 6 kW; due MPPT; accumulo a bassa tensione. Verificare revisioni, parametri nazionali CEI 0-21, corrente e protezioni nel manuale esatto.',
  series:'',source:'https://fr.deyeinverter.com/product/hybrid-inverter-1/sun3-6-5-6-7-6-8ksg05lp1eu-3-68kw-single-phase.html',
  sourceTitle:'Deye · pagina famiglia SUN-(3.6-10)K-SG05LP1-EU',status:'Fonte produttore · famiglia include modello'
 },
 {
  brand:'Trina Solar',model:'TSM-NEG9RC.27',type:'Modulo fotovoltaico',
  title:'Famiglia Vertex S+ TSM-NEG9RC.27',
  specs:'Famiglia di moduli bifacciali doppio vetro 1762 × 1134 × 30 mm. Potenza Wp specifica DA LEGGERE sulla targhetta del modulo (non dedotta dal solo codice famiglia).',
  series:'Vertex S+',source:'https://www.trinasolar.com/it/NEG9RC.27/',
  sourceTitle:'Trina Solar · pagina prodotto NEG9RC.27',status:'Fonte produttore · famiglia, variante Wp da confermare'
 }
];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=v=>String(v??'').trim();
const canonical=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const brandKey=v=>{const x=canonical(v);return x==='TRINA'?'TRINASOLAR':x==='VTECH'?'VTAC':x;};
const typeIsFrutto=v=>/frutto|serie civile|presa dati|presa tv/i.test(v);
const validSource=s=>{const v=clean(s);return v.length<=1200&&/^https:\/\/(?:[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.)+[a-z]{2,63}(?::443)?(?:[/?#][^\s]*)?$/i.test(v);};
const match=(a,b)=>brandKey(a.brand)===brandKey(b.brand)&&canonical(a.model)===canonical(b.model);
let draft={brand:'',model:'',type:'',qty:'1',area:'',specs:'',source:'',series:'',practice:'',selected:null,status:''};
const practice=()=>String(state.practiceNo||'');
const scope=()=>String(state.installationType||'Impianto elettrico');
const draftsFor=()=>{if(draft.practice!==practice()){draft={brand:'',model:'',type:'',qty:'1',area:'',specs:'',source:'',series:'',practice:practice(),selected:null,status:''};}return draft;};
function library(){
 try{
  const x=JSON.parse(localStorage.getItem(LIBRARY_KEY)||'[]');
  return Array.isArray(x)?x.filter(item=>item&&typeof item==='object'&&typeof item.brand==='string'&&typeof item.model==='string').slice(0,2000):[];
 }catch(err){return [];}
}
function saveLibrary(items){
 try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(items.slice(-2000)));return true;}
 catch(err){alert('Impossibile salvare la libreria locale: '+(err.message||'spazio esaurito')+'. Esporta prima un backup.');return false;}
}
const options=(value,label,selected)=>'<option value="'+esc(value)+'"'+(selected===value?' selected':'')+'>'+esc(label)+'</option>';
const valField=(id,label,value,placeholder='')=>'<label>'+esc(label)+'<input id="'+id+'" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'"></label>';
const searchState=()=>draftsFor();
function findRecord(){
 const d=searchState();
 if(!d.brand||!d.model)return null;
 return BUILT_IN.find(x=>match(x,d))||library().find(x=>match(x,d))||null;
}
function read(){
 const d=searchState();
 for(const key of ['brand','model','type','qty','area','specs','source','series']){
  const el=document.getElementById('vtMat_'+key);
  if(el)d[key]=key==='specs'?String(el.value||'').trim():clean(el.value);
 }
 return d;
}
function manufacturerSearch(){
 const d=read();
 if(!d.brand||!d.model){alert('Inserisci prima marca e modello esatto.');return;}
 const query='"'+d.brand+'" "'+d.model+'" (scheda tecnica OR datasheet OR catalogo PDF) produttore';
 window.open('https://www.google.com/search?q='+encodeURIComponent(query),'_blank','noopener,noreferrer');
}
function productArea(){
 const d=searchState(),x=d.selected;
 const current=scope();
 const items=current==='Impianto elettrico'?state.vtGeneralMaterials||[]:state.vtDevices||[];
 const count=items.filter(y=>canonical(y.brand)===canonical(d.brand)&&canonical(y.model)===canonical(d.model)).length+
 (state.fruits||[]).filter(y=>canonical(y.brand)===canonical(d.brand)&&canonical(y.model)===canonical(d.model)).length;
 const validLink=x?.source&&validSource(x.source);
 const inputDesc=x?'<h3>'+esc(x.title||x.type||x.model)+'</h3>'+
 '<p><b>'+esc(x.brand)+' · '+esc(x.model)+'</b> · '+esc(x.status||'Scheda personalizzata')+'</p>'+
 '<p>'+esc(x.specs||'Nessuna specifica aggiuntiva registrata.')+'</p>'+
 (validLink?'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(x.source)+'">Apri scheda / fonte tecnica</a></p>':'')+
 '<p class="muted">Il codice identifica una scheda di prodotto, non prova che sia stato realmente installato. Confronta codice, revisione e dati di targa con il materiale consegnato.</p>':
 d.model?'<p><b>Codice non presente nella libreria verificata.</b> Puoi cercare la scheda online, riportarne le caratteristiche e salvarla come scheda personale dopo verifica. Nessun dato viene inventato.</p>':
 '<p class="muted">Puoi cercare qualunque prodotto per marca e codice; per ora le schede compilate automaticamente sono limitate ai modelli verificati o alle schede che hai salvato personalmente.</p>';
 return '<div class="card" id="vt-material-catalog">'+
 '<h2>Ricerca materiali multimarca · schede tecniche</h2>'+
 '<p class="muted">Ricerca per marca e modello esatto: inverter, moduli FV, batterie, cavi, interruttori, SPD, frutti, dispositivi di rete e sicurezza. Importa nella pratica conservando fonte e caratteristiche, senza attribuire automaticamente la conformità.</p>'+
 '<div class="grid">'+
 '<label>Categoria prodotto<select id="vtMat_type">'+
 options('','Seleziona categoria',d.type)+CATEGORIES.map(x=>options(x,x,d.type)).join('')+'</select></label>'+
 '<label>Marca / produttore<input id="vtMat_brand" list="vt-material-brands" value="'+esc(d.brand)+'" placeholder="Es. CHINT, Trina Solar, Deye">'+
 '<datalist id="vt-material-brands">'+BRANDS.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist></label>'+
 valField('vtMat_model','Codice esatto / modello',d.model,'Es. VT-51201-W')+
 valField('vtMat_qty','Quantità installata',d.qty,'Es. 1')+
 valField('vtMat_area','Locale / posizione',d.area,'Es. Terrazza, quadro AC, soggiorno')+
 valField('vtMat_series','Serie civile o famiglia prodotto (se utile)',d.series,'Es. Living Now')+
 '</div><div class="actions">'+
 '<button type="button" onclick="vtMaterialCatalog.search()">Verifica modello nella libreria</button>'+
 '<button type="button" class="secondary" onclick="vtMaterialCatalog.openWeb()">Cerca scheda sul web</button>'+
 '</div>'+
 '<div class="box" style="margin:10px 0">'+inputDesc+'</div>'+
 (current==='Fotovoltaico'?'<label style="display:flex;align-items:center;gap:8px"><input id="vt-material-sync" type="checkbox" style="width:auto"> Aggiorna anche i campi generali dell’impianto FV ancora vuoti, solo dove la scheda identifica dati certi (mai caratteristiche mancanti o potenza di una famiglia di moduli)</label>':'')+
 '<h3>Caratteristiche documentate e fonte</h3>'+
 '<div class="grid">'+
 '<label>Caratteristiche tecniche (riportare solo i dati verificati)<textarea id="vtMat_specs" rows="3" placeholder="Es. 5,12 kWh, 51,2 V, LiFePO4; targa verificata">'+esc(d.specs)+'</textarea></label>'+
 valField('vtMat_source','Link HTTPS a scheda ufficiale / PDF verificato',d.source,'https://...')+
 '</div>'+
 (count?'<p><strong>Attenzione:</strong> '+count+' materiale/i della stessa marca e modello già registrato/i in questa pratica. Verifica prima di duplicare.</p>':'')+
 '<div class="actions">'+
 '<button type="button" onclick="vtMaterialCatalog.addToPractice()">+ Inserisci materiale nella pratica</button>'+
 '<button type="button" class="secondary" onclick="vtMaterialCatalog.savePersonal()">Salva scheda verificata nella libreria personale</button>'+
 '<button type="button" class="secondary" onclick="vtMaterialCatalog.exportLibrary()">Esporta libreria JSON</button>'+
 '</div><div class="grid"><label>Ripristina libreria personale da backup JSON<input type="file" id="vt-material-library-import" accept=".json,application/json"></label>'+
 '<div class="actions"><button type="button" class="secondary" onclick="vtMaterialCatalog.importLibrary()">Importa schede dal backup</button></div></div>'+
 '<p class="muted">Le schede personali sono salvate solo in questo browser. L’export JSON permette di crearne un backup e l’importazione unisce le schede per codice esatto. Per l’estrazione automatica da PDF online serve un servizio autenticato: il browser statico non può leggere tutti i cataloghi.</p>'+
 '</div>';
}
function ordinaryMaterials(){
 const rows=Array.isArray(state.vtGeneralMaterials)?state.vtGeneralMaterials:[];
 if(scope()!=='Impianto elettrico')return '';
 return '<div class="card"><h3>Altri materiali elettrici registrati ('+rows.length+')</h3>'+
 '<p class="muted">Cavi, protezioni, corpi illuminanti, accessori e apparecchi diversi dai frutti. Questi materiali sono inclusi nella relazione tecnica stampata.</p>'+
 (rows.length?'<div style="overflow-x:auto"><table class="table"><thead><tr><th>Tipo</th><th>Marca / codice</th><th>Q.tà</th><th>Posizione</th><th>Documentazione</th><th></th></tr></thead><tbody>'+
 rows.map((x,i)=>'<tr><td>'+esc(x.type)+'</td><td>'+esc(x.brand+' / '+x.model)+'</td><td>'+esc(x.qty)+'</td><td>'+esc(x.area)+'</td>'+
 '<td>'+(validSource(x.catalogSource)?'<a href="'+esc(x.catalogSource)+'" target="_blank" rel="noopener noreferrer">Scheda tecnica</a>':'Da integrare')+'</td>'+
 '<td><button class="danger" type="button" onclick="vtMaterialCatalog.removeGeneral('+i+')">×</button></td></tr>').join('')+
 '</tbody></table></div>':'<p>Nessun altro materiale registrato.</p>')+'</div>';
}
const oldMaterials=materials;
materials=function(){return productArea()+oldMaterials()+ordinaryMaterials();};
const oldPrintPart=printPart;
printPart=function(id){
 const body=oldPrintPart(id);
 if(id!=='materials')return body;
 const misc=(state.vtGeneralMaterials||[]).filter(x=>x&&x.brand&&x.model);
 const annotated=(scope()==='Impianto elettrico'?state.fruits||[]:state.vtDevices||[]).filter(x=>x&&x.catalogSource);
 const extra=(misc.length?'<h3>Altri materiali elettrici / dispositivi registrati</h3>'+
 printableTable(['Tipo','Marca / modello','Q.tà','Posizione','Caratteristiche / fonte'],misc.map(x=>[x.type,x.brand+' / '+x.model,x.qty,x.area,[x.specs,x.catalogSource].filter(Boolean).join(' · ')])):'')+
 (annotated.length?'<h3>Riferimenti tecnici materiali registrati</h3>'+
 printableTable(['Marca / modello','Caratteristiche dichiarate','Fonte tecnica','Stato'],annotated.map(x=>[x.brand+' / '+x.model,x.catalogSpecs||'',x.catalogSource||'',x.catalogStatus||'Da verificare'])):'');
 return extra?body+'<section class="print-section"><h2>Materiali identificati per codice di prodotto</h2>'+extra+'<p class="notice">La fonte di catalogo non sostituisce la verifica di targa e posa del materiale effettivamente installato.</p></section>':body;
};
const enforce=()=>state.vtPro?.locked===true;
function setSelected(record){
 const d=searchState();
 if(record){
  d.selected={...record};
  d.type=record.type;
  if(!d.specs)d.specs=record.specs||'';
  if(!d.source)d.source=record.source||'';
  if(!d.series)d.series=record.series||'';
  d.status=record.status||'Scheda personale, non certificata dal software';
 }else{d.selected=null;d.status='';}
}
function validEntry(d,requireSource){
 const qty=Number(d.qty);
 if(!d.brand||!d.model||!d.type){alert('Compila categoria, marca e codice esatto.');return false;}
 if(!Number.isInteger(qty)||qty<1||qty>100000){alert('Indica una quantità intera valida.');return false;}
 if(requireSource&&!validSource(d.source)){alert('Per salvare una scheda personale serve un link HTTPS valido alla fonte tecnica, verificato da te.');return false;}
 if(d.source&&!validSource(d.source)){alert('Il link alla scheda tecnica deve essere HTTPS e valido.');return false;}
 return true;
}
function ensureDeviceArray(){if(!Array.isArray(state.vtDevices))state.vtDevices=[];return state.vtDevices;}
function syncPvFields(record,selected,qty){
 if(scope()!=='Fotovoltaico'||document.getElementById('vt-material-sync')?.checked!==true)return;
 const item=selected&&match(record,selected)?selected:null;
 if(!item||!BUILT_IN.some(x=>match(x,item)))return;
 const put=(key,value)=>{if(!clean(state[key])&&value)state[key]=String(value);};
 if(item.brand==='Deye'&&item.model==='SUN-6K-SG05LP1-EU'){
  put('vtPvInverter','Deye SUN-6K-SG05LP1-EU');
  put('vtPvPotenzaInverter','6');
 }
 if(item.brand==='V-TAC'&&item.model==='VT-51201-W'){
  put('vtPvAccumulo',qty+' × V-TAC VT-51201-W');
  put('vtPvAccumuloKwh',(5.12*qty).toFixed(2).replace('.',','));
 }
 if(item.brand==='Trina Solar'&&item.model==='TSM-NEG9RC.27'){
  put('vtPvModuli','Trina Solar TSM-NEG9RC.27');
  put('vtPvNmoduli',qty);
  // Wp purposely not inferred: multiple ratings share the same family code.
 }
}
function add(){
 if(enforce())return alert('Pratica bloccata: apri una revisione modificabile prima di inserire materiali.');
 const d=read();if(!validEntry(d,false))return;
 if(d.selected&&!match(d.selected,d))return alert('Hai cambiato marca o codice dopo la ricerca. Verifica nuovamente il modello prima di importarlo: non posso attribuirgli la scheda precedente.');
 const qty=Number(d.qty);
 const existing=[...(state.vtDevices||[]),...(state.vtGeneralMaterials||[]),...(state.fruits||[])].some(x=>
  match(x,d)&&String(x.area||x.room||'').trim().toUpperCase()===d.area.toUpperCase());
 if(existing&&!confirm('Questa marca e questo modello sono già presenti nello stesso locale / posizione. Vuoi aggiungerne un’altra riga?'))return;
 const selected=d.selected&&match(d.selected,d)?d.selected:null;
 const source=d.source||selected?.source||'';
 const specs=d.specs||selected?.specs||'';
 const status=selected?.status||'Dati dichiarati dall’operatore · verificare';
 const record={type:d.type,brand:d.brand,model:d.model,qty,area:d.area||'Da indicare',
  notes:specs?specs.slice(0,260):'',catalogSource:source,catalogSpecs:specs,catalogStatus:status,
  catalogAddedAt:new Date().toISOString().slice(0,10)};
 syncPvFields(record,selected,qty);
 if(scope()==='Impianto elettrico'){
  if(typeIsFrutto(d.type)){
   if(!Array.isArray(state.fruits))state.fruits=[];
   state.fruits.push({...record,room:record.area,series:d.series||'',type:d.type});
  }else{
   if(!Array.isArray(state.vtGeneralMaterials))state.vtGeneralMaterials=[];
   state.vtGeneralMaterials.push(record);
  }
 }else{
  ensureDeviceArray().push({...record,category:scope()});
 }
 // Invalidate prior technical approval; importing a catalog item alone cannot restore it.
 state.dicoMaterialsVerified='';
 state.vtPvSchemaValidated='';
 state.vtPvSchemaValidatedOn='';
 state.vtPvSchemaFingerprint='';
 if(state.vtV1910?.ministerial)state.vtV1910.ministerial.confirmMaterials=false;
 save(false);
 render();
}
function savePersonal(){
 if(enforce())return;
 const d=read();if(!validEntry(d,true))return;
 if(d.selected&&!match(d.selected,d))return alert('Il modello è cambiato: ripeti la ricerca prima di salvare la scheda.');
 if(!d.specs){alert('Indica almeno una caratteristica verificata tratta dal documento.');return;}
 if(!confirm('Hai controllato che marca, modello e caratteristiche corrispondano alla scheda tecnica del produttore indicata? Il software non verifica automaticamente il PDF.'))return;
 const lib=library();
 if(BUILT_IN.some(x=>match(x,d)))return alert('Questo codice è già presente tra le schede ufficiali di base. Per aggiornarlo serve una revisione del catalogo, non una sostituzione locale.');
 const record={brand:d.brand,model:d.model,type:d.type,series:d.series||'',title:d.type+' · '+d.brand+' '+d.model,
  specs:d.specs,source:d.source,sourceTitle:'Scheda tecnica verificata dall’operatore',status:'Scheda salvata e verificata dall’operatore',
  verifiedAt:new Date().toISOString().slice(0,10)};
 const i=lib.findIndex(x=>match(x,d));
 if(i>=0)lib[i]=record;else lib.push(record);
 if(!saveLibrary(lib))return;
 setSelected(record);render();
}
function downloadLibrary(){
 const lib=library();
 const data=JSON.stringify({format:'VimerTek-materiali-v1',exportedAt:new Date().toISOString(),items:lib},null,2);
 const blob=new Blob([data],{type:'application/json;charset=utf-8'});
 const uri=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=uri;a.download='vimer-tek-libreria-materiali.json';document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(uri),15000);
}
async function importLibrary(){
 const file=document.getElementById('vt-material-library-import')?.files?.[0];
 if(!file)return alert('Seleziona un file JSON precedentemente esportato dalla libreria Vimer Tek.');
 if(file.size>2*1024*1024)return alert('Il backup supera il limite di 2 MB.');
 let data;try{data=JSON.parse(await file.text());}catch(err){return alert('Il backup non contiene JSON valido.');}
 if(data?.format!=='VimerTek-materiali-v1'||!Array.isArray(data.items))return alert('Formato libreria non riconosciuto.');
 const sanitized=[];
 for(const raw of data.items.slice(0,2000)){
  if(!raw||typeof raw!=='object')continue;
  const obj=Object.fromEntries(['brand','model','type','series','title','specs','source','sourceTitle','status','verifiedAt']
   .map(k=>[k,String(raw[k]??'').trim().slice(0,k==='specs'?2200:1200)]));
  if(!obj.brand||!obj.model||!obj.type||!validSource(obj.source))continue;
  if(BUILT_IN.some(x=>match(x,obj)))continue;
  sanitized.push(obj);
 }
 if(!sanitized.length)return alert('Nessuna scheda personale valida da importare.');
 if(!confirm('Importare '+sanitized.length+' schede personali? Gli eventuali codici già presenti saranno aggiornati con quelli del backup.'))return;
 const all=library();
 for(const x of sanitized){const i=all.findIndex(y=>match(x,y));if(i<0)all.push(x);else all[i]=x;}
 if(saveLibrary(all)){alert('Libreria importata: '+sanitized.length+' schede elaborate.');render();}
}
window.vtMaterialCatalog={
 read,library,productArea,findRecord,
 importLibrary,
 removeGeneral(index){
  if(scope()!=='Impianto elettrico'||enforce())return;
  const arr=state.vtGeneralMaterials||[],x=arr[index];
  if(!x||!confirm('Rimuovere dalla pratica '+x.brand+' '+x.model+'?'))return;
  arr.splice(index,1);state.dicoMaterialsVerified='';save(false);render();
 },
 search(){
  if(!read().brand||!read().model)return alert('Inserisci marca e modello esatto.');
  const d=searchState();
  const found=findRecord();
  // Never reuse guessed specs or URLs for a different product.
  d.specs='';d.source='';d.series='';d.selected=null;
  setSelected(found);render();
 },
 openWeb(){manufacturerSearch();},
 addToPractice(){add();},
 savePersonal(){savePersonal();},
 exportLibrary(){downloadLibrary();}
};
})();