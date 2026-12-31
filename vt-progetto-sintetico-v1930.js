/* Vimer Tek Di.Co. 37/08 — v1.9.30, progetto sintetico RT (impaginazione compatta).
 * Modulo reversibile: non migra né cancella i dati precedenti, non attesta la conformità.
 */
(function(){
'use strict';
const txt=v=>String(v??'').trim();
const joins=(...a)=>a.map(txt).filter(Boolean).join(' · ');
const pv=()=>state.installationType==='Fotovoltaico';
const supported=()=>!state.installationType||['Impianto elettrico','Fotovoltaico'].includes(state.installationType);
const today=()=>new Date().toLocaleDateString('sv-SE');
const project=()=>projectRTStore();
const defaults=()=>{
 const p=project(),s=p.simple||{};
 return {
  date:p.date||state.dicoDate||today(), revision:p.revision||'Rev. 01',
  description:state.workDescription||(p.description&&!p.description.startsWith('DATI RECUPERATI')?p.description:state.work)||'',
  norms:state.technicalStandard||state.vtNormaRiferimento||state.vtV1910?.ministerial?.technicalStandard||p.norms||'',
  scope:state.use==='Residenziale'?'domestic':['Commerciale','Artigianale','Industriale','Uffici','Altro'].includes(state.use)?'other':'',
  power:txt(state.power),area:txt(state.vtV1910?.cei?.area||state.vtPro?.cei?.area),
  special:'',competence:'',reviewed:false,notes:p.notes||'',...s
 };
};
const thresholds=s=>{
 const a=[],m=[],power=rtNumber(s.power),area=rtNumber(s.area);
 if(!supported())a.push('Tipologia non gestita dal generatore elettrico RT: allegare il progetto pertinente.');
 if(s.scope==='condo')a.push('Utenza condominiale: progetto professionale richiesto.');
 if(!s.scope)m.push('Tipologia di utenza');
 if(!Number.isFinite(power)||power<=0)m.push('Potenza impegnata verificata');
 else if(power>6)a.push('Potenza impegnata superiore a 6 kW.');
 if(!Number.isFinite(area)||area<=0)m.push('Superficie dell’unità interessata');
 else if((s.scope==='domestic'&&area>400)||(s.scope==='other'&&area>200))a.push('Superficie superiore alla soglia dell’art. 5.');
 if(s.special==='yes')a.push('Presenza di altra condizione che richiede il professionista.');
 else if(s.special!=='no')m.push('Condizioni speciali e prescrizioni più rigorose');
 const voltage=txt(state.voltage).match(/^([\d.,]+)\s*(kV|V)?$/i);
 if(voltage&&rtNumber(voltage[1])*(voltage[2]?.toLowerCase()==='kv'?1000:1)>1000)a.push('Tensione superiore a 1.000 V.');
 if(pv()&&rtCalc().inv>6)a.push('Potenza nominale inverter superiore a 6 kW: richiedere valutazione professionale.');
 if(s.competence==='external')a.push('Progetto professionale indicato dal compilatore.');
 if(s.competence!=='rt'&&s.competence!=='external')m.push('Esito della verifica di competenza');
 return {blocked:[...new Set(a)],missing:m};
};
function snapshot(s){
 const p=project();
 const {reviewed,reviewedFingerprint,...actual}=s;
 return JSON.stringify({actual,practice:state.practiceNo,client:state.client,address:state.address,city:state.city,province:state.province,company:state.company,use:state.use,work:state.work,description:state.workDescription,norms:state.technicalStandard,vtNormaRiferimento:state.vtNormaRiferimento,earth:state.earth,phase:state.phase,voltage:state.voltage,power:state.power,devices:state.vtDevices,links:state.vtLinks,details:rtProjectFingerprint(),pvOther:Object.fromEntries(Object.entries(state).filter(([k])=>k.startsWith('vtPv'))),circuits:state.circuits,schema:[state.schemaItems,state.schemaGeneral,state.schemaGroups,state.schemaBoards,state.schemaValidated,state.schemaValidatedOn,state.vtSchemaRif],verification:state.verification,measurements:state.vtPro?.measurements,calcs:RT_AUTO_FIELDS.map(k=>[k,p[k]||''])});
}
function schemaverified(){
 if(pv()){
  return state.vtPvSchemaValidated==='Si'&&!!state.vtPvSchemaFingerprint&&
    /REVISIONE TECNICA/.test(legacyPrintPart('unifilar'));
 }
 return supported()&&schemaIsReviewed();
}
function requirements(s){
 const t=thresholds(s),a=t.missing.concat(t.blocked);
 for(const [label,value] of [['Committente',state.client],['Ubicazione',state.address],['Comune',state.city],['Impresa',state.company],['Responsabile tecnico',state.technician],['Descrizione intervento',s.description],['Norme tecniche applicate',s.norms],['Data progetto',s.date],['Revisione',s.revision],['Sistema di distribuzione',state.earth]])if(!txt(value))a.push(label);
 if(pv()){
  const c=rtCalc();
  if(!Number.isFinite(c.pKw)||!Number.isInteger(c.n)||c.n<=0)a.push('Dati moduli FV');
  if(!Number.isFinite(c.inv)||c.inv<=0||!txt(state.vtPvInverter))a.push('Dati inverter');
  if(!txt(state.vtPvStringhe)||c.consistent!==true)a.push('Configurazione stringhe e coerenza dei moduli');
  if(!txt(state.vtPvDc)||!txt(state.vtPvAc)||!txt(state.vtPvTerra)||!txt(state.vtPvRete))a.push('Completare dati DC, AC, rete e terra nella scheda Impianto');
  if(/con accumulo|accumulo/i.test(String(state.vtPvMode||'').replace(/senza accumulo/ig,''))||txt(state.vtPvAccumuloKwh)){
   if(!txt(state.vtPvAccumulo)||!(rtNumber(state.vtPvAccumuloKwh)>0))a.push('Dati accumulo');
  }
 }else if(!(state.circuits||[]).length&&!schemaItems().length)a.push('Circuiti dell’impianto');
 if(!schemaverified())a.push('Revisione tecnica dello schema unifilare');
 if(Object.values(state.verification?.items||{}).some(v=>v?.result==='Non conforme'))a.push('Verifiche con esito non conforme nella pratica');
 if(!s.reviewed||s.reviewedFingerprint!==snapshot(s))a.push('Conferma finale del responsabile tecnico dopo i controlli reali');
 return [...new Set(a)];
}
const option=(v,label,selected)=>'<option value="'+escAttr(v)+'"'+(selected===v?' selected':'')+'>'+esc(label)+'</option>';
const select=(key,label,values,s)=>'<label>'+esc(label)+'<select id="vt-rts-'+key+'" onchange="vtRtSimple.change()">'+values.map(x=>option(x[0],x[1],s[key])).join('')+'</select></label>';
const input=(key,label,s,type='text')=>'<label>'+esc(label)+'<input id="vt-rts-'+key+'" type="'+type+'" value="'+escAttr(s[key]||'')+'" oninput="rtReviewChanged()" onchange="vtRtSimple.store()"></label>';
const area=(key,label,s)=>'<label>'+esc(label)+'<textarea rows="2" id="vt-rts-'+key+'" oninput="rtReviewChanged()" onchange="vtRtSimple.store()">'+esc(s[key]||'')+'</textarea></label>';
function calcBox(){
 if(!pv())return '';
 const p=project(),a=rtAutoInfo(),c=a.c;
 const rows=[
 ['Potenza campo FV',Number.isFinite(c.pKw)?rtItNumber(c.pKw)+' kWp':'Da calcolare'],
 ['Rapporto DC/AC',Number.isFinite(c.ratio)?rtItNumber(c.ratio):'Da calcolare'],
 ['Voc a freddo',Number.isFinite(a.vocCold)?rtItNumber(a.vocCold,2)+' V/stringa':'Dati insufficienti'],
 ['Corrente di progetto',Number.isFinite(a.iscDesign)?rtItNumber(a.iscDesign,2)+' A/stringa':'Dati insufficienti'],
 ['Caduta DC indicativa',a.drops.filter(x=>Number.isFinite(x.delta)).map(x=>x.label+': '+rtItNumber(x.percent,2)+'%').join('; ')||'Dati insufficienti']
 ];
 return '<details style="margin-top:16px"><summary><b>Calcoli interni (facoltativi, non stampati)</b></summary><p class="muted">I parametri già inseriti sono conservati. I risultati sono stime, non verifiche di conformità.</p>'+printableTable(['Parametro','Risultato'],rows)+'<div class="grid">'+
 [['vocStcV','Voc STC (V)'],['vocTempPct','Coefficiente Voc (%/°C)'],['minCellTempC','T minima cella (°C)'],['iscStcA','Isc STC (A)'],['iscDesignFactor','Fattore di corrente'],['vmpStcV','Vmp STC (V)'],['impStcA','Imp STC (A)'],['conductorTempC','T conduttore (°C)']].map(([k,label])=>input(k,label,p)).join('')+
 '<label>Materiale conduttori<select id="vt-rts-cableMaterial" onchange="rtReviewChanged();vtRtSimple.store()">'+[['','Da indicare'],['Rame','Rame'],['Alluminio','Alluminio']].map(([k,v])=>option(k,v,p.cableMaterial)).join('')+'</select></label></div></details>';
}
function rows(s){
 const c=rtCalc(),board=state.vtPvBoardData?.sections||{};
 const r=[
  ['Intervento',joins(state.work,s.description===state.work?'':s.description)],
  ['Distribuzione',joins(state.phase,state.voltage,state.earth)],
  ['Destinazione',state.use],
  ['Potenza impegnata / superficie',joins(s.power?s.power+' kW':'',s.area?s.area+' m²':'')]
 ];
 if(pv()){
  r.push(['Generatore FV',joins(Number.isFinite(c.pKw)?rtItNumber(c.pKw)+' kWp':'',state.vtPvNmoduli&&state.vtPvWpModulo?state.vtPvNmoduli+' × '+state.vtPvWpModulo+' Wp':'',state.vtPvModuli)],
   ['Stringhe / MPPT',state.vtPvStringhe],['Ubicazione moduli',state.vtPvUbicazione],
   ['Inverter',joins(state.vtPvInverter,state.vtPvPotenzaInverter?state.vtPvPotenzaInverter+' kW':'')],
   ['Accumulo',joins(state.vtPvAccumulo,state.vtPvAccumuloKwh?state.vtPvAccumuloKwh+' kWh':'')],
   ['Cavi e protezioni DC',state.vtPvDc],['Cavi e protezioni AC',state.vtPvAc],
   ['Terra e PE',joins(state.vtPvTerra,board.PE?.sezione)],
   ['Rete / interfaccia',joins(state.vtPvRete,state.vtPvInterfaccia)]);
 }else{
  r.push(['Circuiti e protezioni','Come da schema unifilare allegato.']);
 }
 r.push(['Norme tecniche',s.norms],['Varianti / note',s.notes]);
 return r.filter(row=>txt(row[1]));
}
const previousSection=projectSection;
const legacyPrintPart=printPart;
projectRTEditor=function(){
 if(state.doc!=='Di.Co.')return '';
 const s=defaults(),t=thresholds(s),issues=requirements(s),valid=s.reviewed&&s.reviewedFingerprint===snapshot(s);
 return '<div class="card" id="vt-project-rt"><h2>Progetto sintetico del responsabile tecnico</h2><p class="muted">Relazione essenziale e schema unifilare dai dati della pratica. Nessuna relazione di calcolo da compilare.</p>'+
 '<h3>1. Competenza progettuale · D.M. 37/08</h3><div class="grid">'+select('scope','Tipo di utenza',[['','Da indicare'],['domestic','Singola unità abitativa'],['other','Attività produttiva / commercio / altri usi'],['condo','Utenza condominiale']],s)+input('power','Potenza impegnata verificata (kW)',s)+input('area','Superficie applicabile (m²)',s)+select('special','Altre condizioni che richiedono il professionista*',[['','Da verificare'],['no','No, dopo verifica'],['yes','Sì']],s)+select('competence','Esito della verifica',[['','Da verificare'],['rt','Il responsabile tecnico può redigere il progetto'],['external','È richiesto un professionista iscritto all’albo']],s)+'</div>'+
 '<p class="muted">* Verificare anche ambienti medici, rischio di incendio/esplosione, protezione contro i fulmini, lampade speciali e ogni altra prescrizione applicabile. La potenza impegnata non coincide necessariamente con quella del contatore o con la potenza FV di picco.</p>'+
 (pv()&&rtCalc().pKw>6?'<p class="notice"><b>Campo FV oltre 6 kWp:</b> verifica il criterio di competenza applicabile al sistema di generazione e all’utenza, senza dedurlo automaticamente dalla sola potenza AC o dal limite di immissione.</p>':'')+
 (t.blocked.length?'<div class="notice"><b>Generatore RT non disponibile per questo caso.</b><p>'+t.blocked.map(esc).join(' ')+'</p><button type="button" class="secondary" onclick="goStep(8)">Carica progetto del professionista in Allegati</button></div>':t.missing.length?'<p class="notice">Competenza da completare: '+t.missing.map(esc).join('; ')+'.</p>':'<p class="notice">Competenza dichiarata dal compilatore; non è una certificazione automatica.</p>')+
 '<h3>2. Relazione sintetica</h3><p><b>'+esc(state.client||'Committente da indicare')+'</b> · '+esc(joins(state.address,state.city,state.province)||'Ubicazione da indicare')+'<br>Responsabile tecnico: '+esc(state.technician||'Da indicare')+'</p>'+
 '<div class="grid">'+input('revision','Revisione',s)+input('date','Data',s,'date')+area('description','Descrizione essenziale intervento',s)+area('norms','Norme tecniche applicate',s)+area('notes','Varianti / note necessarie (facoltative)',s)+'</div>'+
 '<details><summary><b>Dati recuperati dalla pratica</b></summary>'+printableTable(['Elemento','Dato'],rows(s))+'</details>'+calcBox()+
 '<h3>3. Conferma e PDF</h3><label><input id="vt-rts-reviewed" type="checkbox" onchange="vtRtSimple.store()" '+(valid?'checked':'')+'> Confermo di aver verificato personalmente la competenza, i dati, lo schema, le verifiche di dimensionamento (cavi, protezioni, terra, connessione e accumulo se presenti) e le prescrizioni applicabili; nessuna criticità progettuale resta aperta.</label>'+
 '<p class="muted">'+(issues.length?'Da completare: '+issues.map(esc).join('; ')+'.':'Dati e revisione confermati dal compilatore. Il PDF richiede la sottoscrizione.')+'</p>'+
 '<div class="actions"><button type="button" onclick="saveProjectRT(true)">Salva progetto</button><button type="button" onclick="printProjectRT()" '+(t.blocked.length?'disabled':'')+'>Genera progetto sintetico PDF</button></div>'+
 '<p class="muted">Relazione A4 e schema unifilare esistente (tavola FV A3 per leggibilità). Salva il PDF e, dopo verifica e firma, caricalo in Allegati.</p></div>';
};
projectSection=function(){
 const old=previousSection();
 if(state.doc!=='Di.Co.')return old;
 const i=old.lastIndexOf('<div class="card" id="vt-project-rt">');
 return i<0?old:old.slice(i)+'<details class="card"><summary><b>Registro redattori e progetti esterni</b></summary>'+old.slice(0,i)+'</details>';
};
rtReviewChanged=function(){const el=document.getElementById('vt-rts-reviewed');if(el)el.checked=false;};
saveProjectRT=function(show=true){
 if(!document.getElementById('vt-project-rt'))return false;
 if(state.vtPro?.locked)return !show;
 const p=project(),s=defaults();
 for(const k of ['date','revision','description','norms','scope','power','area','special','competence','notes']){
  const n=document.getElementById('vt-rts-'+k);if(n)s[k]=txt(n.value);
 }
 for(const k of RT_AUTO_FIELDS){const n=document.getElementById('vt-rts-'+k);if(n)p[k]=txt(n.value);}
 const check=document.getElementById('vt-rts-reviewed');
 s.reviewed=!!check?.checked;
 if(s.reviewed)s.reviewedFingerprint=snapshot(s);else delete s.reviewedFingerprint;
 p.simple=s;
 save(false);
 if(show)render();
 return true;
};
window.vtRtSimple={change(){rtReviewChanged();saveProjectRT(true);},store(){saveProjectRT(false);}};
const previousFascicolo=fascicolo;
fascicolo=function(){return previousFascicolo().replace("v1.9.28","v1.9.30");};
const compactPrintStyle=`<style>
@page progettoRTCompatto {size:A4 portrait;margin:13mm 14mm 13mm;@bottom-center{content:none;border:0}@bottom-left{content:none;border:0}@bottom-right{content:none;border:0}}
.vt-rts-heading{display:table;width:100%;table-layout:fixed;margin:0 0 2mm;break-inside:avoid}
.vt-rts-heading-brand{display:table-cell;width:39mm;vertical-align:middle}
.vt-rts-heading-brand img{display:block;width:34mm;height:14mm;object-fit:contain;object-position:left center}
.vt-rts-heading-title{display:table-cell;vertical-align:middle}
.vt-rts-heading-title h1{line-height:1.13}
.vt-rts-footer{break-inside:avoid;page-break-inside:avoid}
.vt-rts-signatures{display:table;width:100%;table-layout:fixed;border-collapse:separate;border-spacing:3mm 0;break-inside:avoid;page-break-inside:avoid}
.vt-rts-signatures>div{display:table-cell;width:50%;border:1px solid #aeb8c2;padding:2.5mm 3mm;height:24mm;vertical-align:top}
.vt-rts-signatures .vt-rts-sign-line{margin-top:5mm!important}
@media print{
 section.vt-rt-page.vt-rts-compact{page:progettoRTCompatto!important;padding:0!important;margin:0!important;line-height:1.18!important;break-before:page!important}
 section.vt-rts-compact h1{font-size:18pt!important;margin:1mm 0!important}
 section.vt-rts-compact .vt-rt-kicker{font-size:8pt;line-height:1.12;padding-bottom:1.2mm}
 section.vt-rts-compact h2{font-size:13pt!important;margin:2.3mm 0 1.8mm!important;padding-bottom:1.2mm!important}
 section.vt-rts-compact p{font-size:9pt!important;margin:1.4mm 0!important;line-height:1.18!important}
 section.vt-rts-compact table{font-size:9pt!important;line-height:1.15!important;margin:1.6mm 0!important}
 section.vt-rts-compact th,section.vt-rts-compact td{padding:.95mm 1.6mm!important;vertical-align:top}
 section.vt-rts-compact th:first-child,section.vt-rts-compact td:first-child{width:32%}
 section.vt-rts-compact .vt-rts-footer{margin-top:2mm!important}
 section.vt-rts-compact .vt-rts-signatures>div{font-size:9pt}
 section.vt-rts-compact .vt-rts-signatures .vt-rts-sign-line{margin-top:5mm!important}
}
</style>`;

function relation(){
 const s=defaults(),issue=requirements(s),draft=issue.length>0;
 return compactPrintStyle+'<section class="print-section vt-rt-page vt-rt-rel vt-rts-compact">'+
 '<div class="vt-rts-heading"><div class="vt-rts-heading-brand"><img src="assets/logo-vimertek.png" alt="Vimer Tek"></div><div class="vt-rts-heading-title"><h1>PROGETTO SINTETICO '+(pv()?'FOTOVOLTAICO':'IMPIANTO ELETTRICO')+'</h1></div></div>'+
 '<div class="vt-rt-kicker">'+esc(state.practiceNo)+' · D.M. 37/2008 · artt. 5 e 7</div>'+
 (draft?'<p class="vt-rt-status">BOZZA — NON SOTTOSCRIVERE</p>':'')+
 '<p><b>Committente:</b> '+esc(state.client||'Da indicare')+'<br><b>Ubicazione:</b> '+esc(joins(state.address,state.city,state.province)||'Da indicare')+
 '<br><b>Impresa:</b> '+esc(state.company||'Da indicare')+' · <b>Responsabile tecnico:</b> '+esc(state.technician||'Da indicare')+
 '<br><b>Revisione:</b> '+esc(s.revision)+' · <b>Data:</b> '+esc(s.date)+'</p>'+
 '<h2>Relazione descrittiva</h2>'+printableTable(['Elemento','Caratteristiche principali'],rows(s))+
 '<div class="vt-rts-footer"><p><b>Elaborato grafico:</b> schema unifilare allegato'+(state.vtSchemaRif?' · '+esc(state.vtSchemaRif):'')+'. Le caratteristiche dei circuiti, cavi, protezioni e collegamenti sono riportate nello schema e negli allegati pertinenti.</p>'+
 (draft?'<p class="vt-rt-warn"><b>Da completare:</b> '+issue.map(esc).join('; ')+'.</p>':
 '<div class="vt-rts-signatures"><div><b>Luogo e data</b><p>'+esc(joins(state.dicoPlace||state.city,s.date))+'</p></div><div><b>IL RESPONSABILE TECNICO</b><p>'+esc(state.technician)+'</p><p class="vt-rts-sign-line">Firma __________________</p></div></div>')+
 '</div></section>';
}
printPart=function(id){
 if(id==='vt-rt-simple')return relation();
 if(id==='vt-rt-simple-schema'){
  const had=Object.prototype.hasOwnProperty.call(state,'vtPvPrintDetails'),prev=state.vtPvPrintDetails;
  try{state.vtPvPrintDetails=false;return legacyPrintPart('unifilar');}
  finally{if(had)state.vtPvPrintDetails=prev;else delete state.vtPvPrintDetails;}
 }
 return legacyPrintPart(id);
};
printProjectRT=function(){
 if(state.doc!=='Di.Co.'||!saveProjectRT(false))return;
 const s=defaults(),t=thresholds(s);
 if(t.blocked.length)return alert('Il progetto RT non può essere generato. '+t.blocked.join(' ')+' Carica il progetto del professionista in Allegati.');
 if(t.missing.length)return alert('Completa prima la verifica di competenza: '+t.missing.join('; '));
 const issue=requirements(s);
 if(issue.length&&!confirm('Generare una BOZZA non sottoscrivibile?\n\n• '+issue.join('\n• ')))return;
 return printDocuments(['vt-rt-simple','vt-rt-simple-schema']);
};
})();
