// =====================================================================
//  STOC.GS — FUNDAȚIA SISTEMULUI: ID-uri, validări, articole, depozite, loturi, mișcări de stoc
//  Se adaugă ca fișier nou în același proiect Apps Script (lângă Cod.gs).
//  Reguli: legături prin ID; un lot pentru fiecare intrare de marfă; stocul = suma mișcărilor
//  (jurnalul MiscariStoc nu se șterge niciodată: o greșeală se corectează prin STORNARE).
// =====================================================================
const EN_TIP = ['MATERIE_PRIMA', 'ANIMAL', 'TAIETURA', 'SEMIPRODUS', 'PRODUS_FINIT', 'AMBALAJ'];
const EN_ACT = ['Activ', 'Inactiv'];
const META = {
  Articole: { req: ['cod', 'denumire', 'tip_articol', 'um_baza'], uniq: [['cod']],
    en: { tip_articol: EN_TIP, um_baza: ['KG', 'BUC'], mod_receptie: ['STANDARD', 'ANIMAL_4_PARTI', 'ANIMAL_BUCATI'],
      tip_vanzare: ['CUTIE', 'KG', 'DONER', 'BURGER'], urmarire_lot: ['DA', 'NU'], activ: EN_ACT },
    num: ['kg_per_buc', 'sarja_kg', 'valabilitate_zile', 'ordine_afisare'], fk: { categorie_id: 'CategoriiArticole', depozit_implicit_id: 'Depozite' } },
  CategoriiArticole: { req: ['tip_articol', 'denumire'], en: { tip_articol: EN_TIP }, uniq: [['tip_articol', 'denumire']], num: ['ordine'] },
  Situri: { req: ['denumire'], uniq: [['denumire']] },
  Furnizori: { req: ['nume'], uniq: [['nume']], en: { activ: EN_ACT } },
  ArticoleFurnizor: { req: ['furnizor_id', 'denumire_furnizor', 'articol_id'], fk: { furnizor_id: 'Furnizori', articol_id: 'Articole', depozit_id: 'Depozite' }, uniq: [['furnizor_id', 'denumire_furnizor']], num: ['factor_kg'], en: { activ: EN_ACT } },
  Receptii: { req: ['furnizor_id', 'data_receptie', 'tip_receptie'], fk: { furnizor_id: 'Furnizori', depozit_id: 'Depozite' }, en: { tip_receptie: ['MATERII', 'ANIMALE'], stare: ['PROVIZORIU', 'FINAL'] }, uniq: [['factura_id']], guardStare: 1 },
  ReceptiiLinii: { req: ['receptie_id'], fk: { receptie_id: 'Receptii', articol_id: 'Articole', depozit_id: 'Depozite', lot_id: 'Loturi' }, num: ['nr_crt', 'cantitate_buc', 'cantitate_kg', 'cant_factura'], linieRecep: 1 },
  Depozite: { req: ['sit_id', 'denumire', 'tip_depozit'], fk: { sit_id: 'Situri' },
    en: { tip_depozit: ['CARCASE', 'MATERII_PRIME', 'PRODUSE_FINITE', 'MIXT'], activ: EN_ACT }, uniq: [['sit_id', 'denumire']] },
  Loturi: { req: ['articol_id'], noNew: 1, fk: { articol_id: 'Articole' }, en: { activ: EN_ACT }, uniq: [['cod_lot']] },
  LoturiLegaturi: { ro: 1, fk: { lot_copil_id: 'Loturi', lot_parinte_id: 'Loturi' } },
  MiscariStoc: { ro: 1, fk: { articol_id: 'Articole', lot_id: 'Loturi', depozit_id: 'Depozite' } },
  StocCurent: { ro: 1 },
  Secvente: { ro: 1 }
};
// Foile și antetele fundației (aceleași ca în SCHEMA din Cod.gs). Dacă lipsesc, se creează automat.
const CORE_COLS = {
  Secvente:['nume','valoare'],
  Articole:['id','cod','denumire','tip_articol','categorie_id','um_baza','kg_per_buc','mod_receptie','tip_vanzare','sarja_kg','valabilitate_zile','urmarire_lot','ordine_afisare','activ','depozit_implicit_id'],
  CategoriiArticole:['id','tip_articol','denumire','ordine'],
  Situri:['id','denumire','adresa'],
  Depozite:['id','sit_id','denumire','tip_depozit','activ'],
  Loturi:['id','cod_lot','articol_id','data_creare','data_productie','data_expirare','lot_furnizor','sursa_tip','sursa_id','activ','pret_kg','pret_sursa'],
  LoturiLegaturi:['id','lot_copil_id','lot_parinte_id','kg_parinte','tip','sursa_tip','sursa_id'],
  StocCurent:['cheie','articol_id','lot_id','depozit_id','kg','buc'],
  MiscariStoc:['id','data_ora','articol_id','lot_id','depozit_id','tip_miscare','cantitate_kg','cantitate_buc','sursa_tip','sursa_id','transfer_id','utilizator','observatii','stornat_de'],
  Furnizori:['id','nume','cif','alias','carcas','activ'],
  ArticoleFurnizor:['id','furnizor_id','denumire_furnizor','articol_id','um_furnizor','factor_kg','depozit_id','activ'],
  Receptii:['id','data_receptie','furnizor_id','tip_receptie','factura_id','nr_factura_ref','depozit_id','stare','observatii','utilizator','creat','finalizat'],
  ReceptiiLinii:['id','receptie_id','nr_crt','articol_id','depozit_id','lot_id','cantitate_buc','cantitate_kg','den_furnizor','um_factura','cant_factura','lot_furnizor','data_productie','data_expirare','factura_linie_id','ignorat','observatii','pret_kg','loturi_pret','corecteaza_kg','aplica_date']
};
const EXTRA_COLS = {'FacturiIntrate': ['furnizor_id', 'receptie_id'], 'IntrariAnimale': ['furnizor_id', 'depozit_id', 'loturi_info'], 'IntrariAnimaleLinii': ['articol_id', 'lot_id'], 'ComenziFurnizori': ['furnizor_id', 'articol_id'], 'Transari': ['depozit_sursa_id', 'depozit_dest_id', 'depozite', 'pret_sursa', 'pret_manual', 'stare', 'finalizat', 'loturi', 'cost_total', 'alocari'], 'TransariCategorii': ['articol_id'], 'TransariTaieturi': ['articol_id']};   // coloane noi pentru foile existente (se adaugă la sfârșit)
function ext_(s, cols) {
  const h = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getValues()[0].map(String);
  cols.forEach(c => { if (!h.includes(c)) { s.getRange(1, h.length + 1).setValue(c); h.push(c); } });
}
function asigura_() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(CORE_COLS).forEach(k => {
    let s = ss.getSheetByName(k);
    if (!s) s = ss.insertSheet(k);
    if (s.getLastRow() === 0) { s.appendRow(CORE_COLS[k]); return; }
    if (k === 'Furnizori' && String(s.getRange(1, 1).getValue()) !== 'id') return;   // se reface în migrareFurnizori_
    ext_(s, CORE_COLS[k]);
  });
  Object.keys(EXTRA_COLS).forEach(k => { const s = ss.getSheetByName(k); if (s && s.getLastRow() > 0) ext_(s, EXTRA_COLS[k]); });
}
/** Verificare ieftină: dacă o foaie a fundației lipsește, se creează. */
function garda_() { if (!sh_('LoturiLegaturi') || !sh_('Loturi') || sh_('Loturi').getLastColumn() < CORE_COLS.Loturi.length || !sh_('ReceptiiLinii') || sh_('ReceptiiLinii').getLastColumn() < CORE_COLS.ReceptiiLinii.length || !sh_('MiscariStoc') || !sh_('Situri') || !sh_('Articole') || !sh_('Receptii') || !sh_('ReceptiiLinii') || !sh_('ArticoleFurnizor') || !sh_('StocCurent') || !sh_('Secvente')) asigura_(); }

const REFS_EXTRA = { ComenziFurnizori: { furnizor_id: 'Furnizori', articol_id: 'Articole' }, IntrariAnimale: { furnizor_id: 'Furnizori', depozit_id: 'Depozite' }, IntrariAnimaleLinii: { articol_id: 'Articole', lot_id: 'Loturi' }, FacturiIntrate: { furnizor_id: 'Furnizori' }, TransariCategorii: { articol_id: 'Articole' }, TransariTaieturi: { articol_id: 'Articole' }, Transari: { depozit_sursa_id: 'Depozite', depozit_dest_id: 'Depozite' } };
const dd_ = v => (v == null || String(v) === '') ? '' : dstr_(v);
const r3_ = x => Math.round((+x || 0) * 1000) / 1000;
const EPS_ = 0.0005;
const tz_ = () => SpreadsheetApp.getActive().getSpreadsheetTimeZone();
const sh_ = n => SpreadsheetApp.getActive().getSheetByName(n);
const dts_ = v => v instanceof Date ? Utilities.formatDate(v, tz_(), 'yyyy-MM-dd HH:mm:ss') : String(v || '');

function lock_(f) {
  const l = LockService.getScriptLock();
  l.waitLock(30000);
  try { const r = f(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); }
}
/** Următorul ID dintr-o secvență (se apelează numai în interiorul lock_). k = câte ID-uri se rezervă; întoarce primul. */
function seq_(nume, k) {
  k = k || 1;
  const s = sh_('Secvente'), v = s.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === nume) { const x = Number(v[i][1]); s.getRange(i + 1, 2).setValue(x + k); return x + 1; }
  s.appendRow([nume, k]); return 1;
}
function room_(s, n) { const need = s.getLastRow() + n - s.getMaxRows(); if (need > 0) s.insertRowsAfter(s.getMaxRows(), need); }
const nrm_ = v => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const cod5_ = v => { const s = String(v == null ? '' : v).trim(); return /^\d+$/.test(s) && s.length <= 5 ? ('00000' + s).slice(-5) : s; };

// ---------------------------------------------------------------------
//  Validare generală (tipuri, obligatoriu, liste fixe, unicitate, chei străine)
// ---------------------------------------------------------------------
function val_(sheet, o, all, vechi) {
  const m = META[sheet];
  m.req.forEach(k => { if (String(o[k] == null ? '' : o[k]).trim() === '') throw new Error(sheet + ': câmpul „' + k + '” este obligatoriu.'); });
  Object.keys(m.en || {}).forEach(k => {
    if (o[k] === undefined || String(o[k]).trim() === '') return;
    const f = m.en[k].find(x => x.toLowerCase() === String(o[k]).trim().toLowerCase());
    if (!f) throw new Error(sheet + ': valoare invalidă pentru „' + k + '”: ' + o[k] + ' (permise: ' + m.en[k].join(', ') + ').');
    o[k] = f;
  });
  (m.num || []).forEach(k => {
    if (o[k] === undefined || String(o[k]).trim() === '') { o[k] = ''; return; }
    const v = Number(String(o[k]).replace(',', '.'));
    if (!isFinite(v)) throw new Error(sheet + ': „' + k + '” trebuie să fie număr.');
    o[k] = v;
  });
  Object.keys(m.fk || {}).forEach(k => {
    if (String(o[k] == null ? '' : o[k]).trim() === '') { o[k] = ''; return; }
    const t = rows_(m.fk[k]).rows;
    if (!t.some(x => String(x.id) === String(o[k]))) throw new Error(sheet + ': „' + k + '” = ' + o[k] + ' nu există în ' + m.fk[k] + '.');
    o[k] = Number(o[k]);
  });
  (m.uniq || []).forEach(cols => {
    if (cols.some(c => String(o[c] == null ? '' : o[c]).trim() === '')) return;
    const dup = all.find(x => String(x.id) !== String(o.id) && cols.every(c => nrm_(x[c]) === nrm_(o[c])));
    if (dup) throw new Error(sheet + ': există deja o înregistrare cu ' + cols.map(c => c + ' = ' + o[c]).join(', ') + '.');
  });
  return o;
}
/** Un rând nu se șterge dacă este folosit în altă parte (se dezactivează). */
function refCheck_(sheet, row) {
  const all = Object.keys(META).map(t => [t, META[t].fk || {}]).concat(Object.keys(REFS_EXTRA).map(t => [t, REFS_EXTRA[t]]));
  all.forEach(([t, fk]) => Object.keys(fk).forEach(c => {
    if (fk[c] !== sheet) return;
    const sh = sh_(t); if (!sh || sh.getLastRow() < 2) return;
    if (rows_(t).rows.some(x => String(x[c]) === String(row.id)))
      throw new Error('Nu se poate șterge: este folosit în ' + t + '. Treceți-l pe „Inactiv”.');
  }));
}
/** Salvare / ștergere pentru tabelele din META (cu ID automat). */
function coreCrud_(q) {
  const m = META[q.sheet];
  if (m.ro) throw new Error('Acest tabel se modifică numai prin operațiile de stoc.');
  return lock_(() => {
    const r = rows_(q.sheet);
    if (q.action === 'del') {
      const i = r.rows.findIndex(x => String(x[r.h[0]]) === String(q.key));
      if (i < 0) return { ok: 1 };
      refCheck_(q.sheet, r.rows[i]);
      r.s.deleteRow(i + 2); return { ok: 1 };
    }
    const lst = q.action === 'save' ? [q.row] : q.rows, ids = [];
    lst.forEach(src => {
      const o = Object.assign({}, src);
      let i = String(o.id == null ? '' : o.id).trim() === '' ? -1 : r.rows.findIndex(x => String(x.id) === String(o.id));
      if (i < 0) {
        if (m.noNew) throw new Error('Acest tabel nu permite adăugare manuală.');
        o.id = seq_(q.sheet);
      } else o.id = Number(o.id);
      if (m.guardStare && o.stare === 'FINAL' && !(i >= 0 && r.rows[i].stare === 'FINAL')) throw new Error('Intrarea în stoc se face cu butonul „Confirmă recepția”.');
      if (m.guardStare && i >= 0 && r.rows[i].stare === 'FINAL' && o.stare === 'FINAL') throw new Error('Recepția este confirmată: redeschideți-o pentru a o modifica.');
      if (m.linieRecep) { const p = rows_('Receptii').rows.find(x => String(x.id) === String(o.receptie_id)); if (p && p.stare === 'FINAL') throw new Error('Recepția este confirmată: redeschideți-o pentru a modifica liniile.'); }
      val_(q.sheet, o, r.rows, i >= 0 ? r.rows[i] : null);
      const a = r.h.map(k => o[k] == null ? '' : o[k]);
      if (i < 0) { room_(r.s, 1); r.s.getRange(r.s.getLastRow() + 1, 1, 1, a.length).setValues([a]); r.rows.push(Object.fromEntries(r.h.map((k, j) => [k, a[j]]))); }
      else { r.s.getRange(i + 2, 1, 1, a.length).setValues([a]); r.rows[i] = Object.fromEntries(r.h.map((k, j) => [k, a[j]])); }
      ids.push(o.id);
    });
    return { ok: ids.length, id: ids[0], ids };
  });
}

// ---------------------------------------------------------------------
//  Stoc curent (instantaneu) + jurnal de mișcări
// ---------------------------------------------------------------------
function sc_() { const r = rows_('StocCurent'), ix = {}; r.rows.forEach((x, i) => ix[String(x.cheie)] = i); return { r, ix, mod: {} }; }
function aplica_(S, m) {
  const k = [m.articol_id, m.lot_id || '', m.depozit_id || ''].join('|');
  let i = S.ix[k];
  if (i === undefined) { S.r.rows.push({ cheie: k, articol_id: m.articol_id, lot_id: m.lot_id || '', depozit_id: m.depozit_id || '', kg: 0, buc: 0 }); i = S.ix[k] = S.r.rows.length - 1; }
  const x = S.r.rows[i]; x.kg = r3_(+x.kg + m.kg); x.buc = r3_(+x.buc + m.buc); S.mod[i] = 1;
}
function mov_(o, S, out) {
  o.kg = r3_(o.kg); o.buc = r3_(o.buc);
  out.push(o); aplica_(S, { articol_id: o.articol_id, lot_id: o.lot_id, depozit_id: o.depozit_id, kg: o.kg, buc: o.buc });
}
/** Scrie în foi: mișcările (adăugare) și stocul curent (rândurile modificate). */
function scrie_(S, out, me) {
  if (!out.length) return;
  const ms = sh_('MiscariStoc'), h = ms.getRange(1, 1, 1, ms.getLastColumn()).getValues()[0], id0 = seq_('MiscariStoc', out.length);
  const now = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm:ss');
  const rows = out.map((m, i) => [id0 + i, now, m.articol_id, m.lot_id || '', m.depozit_id || '', m.tip, m.kg, m.buc, m.sursa_tip || '', m.sursa_id === undefined ? '' : m.sursa_id, m.transfer_id || '', (me && me.utilizator) || '', m.obs || '', '']);
  room_(ms, rows.length);
  ms.getRange(ms.getLastRow() + 1, 1, rows.length, h.length).setValues(rows);
  const cs = h.indexOf('stornat_de') + 1;
  out.forEach((m, i) => { if (m.orig) ms.getRange(m.orig, cs).setValue(id0 + i); });
  const s = S.r.s, n = S.r.h.length;
  Object.keys(S.mod).map(Number).sort((a, b) => a - b).forEach(i => {
    const a = S.r.h.map(k => S.r.rows[i][k]); const rn = i + 2;
    room_(s, Math.max(0, rn - s.getLastRow()));
    s.getRange(rn, 1, 1, n).setValues([a]);
  });
}
/** Loturi cu stoc în (articol, depozit), în ordinea FEFO: întâi cele care expiră mai devreme, apoi cele mai vechi. */
function loturiDisp_(S, L, articol_id, depozit_id) {
  const Lm = {}; L.forEach(l => Lm[String(l.id)] = l);
  return S.r.rows.filter(x => +x.articol_id === +articol_id && String(x.depozit_id) === String(depozit_id) && String(x.lot_id) !== '' && (+x.kg > EPS_ || +x.buc > EPS_))
    .map(x => ({ x, l: Lm[String(x.lot_id)] || {} }))
    .sort((a, b) => { const ea = dstr_(a.l.data_expirare) || '9999', eb = dstr_(b.l.data_expirare) || '9999'; return ea < eb ? -1 : ea > eb ? 1 : (+a.l.id || 0) - (+b.l.id || 0); })
    .map(o => o.x);
}
/** Ieșire din stoc: pe lotul indicat sau FEFO; strict = eroare dacă nu este suficient, altfel restul merge „fără lot” (negativ, marcat). */
function iesire_(S, L, o, strict, out) {
  let rk = +o.kg || 0, rb = +o.buc || 0;
  const lots = o.lot_id ? S.r.rows.filter(x => +x.articol_id === +o.articol_id && String(x.depozit_id) === String(o.depozit_id) && String(x.lot_id) === String(o.lot_id)) : loturiDisp_(S, L, o.articol_id, o.depozit_id);
  const neg = [];
  lots.forEach(x => {
    if (rk <= EPS_ && rb <= EPS_) return;
    const tk = Math.min(rk, Math.max(0, +x.kg)), tb = Math.min(rb, Math.max(0, +x.buc));
    if (tk <= EPS_ && tb <= EPS_) return;
    neg.push(Object.assign({}, o, { lot_id: x.lot_id === '' ? '' : +x.lot_id, kg: -tk, buc: -tb })); rk -= tk; rb -= tb;
  });
  if (rk > (strict ? 0.005 : EPS_) || rb > (strict ? 0.005 : EPS_)) {
    if (strict) throw new Error('Stoc insuficient: lipsesc ' + r3_(rk) + ' kg' + (rb > EPS_ ? ' / ' + r3_(rb) + ' buc' : '') + '.');
    neg.push(Object.assign({}, o, { lot_id: '', kg: -rk, buc: -rb, obs: (o.obs ? o.obs + ' · ' : '') + 'FĂRĂ STOC SUFICIENT' }));
  }
  neg.forEach(m => mov_(m, S, out));
  return neg;
}
/** Lot nou: cod scurt AALLZZ-NNNN (potrivit pentru etichetă); data de expirare = data producției + valabilitatea articolului. */
function lotNou_(o, A) {
  const ar = A.find(a => +a.id === +o.articol_id), d = o.data || azi_(), dp = o.data_productie || d;
  let de = o.data_expirare || '';
  if (!de && ar && +ar.valabilitate_zile > 0) { const t = new Date(dp + 'T12:00:00'); t.setDate(t.getDate() + (+ar.valabilitate_zile)); de = Utilities.formatDate(t, tz_(), 'yyyy-MM-dd'); }
  const id = seq_('Loturi'), zi = d.replace(/-/g, '').slice(2), n = seq_('lot' + zi), cod = zi + '-' + ('000' + n).slice(-4);
  const s = sh_('Loturi'); room_(s, 1);
  const h = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(String);
  const r = { id, cod_lot: cod, articol_id: o.articol_id, data_creare: d, data_productie: dp, data_expirare: de, lot_furnizor: o.lot_furnizor || '', sursa_tip: o.sursa_tip || '', sursa_id: o.sursa_id === undefined ? '' : o.sursa_id, activ: 'Activ', pret_kg: o.pret_kg === undefined || o.pret_kg === null ? '' : o.pret_kg, pret_sursa: o.pret_sursa || '' };
  s.getRange(s.getLastRow() + 1, 1, 1, h.length).setValues([h.map(k => r[k] === undefined ? '' : r[k])]);
  return { id, cod_lot: cod, data_expirare: de };
}
function depImpl_(cheie) {
  const S = rows_('Setari').rows.find(x => x.cheie === cheie), D = rows_('Depozite').rows.filter(d => String(d.activ) !== 'Inactiv');
  const id = S && String(S.valoare) !== '' ? Number(S.valoare) : 0;
  if (id && D.some(d => +d.id === id)) return id;
  const pf = D.find(d => String(d.tip_depozit) === 'PRODUSE_FINITE');
  return pf ? +pf.id : (D[0] ? +D[0].id : 0);
}
function stornare_(S, out, sursa_tip, sursa_id, strict) {
  const ms = sh_('MiscariStoc'), v = ms.getDataRange().getValues(), h = v[0], c = k => h.indexOf(k), orig = [];
  for (let i = 1; i < v.length; i++)
    if (String(v[i][c('sursa_tip')]) === sursa_tip && String(v[i][c('sursa_id')]) === String(sursa_id) && String(v[i][c('stornat_de')]) === '' && String(v[i][c('observatii')]).indexOf('STORNARE') !== 0) orig.push({ row: i + 1, m: v[i] });
  if (strict) orig.forEach(o => {
    const m = o.m, kg = +m[c('cantitate_kg')], k = [m[c('articol_id')], m[c('lot_id')] || '', m[c('depozit_id')] || ''].join('|'), st = S.r.rows.find(x => String(x.cheie) === k);
    if (kg > EPS_ && (!st || +st.kg < kg - EPS_)) throw new Error('Marfa din acest lot a fost deja folosită sau transferată — nu se poate redeschide. Folosiți o ajustare în Depozit › Mișcări.');
  });
  orig.forEach(o => {
    const m = o.m;
    mov_({ articol_id: +m[c('articol_id')], lot_id: m[c('lot_id')] === '' ? '' : +m[c('lot_id')], depozit_id: m[c('depozit_id')] === '' ? '' : +m[c('depozit_id')],
      kg: -(+m[c('cantitate_kg')]), buc: -(+m[c('cantitate_buc')]), tip: m[c('tip_miscare')], sursa_tip, sursa_id, transfer_id: m[c('transfer_id')], obs: 'STORNARE #' + m[c('id')], orig: o.row }, S, out);
  });
  return orig;
}

// ---------------------------------------------------------------------
//  Legătura cu scanările (producție intră / vânzare iese)
// ---------------------------------------------------------------------
function hook_(sheet, objs, me, nou) {
  try {
    if (sheet === 'Scanari') scanHook_(objs, me, nou);
    else if (sheet === 'Produse' || sheet === 'MateriiPrime') oglinda_(sheet, objs);
  } catch (e) { console.error('hook ' + sheet + ': ' + (e.stack || e)); }
}
function hookDel_(sheet, row) {
  try {
    if (sheet === 'Scanari' && row) lock_(() => { const S = sc_(), out = []; stornare_(S, out, 'Scanari', row.id); scrie_(S, out, null); });
    else if (sheet === 'Produse' && row) oglinda_('Produse', [Object.assign({}, row, { _sters: 1 })]);
  } catch (e) { console.error('hookDel ' + sheet + ': ' + (e.stack || e)); }
}
function scanHook_(objs, me, nou) {
  const R = []; objs.forEach((o, i) => { if (o && (o.tip === 'intrare' || o.tip === 'iesire') && +o.kg > 0 && String(o.id == null ? '' : o.id) !== '') R.push({ o, nou: nou ? nou[i] !== false : true }); });
  if (!R.length) return;
  lock_(() => {
    const A = rows_('Articole').rows, L = rows_('Loturi').rows, S = sc_(), out = [], lotBatch = {};
    const dI = depImpl_('depozit_intrare'), dE = depImpl_('depozit_iesire');
    R.forEach(({ o, nou }) => {
      const ar = A.find(a => a.tip_articol === 'PRODUS_FINIT' && String(a.cod) === cod5_(o.produs));
      if (!ar) { console.error('Scanare fără articol: ' + o.produs); return; }
      let lotVechi = '';
      if (!nou) { const old = stornare_(S, out, 'Scanari', o.id); if (old.length) lotVechi = old[0].m[3]; }
      const zi = dstr_(o.data) || azi_(), kg = +o.kg;
      if (o.tip === 'intrare') {
        if (!dI) return;
        let lot = lotVechi;
        if (lot === '' && ar.urmarire_lot !== 'NU') {
          const k = ar.id + '|' + zi;
          if (!lotBatch[k]) { lotBatch[k] = lotNou_({ articol_id: ar.id, data: zi, sursa_tip: 'PRODUCTIE' }, A); L.push({ id: lotBatch[k].id, data_expirare: lotBatch[k].data_expirare }); }
          lot = lotBatch[k].id;
        }
        mov_({ articol_id: +ar.id, lot_id: lot === '' ? '' : +lot, depozit_id: dI, kg, buc: 1, tip: 'PRODUCTIE_INTRARE', sursa_tip: 'Scanari', sursa_id: o.id }, S, out);
      } else {
        if (!dE) return;
        iesire_(S, L, { articol_id: +ar.id, depozit_id: dE, kg, buc: 1, tip: 'VANZARE_IESIRE', sursa_tip: 'Scanari', sursa_id: o.id }, false, out);
      }
    });
    scrie_(S, out, me);
  });
}

// ---------------------------------------------------------------------
//  Oglindirea produselor / materiilor prime vechi în Articole
//  (tabelele Produse și MateriiPrime rămân în uz; fiecare modificare se copiază automat în Articole)
// ---------------------------------------------------------------------
function tipDinCat_(c) {
  const s = nrm_(c);
  if (/semi/.test(s)) return 'SEMIPRODUS';
  if (/carcas|animal|bovin|ovin/.test(s)) return 'ANIMAL';
  if (/ambal|carton|folie|punga|cutie|eticheta/.test(s)) return 'AMBALAJ';
  if (/taiet|piese|debit/.test(s)) return 'TAIETURA';
  return 'MATERIE_PRIMA';
}
const PRE_ = { MATERIE_PRIMA: 'MP-', ANIMAL: 'AN-', TAIETURA: 'TZ-', SEMIPRODUS: 'SP-', AMBALAJ: 'AM-' };
function oglinda_(sheet, objs) {
  lock_(() => {
    const A = rows_('Articole'), C = rows_('CategoriiArticole');
    objs.forEach(o => {
      const brut = String(o.cod == null ? '' : o.cod).trim(); if (!brut) return;
      const fin = sheet === 'Produse', tip0 = fin ? 'PRODUS_FINIT' : tipDinCat_(o.categorie);
      const cod = fin ? cod5_(brut) : (PRE_[tip0] || 'MP-') + brut;
      // un articol deja existent (chiar cu tip schimbat manual) se recunoaște după sufixul codului
      let i = A.rows.findIndex(a => String(a.cod) === cod);
      if (i < 0 && !fin) i = A.rows.findIndex(a => a.tip_articol !== 'PRODUS_FINIT' && String(a.cod).replace(/^[A-Z]{2}-/, '') === brut);
      if (o._sters) { if (i >= 0) { A.rows[i].activ = 'Inactiv'; A.s.getRange(i + 2, A.h.indexOf('activ') + 1).setValue('Inactiv'); } return; }
      let cat = '';
      if (!fin && String(o.categorie || '').trim()) {
        const nm = String(o.categorie).trim(); let c = C.rows.find(x => x.tip_articol === tip0 && nrm_(x.denumire) === nrm_(nm));
        if (!c) { c = { id: seq_('CategoriiArticole'), tip_articol: tip0, denumire: nm, ordine: C.rows.length + 1 }; room_(C.s, 1); C.s.getRange(C.s.getLastRow() + 1, 1, 1, C.h.length).setValues([C.h.map(k => c[k] == null ? '' : c[k])]); C.rows.push(c); }
        cat = c.id;
      }
      const upd = fin ? { denumire: String(o.denumire || '').trim(), kg_per_buc: o.kg_unitate === '' || o.kg_unitate == null ? '' : +o.kg_unitate || '', tip_vanzare: String(o.tip || '').toUpperCase(), ordine_afisare: +o.ordine || 0 }
        : { denumire: String(o.denumire || '').trim(), sarja_kg: o.sarja === '' || o.sarja == null ? '' : +o.sarja || '', categorie_id: cat, ordine_afisare: 0 };
      if (i < 0) {
        const n = Object.assign({ id: seq_('Articole'), cod, tip_articol: tip0, categorie_id: '', um_baza: 'KG', kg_per_buc: '', mod_receptie: 'STANDARD', tip_vanzare: '', sarja_kg: '', valabilitate_zile: '', urmarire_lot: 'DA', ordine_afisare: 0, activ: 'Activ' }, upd);
        room_(A.s, 1); A.s.getRange(A.s.getLastRow() + 1, 1, 1, A.h.length).setValues([A.h.map(k => n[k] == null ? '' : n[k])]); A.rows.push(n);
      } else {
        const x = A.rows[i]; Object.assign(x, upd, fin ? {} : { categorie_id: cat === '' ? x.categorie_id : cat });
        if (String(x.activ) === 'Inactiv') x.activ = 'Activ';
        A.s.getRange(i + 2, 1, 1, A.h.length).setValues([A.h.map(k => x[k] == null ? '' : x[k])]);
      }
    });
  });
}
/** Se rulează o singură dată din editor: creează articolele din Produse și MateriiPrime + date inițiale pentru depozite. */
function migrareArticole() {
  asigura_();
  migrareFurnizori_();
  seedCore_();
  oglinda_('Produse', rows_('Produse').rows);
  oglinda_('MateriiPrime', rows_('MateriiPrime').rows);
  migrareReferinte_();
  const A = rows_('Articole').rows, k = {}; A.forEach(a => k[a.tip_articol] = (k[a.tip_articol] || 0) + 1);
  Logger.log('Articole: %s | pe tipuri: %s', A.length, JSON.stringify(k));
  Logger.log('PAS URMĂTOR: în aplicație, Admin › Articole — verificați tipul fiecărui articol (ANIMAL, TAIETURA…) și „mod_receptie” pentru animale.');
  return { articole: A.length, tipuri: k };
}
function seedCore_() {
  asigura_();
  lock_(() => {
    const ss = SpreadsheetApp.getActive();
    const si = ss.getSheetByName('Situri');
    if (si.getLastRow() < 2) si.getRange(2, 1, 3, 3).setValues([[seq_('Situri'), 'Locația 1', ''], [seq_('Situri'), 'Locația 2', ''], [seq_('Situri'), 'Locația 3', '']]);
    const de = ss.getSheetByName('Depozite');
    if (de.getLastRow() < 2) {
      const S = rows_('Situri').rows, id = n => S.find(x => x.denumire === n).id;
      de.getRange(2, 1, 5, 5).setValues([
        [seq_('Depozite'), id('Locația 1'), 'Depozit 1 — produse finite', 'PRODUSE_FINITE', 'Activ'],
        [seq_('Depozite'), id('Locația 1'), 'Depozit 2 — materii prime', 'MATERII_PRIME', 'Activ'],
        [seq_('Depozite'), id('Locația 2'), 'Depozit 3 — carcase', 'CARCASE', 'Activ'],
        [seq_('Depozite'), id('Locația 2'), 'Depozit 4', 'MIXT', 'Activ'],
        [seq_('Depozite'), id('Locația 3'), 'Depozit 5', 'MIXT', 'Activ']]);
    }
    const se = ss.getSheetByName('Setari'), have = rows_('Setari').rows.map(x => x.cheie), D = rows_('Depozite').rows;
    const pf = D.find(d => d.tip_depozit === 'PRODUSE_FINITE') || D[0];
    ['depozit_intrare', 'depozit_iesire'].forEach(c => { if (!have.includes(c) && pf) se.appendRow([c, pf.id]); });
  });
}

// ---------------------------------------------------------------------
//  API (acțiunile stoc* și lot*)
// ---------------------------------------------------------------------
function stocRoute_(q, me, wr) {
  garda_();
  const scrie = () => { if (!wr('MiscariStoc')) throw new Error('Nu aveți permisiunea'); };
  switch (q.action) {
    case 'stocSumar': return sumar_();
    case 'stocMiscari': return miscariList_(q);
    case 'lotTrace': return trace_(q);
    case 'stocIntrare': scrie(); return lock_(() => intrareManual_(q, me));
    case 'stocIesire': scrie(); return lock_(() => iesireManual_(q, me));
    case 'stocTransfer': scrie(); return lock_(() => transfer_(q, me));
    case 'stocAjustare': scrie(); return lock_(() => ajustare_(q, me));
    case 'recepPosteaza': if (!wr('Receptii')) throw new Error('Nu aveți permisiunea'); return lock_(() => recepPosteaza_(q, me));
    case 'recepStorneaza': if (!wr('Receptii')) throw new Error('Nu aveți permisiunea'); return lock_(() => recepStorneaza_(q, me));
    case 'animalePosteaza': if (!wr('IntrariAnimale')) throw new Error('Nu aveți permisiunea'); return lock_(() => animalePosteaza_(q, me));
    case 'animaleStorneaza': if (!wr('IntrariAnimale')) throw new Error('Nu aveți permisiunea'); return lock_(() => animaleStorneaza_(q, me));
    case 'transarePosteaza': if (!wr('Transari')) throw new Error('Nu aveți permisiunea'); return lock_(() => transarePosteaza_(q, me));
    case 'transareStorneaza': if (!wr('Transari')) throw new Error('Nu aveți permisiunea'); return lock_(() => transareStorneaza_(q, me));
    case 'stocRecalcul': if (me.rol !== 'admin') throw new Error('Nu aveți permisiunea'); return lock_(recalcul_);
  }
  throw new Error('Operațiune invalidă');
}
function sumar_() {
  const A = rows_('Articole').rows, D = rows_('Depozite').rows, SI = rows_('Situri').rows, L = rows_('Loturi').rows, S = rows_('StocCurent').rows;
  return {
    articole: A, depozite: D, situri: SI,
    loturi: L.map(l => Object.assign({}, l, { data_creare: dstr_(l.data_creare), data_productie: dd_(l.data_productie), data_expirare: dd_(l.data_expirare) })),
    rows: S.filter(x => Math.abs(+x.kg) > EPS_ || Math.abs(+x.buc) > EPS_).map(x => ({ articol_id: +x.articol_id, lot_id: x.lot_id === '' ? '' : +x.lot_id, depozit_id: x.depozit_id === '' ? '' : +x.depozit_id, kg: +x.kg, buc: +x.buc }))
  };
}
function miscariList_(q) {
  const v = rows_('MiscariStoc').rows, de = q.de || '', pana = q.pana || '9999-99-99', lim = Math.min(+q.limit || 500, 3000);
  const f = v.filter(m => { const d = dts_(m.data_ora).slice(0, 10); return d >= de && d <= pana && (!q.articol_id || +m.articol_id === +q.articol_id) && (!q.depozit_id || +m.depozit_id === +q.depozit_id) && (!q.lot_id || +m.lot_id === +q.lot_id) && (!q.tip || m.tip_miscare === q.tip); })
    .sort((a, b) => +b.id - +a.id).slice(0, lim).map(m => Object.assign({}, m, { data_ora: dts_(m.data_ora) }));
  return { rows: f };
}
function trace_(q) {
  const v = rows_('MiscariStoc').rows.filter(m => +m.lot_id === +q.lot_id).sort((a, b) => +a.id - +b.id).map(m => Object.assign({}, m, { data_ora: dts_(m.data_ora) }));
  return { rows: v };
}
function ctx_(q) {
  const A = rows_('Articole').rows, ar = A.find(a => +a.id === +q.articol_id);
  if (!ar) throw new Error('Alegeți articolul.');
  if (String(ar.activ) === 'Inactiv') throw new Error('Articolul este inactiv.');
  const dep = id => { const d = rows_('Depozite').rows.find(x => +x.id === +id && String(x.activ) !== 'Inactiv'); if (!d) throw new Error('Alegeți un depozit valid.'); return d; };
  return { A, ar, dep, L: rows_('Loturi').rows, S: sc_(), out: [] };
}
const cant_ = q => { const kg = Number(String(q.kg == null ? '' : q.kg).replace(',', '.')) || 0, buc = Number(String(q.buc == null ? '' : q.buc).replace(',', '.')) || 0; return { kg, buc }; };
const obs_ = q => { const o = String(q.obs || '').trim(); if (!o) throw new Error('Observațiile sunt obligatorii pentru operațiile manuale (motivul).'); return o; };
function intrareManual_(q, me) {
  const c = ctx_(q), { kg, buc } = cant_(q); c.dep(q.depozit_id); const obs = obs_(q);
  if (kg <= 0 && buc <= 0) throw new Error('Introduceți cantitatea (kg și/sau buc).');
  let lot = null;
  if (q.lot_id) { lot = c.L.find(l => +l.id === +q.lot_id); if (!lot || +lot.articol_id !== +c.ar.id) throw new Error('Lotul nu aparține articolului.'); }
  else if (c.ar.urmarire_lot !== 'NU') lot = lotNou_({ articol_id: c.ar.id, data: q.data || azi_(), data_expirare: q.data_expirare, lot_furnizor: q.lot_furnizor, sursa_tip: 'MANUAL' }, c.A);
  mov_({ articol_id: +c.ar.id, lot_id: lot ? +lot.id : '', depozit_id: +q.depozit_id, kg, buc, tip: 'INTRARE_MANUALA', sursa_tip: 'manual', sursa_id: 0, obs }, c.S, c.out);
  scrie_(c.S, c.out, me); return { ok: 1, lot: lot ? (lot.cod_lot || lot.cod) : '' };
}
function iesireManual_(q, me) {
  const c = ctx_(q), { kg, buc } = cant_(q); c.dep(q.depozit_id); const obs = obs_(q);
  if (kg <= 0 && buc <= 0) throw new Error('Introduceți cantitatea (kg și/sau buc).');
  iesire_(c.S, c.L, { articol_id: +c.ar.id, depozit_id: +q.depozit_id, kg, buc, lot_id: q.lot_id ? +q.lot_id : '', tip: 'IESIRE_MANUALA', sursa_tip: 'manual', sursa_id: 0, obs }, true, c.out);
  scrie_(c.S, c.out, me); return { ok: 1 };
}
function transfer_(q, me) {
  const c = ctx_(q), { kg, buc } = cant_(q); c.dep(q.de_la); c.dep(q.la);
  if (+q.de_la === +q.la) throw new Error('Depozitul sursă și cel destinație trebuie să fie diferite.');
  if (kg <= 0 && buc <= 0) throw new Error('Introduceți cantitatea (kg și/sau buc).');
  const tid = seq_('transfer'), neg = iesire_(c.S, c.L, { articol_id: +c.ar.id, depozit_id: +q.de_la, kg, buc, lot_id: q.lot_id ? +q.lot_id : '', tip: 'TRANSFER', sursa_tip: 'transfer', sursa_id: tid, transfer_id: tid, obs: String(q.obs || '').trim() }, true, c.out);
  neg.forEach(m => mov_({ articol_id: m.articol_id, lot_id: m.lot_id, depozit_id: +q.la, kg: -m.kg, buc: -m.buc, tip: 'TRANSFER', sursa_tip: 'transfer', sursa_id: tid, transfer_id: tid, obs: String(q.obs || '').trim() }, c.S, c.out));
  scrie_(c.S, c.out, me); return { ok: 1, transfer: tid };
}
function ajustare_(q, me) {
  const c = ctx_(q), { kg, buc } = cant_(q); c.dep(q.depozit_id); const obs = obs_(q);
  if (Math.abs(kg) <= EPS_ && Math.abs(buc) <= EPS_) throw new Error('Introduceți diferența (cu + sau −).');
  if (kg >= 0 && buc >= 0) {
    let lot = null;
    if (q.lot_id) lot = c.L.find(l => +l.id === +q.lot_id); else if (c.ar.urmarire_lot !== 'NU') lot = lotNou_({ articol_id: c.ar.id, data: azi_(), sursa_tip: 'AJUSTARE' }, c.A);
    mov_({ articol_id: +c.ar.id, lot_id: lot ? +lot.id : '', depozit_id: +q.depozit_id, kg, buc, tip: 'AJUSTARE', sursa_tip: 'manual', sursa_id: 0, obs }, c.S, c.out);
  } else if (kg <= 0 && buc <= 0) iesire_(c.S, c.L, { articol_id: +c.ar.id, depozit_id: +q.depozit_id, kg: -kg, buc: -buc, lot_id: q.lot_id ? +q.lot_id : '', tip: 'AJUSTARE', sursa_tip: 'manual', sursa_id: 0, obs }, true, c.out);
  else throw new Error('Pentru ajustare, kg și buc trebuie să aibă același semn.');
  scrie_(c.S, c.out, me); return { ok: 1 };
}
/** Reface StocCurent din jurnal (dacă s-a editat ceva manual în foaie). */
function recalcul_() {
  const M = rows_('MiscariStoc').rows, k = {};
  M.forEach(m => { const key = [m.articol_id, m.lot_id || '', m.depozit_id || ''].join('|'); const x = k[key] || (k[key] = { cheie: key, articol_id: m.articol_id, lot_id: m.lot_id, depozit_id: m.depozit_id, kg: 0, buc: 0 }); x.kg = r3_(x.kg + (+m.cantitate_kg || 0)); x.buc = r3_(x.buc + (+m.cantitate_buc || 0)); });
  const s = sh_('StocCurent'), v = Object.values(k).filter(x => Math.abs(x.kg) > EPS_ || Math.abs(x.buc) > EPS_);
  if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, 6).clearContent();
  if (v.length) { room_(s, v.length); s.getRange(2, 1, v.length, 6).setValues(v.map(x => [x.cheie, x.articol_id, x.lot_id, x.depozit_id, x.kg, x.buc])); }
  return { ok: v.length };
}
/** DOAR PENTRU TESTE (se rulează din editor): șterge jurnalul, loturile și stocul și le refac din scanările existente. */
function reconstruiesteStocDinScanari() {
  lock_(() => {
    ['MiscariStoc', 'StocCurent', 'Loturi'].forEach(n => { const s = sh_(n); if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, s.getLastColumn()).clearContent(); });
    ['MiscariStoc', 'Loturi'].forEach(n => { const s = sh_('Secvente'), v = s.getDataRange().getValues(); for (let i = 1; i < v.length; i++) if (String(v[i][0]) === n || /^lot\d+$/.test(String(v[i][0]))) s.getRange(i + 1, 2).setValue(0); });
  });
  const sc = rows_('Scanari').rows.filter(o => o.tip === 'intrare' || o.tip === 'iesire').sort((a, b) => (dstr_(a.data) + String(a.id)).localeCompare(dstr_(b.data) + String(b.id)));
  const grup = {}; sc.forEach(o => { const k = dstr_(o.data) + '|' + o.tip; (grup[k] = grup[k] || []).push(o); });
  Object.keys(grup).sort().forEach(k => scanHook_(grup[k], { utilizator: 'reconstruire' }, null));
  Logger.log('Scanări procesate: %s', sc.length);
}

// ---------------------------------------------------------------------
//  Recepții: facturi mapate pe articolele noastre + intrări de animale → stoc (cu lot)
// ---------------------------------------------------------------------
function upd_(sheet, id, obj) {
  const s = sh_(sheet), v = s.getDataRange().getValues(), h = v[0];
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === String(id)) {
    Object.keys(obj).forEach(k => { const c = h.indexOf(k); if (c >= 0) s.getRange(i + 1, c + 1).setValue(obj[k] == null ? '' : obj[k]); });
    return true;
  }
  return false;
}
const acum_ = () => Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm:ss');
/** Postează liniile: un lot nou pentru fiecare linie (sau lotul deja existent la repostare) + mișcarea de stoc. */
function postLinii_(S, A, out, P) {
  const lots = {};
  P.linii.forEach(l => {
    let lot = l.lot_id === '' || l.lot_id == null ? '' : +l.lot_id;
    if (!lot) {
      const ar = A.find(a => +a.id === +l.articol_id);
      if (ar && ar.urmarire_lot !== 'NU') lot = lotNou_({ articol_id: l.articol_id, data: P.data, data_productie: l.data_productie || '', data_expirare: l.data_expirare || '', lot_furnizor: l.lot_furnizor || '', sursa_tip: P.sursa_tip, sursa_id: P.sursa_id, pret_kg: l.pret_kg > 0 ? r3_(l.pret_kg) : '', pret_sursa: l.pret_kg > 0 ? 'FACTURA' : '' }, A).id;
    }
    else if (lot && (l.lot_furnizor || l.data_productie || l.data_expirare)) { const u = {}; if (l.lot_furnizor) u.lot_furnizor = l.lot_furnizor; if (l.data_productie) u.data_productie = l.data_productie; if (l.data_expirare) u.data_expirare = l.data_expirare; upd_('Loturi', lot, u); }
    mov_({ articol_id: +l.articol_id, lot_id: lot || '', depozit_id: +l.depozit_id, kg: l.kg, buc: l.buc, tip: P.tip, sursa_tip: P.sursa_tip, sursa_id: P.sursa_id, obs: P.obs || '' }, S, out);
    lots[l.key] = lot || '';
  });
  return lots;
}
function depValid_(D, id) { if (!D.some(d => +d.id === +id && String(d.activ) !== 'Inactiv')) throw new Error('Alegeți un depozit valid pentru fiecare linie.'); }
function recepPosteaza_(q, me) {
  const id = +q.receptie_id, h = rows_('Receptii').rows.find(r => +r.id === id);
  if (!h) throw new Error('Recepția nu există.');
  if (h.stare === 'FINAL') throw new Error('Recepția este deja confirmată.');
  const RL = rows_('ReceptiiLinii').rows.filter(l => +l.receptie_id === id && String(l.ignorat) !== 'DA');
  if (!RL.length) throw new Error('Recepția nu are nicio linie de înregistrat.');
  const A = rows_('Articole').rows, D = rows_('Depozite').rows, L0 = rows_('Loturi').rows, S = sc_(), out = [];
  const pretLoturi = [], linii = [], RLn = [];
  RL.forEach(l => {
    const nr = l.nr_crt || '', ar0 = A.find(a => +a.id === +l.articol_id);
    if (ar0 && ar0.mod_receptie && ar0.mod_receptie !== 'STANDARD') {   // animal: factura dă doar PREȚUL loturilor deja intrate
      let ids = []; try { ids = JSON.parse(l.loturi_pret || '[]'); } catch (e) {}
      if (!ids.length) throw new Error('Linia ' + nr + ' („' + (l.den_furnizor || '') + '”): alegeți loturile de animale la care se referă factura.');
      if (!(+l.pret_kg > 0)) throw new Error('Linia ' + nr + ': introduceți prețul pe kg.');
      pretLoturi.push({ ids, pr: +l.pret_kg, kgFact: +l.cantitate_kg || 0, corr: String(l.corecteaza_kg) === 'DA', apl: String(l.aplica_date) === 'DA', lf: l.lot_furnizor, pr0: dd_(l.data_productie), ex: dd_(l.data_expirare), nr }); return;
    }
    const dep = l.depozit_id || h.depozit_id, kg = +l.cantitate_kg || 0, buc = +l.cantitate_buc || 0;
    if (!l.articol_id) throw new Error('Linia ' + nr + ' („' + (l.den_furnizor || '') + '”): alegeți articolul propriu sau bifați „Ignoră”.');
    if (!dep) throw new Error('Linia ' + nr + ': alegeți depozitul.');
    depValid_(D, dep);
    if (kg <= 0 && buc <= 0) throw new Error('Linia ' + nr + ' („' + (l.den_furnizor || '') + '”): introduceți cantitatea (kg / buc).');
    RLn.push(l);
    linii.push({ key: l.id, articol_id: +l.articol_id, depozit_id: +dep, lot_id: l.lot_id, kg, buc, pret_kg: +l.pret_kg || 0, lot_furnizor: l.lot_furnizor, data_productie: dd_(l.data_productie), data_expirare: dd_(l.data_expirare) });
  });
  const lots = linii.length ? postLinii_(S, A, out, { sursa_tip: 'Receptii', sursa_id: id, tip: 'RECEPTIE', data: dstr_(h.data_receptie) || azi_(), linii }) : {};
  pretLoturi.forEach(x => {
    if (x.apl) x.ids.forEach(i => { const u = {}; if (x.lf) u.lot_furnizor = x.lf; if (x.pr0) u.data_productie = x.pr0; if (x.ex) u.data_expirare = x.ex; if (Object.keys(u).length) upd_('Loturi', i, u); });
    if (x.corr && x.kgFact > 0) corectareKg_(x, id, S, L0, out, A);
  });
  scrie_(S, out, me);
  RLn.forEach(l => upd_('ReceptiiLinii', l.id, { lot_id: lots[l.id] }));
  const tl = new Set(); pretLoturi.forEach(p => { setLotPrice_(p.ids, p.pr, 'FACTURA'); p.ids.forEach(i => tl.add(String(i))); });
  if (tl.size) recalcTransariDinLoturi_(tl);
  upd_('Receptii', id, { stare: 'FINAL', finalizat: acum_(), utilizator: me.utilizator });
  if (h.factura_id) upd_('FacturiIntrate', h.factura_id, { furnizor_id: h.furnizor_id, receptie_id: id });
  return { ok: 1, miscari: out.length };
}
function recepStorneaza_(q, me) {
  const id = +q.receptie_id, h = rows_('Receptii').rows.find(r => +r.id === id);
  if (!h) throw new Error('Recepția nu există.');
  if (h.stare !== 'FINAL') throw new Error('Recepția nu este confirmată.');
  const S = sc_(), out = [];
  stornare_(S, out, 'Receptii', id, true);
  scrie_(S, out, me);
  const tl = new Set(), A0 = rows_('Articole').rows;
  rows_('ReceptiiLinii').rows.filter(l => +l.receptie_id === id && String(l.ignorat) !== 'DA').forEach(l => { let ids = []; try { ids = JSON.parse(l.loturi_pret || '[]'); } catch (e) {} if (ids.length) { setLotPrice_(ids, null, ''); ids.forEach(i => tl.add(String(i))); } });
  if (tl.size) recalcTransariDinLoturi_(tl);
  upd_('Receptii', id, { stare: 'PROVIZORIU', finalizat: '' });
  if (h.factura_id) upd_('FacturiIntrate', h.factura_id, { receptie_id: '' });
  return { ok: 1 };
}
const PARTI_ = ['p1', 'p2', 'p3', 'p4'];
function animalePosteaza_(q, me) {
  const id = String(q.intrare_id), h = rows_('IntrariAnimale').rows.find(r => String(r.id) === id);
  if (!h) throw new Error('Intrarea nu există.');
  if (String(h.stare) === 'final') throw new Error('Intrarea este deja înregistrată final.');
  const A = rows_('Articole').rows, D = rows_('Depozite').rows, dep = h.depozit_id;
  if (!dep) throw new Error('Alegeți depozitul în care intră animalele.');
  depValid_(D, dep);
  const IL = rows_('IntrariAnimaleLinii').rows.filter(l => String(l.intrare) === id);
  if (!IL.length) throw new Error('Intrarea nu are nicio linie.');
  const g = {}, linii = [];
  IL.forEach(l => {
    if (!l.articol_id) throw new Error('O linie („' + (l.grup || l.cod || '') + '”) nu are articol din catalog — alegeți-l.');
    const aid = +l.articol_id;
    if (l.tip === 'animal' || l.tip === 'bucati') {
      const k = 'A' + aid, o = g[k] || (g[k] = { key: k, articol_id: aid, depozit_id: +dep, lot_id: l.lot_id, kg: 0, buc: 0, lines: [] });
      o.lines.push(l); if (!o.lot_id) o.lot_id = l.lot_id;
      if (l.tip === 'animal') { o.buc += PARTI_.filter(p => +l[p] > 0).length / 4; o.kg += PARTI_.reduce((s, p) => s + (+l[p] || 0), 0); }
      else { o.buc += +l.nr || 0; o.kg += +l.kg || 0; }
    } else { const kg = +l.kg || 0; if (kg > 0) linii.push({ key: 'P' + l.id, articol_id: aid, depozit_id: +dep, lot_id: l.lot_id, kg, buc: 0, lines: [l] }); }
  });
  Object.keys(g).forEach(k => { if (g[k].kg > 0 || g[k].buc > 0) linii.push(g[k]); });
  if (!linii.length) throw new Error('Nu există cantități de înregistrat.');
  const S = sc_(), out = [];
  let info = {}; try { info = JSON.parse(h.loturi_info || '{}'); } catch (e) {}
  linii.forEach(o => { const i = Object.assign({}, info._ || {}, info[o.articol_id] || {}); o.lot_furnizor = i.lf || h.nr_factura || ''; o.data_productie = dd_(i.pr); o.data_expirare = dd_(i.ex); });
  const lots = postLinii_(S, A, out, { sursa_tip: 'IntrariAnimale', sursa_id: id, tip: 'RECEPTIE', data: dstr_(h.data) || azi_(), linii });
  scrie_(S, out, me);
  linii.forEach(o => o.lines.forEach(l => upd_('IntrariAnimaleLinii', l.id, { lot_id: lots[o.key] })));
  upd_('IntrariAnimale', id, { stare: 'final', finalizat: acum_() });
  return { ok: 1, miscari: out.length };
}
function animaleStorneaza_(q, me) {
  const id = String(q.intrare_id), h = rows_('IntrariAnimale').rows.find(r => String(r.id) === id);
  if (!h) throw new Error('Intrarea nu există.');
  if (String(h.stare) !== 'final') throw new Error('Intrarea nu este înregistrată final.');
  const S = sc_(), out = [];
  stornare_(S, out, 'IntrariAnimale', id, true);
  scrie_(S, out, me);
  upd_('IntrariAnimale', id, { stare: 'draft', finalizat: '' });
  return { ok: 1 };
}

// ---------------------------------------------------------------------
//  Migrarea datelor existente la ID-uri (se rulează din migrareArticole)
// ---------------------------------------------------------------------
function migrareFurnizori_() {
  const s = sh_('Furnizori'); if (!s) return;
  const v = s.getDataRange().getValues();
  if (!v.length) { s.appendRow(CORE_COLS.Furnizori); return; }
  const h = v[0].map(String);
  if (h[0] === 'id' && h.includes('activ')) return;
  lock_(() => {
    const rows = v.slice(1).map(r => { const o = {}; h.forEach((k, i) => o[k] = r[i]); return o; }).filter(o => String(o.nume || '').trim());
    const H = CORE_COLS.Furnizori; s.clear(); s.getRange(1, 1, 1, H.length).setValues([H]);
    if (rows.length) {
      const id0 = seq_('Furnizori', rows.length); room_(s, rows.length);
      s.getRange(2, 1, rows.length, H.length).setValues(rows.map((o, i) => H.map(k => k === 'id' ? (Number(o.id) || id0 + i) : k === 'activ' ? (o.activ || 'Activ') : (o[k] == null ? '' : o[k]))));
    }
  });
}
function completeaza_(sheet, fn) {
  const s = sh_(sheet); if (!s || s.getLastRow() < 2) return 0;
  const v = s.getDataRange().getValues(), h = v[0]; let n = 0;
  for (let i = 1; i < v.length; i++) {
    const o = {}; h.forEach((k, j) => o[k] = v[i][j]);
    const u = fn(o); Object.keys(u).forEach(k => { const c = h.indexOf(k); if (c >= 0 && (v[i][c] === undefined || String(v[i][c]) === '') && String(u[k]) !== '') { s.getRange(i + 1, c + 1).setValue(u[k]); n++; } });
  }
  return n;
}
function migrareReferinte_() {
  const FU = rows_('Furnizori').rows, A = rows_('Articole').rows, D = rows_('Depozite').rows;
  const fid = n => { const f = FU.find(x => nrm_(x.nume) === nrm_(n)); return f ? f.id : ''; };
  const aid = (t0, f) => { const t = nrm_(t0); if (!t) return ''; const P = f ? A.filter(f) : A; let m = P.filter(a => nrm_(a.denumire) === t); if (m.length !== 1) m = P.filter(a => nrm_(a.denumire).includes(t) || (nrm_(a.denumire) && t.includes(nrm_(a.denumire)))); return m.length === 1 ? m[0].id : ''; };
  const dC = (D.find(d => d.tip_depozit === 'CARCASE') || D[0] || {}).id || '';
  const r = {
    ComenziFurnizori: completeaza_('ComenziFurnizori', o => ({ furnizor_id: fid(o.furnizor), articol_id: aid(o.produs) })),
    IntrariAnimale: completeaza_('IntrariAnimale', o => ({ furnizor_id: fid(o.furnizor), depozit_id: dC })),
    IntrariAnimaleLinii: completeaza_('IntrariAnimaleLinii', o => ({ articol_id: aid(o.grup) })),
    TransariCategorii: completeaza_('TransariCategorii', o => ({ articol_id: aid(o.denumire, a => a.tip_articol === 'ANIMAL' || (a.mod_receptie && a.mod_receptie !== 'STANDARD')) })),
    TransariTaieturi: completeaza_('TransariTaieturi', o => ({ articol_id: aid(o.denumire, a => a.tip_articol === 'TAIETURA') }))
  };
  Logger.log('Legături completate (ID): %s', JSON.stringify(r));
  return r;
}

// ---------------------------------------------------------------------
//  Tranșare: animalul se ia din stoc (FEFO), fiecare tăietură primește lot nou în depozitul ales;
//  prețul animalului vine din factura lotului consumat; tăieturile fără preț primesc preț calculat.
// ---------------------------------------------------------------------
function pretEf_(PR, cat, cut, day) {
  let b = null;
  PR.forEach(r => { if (String(r.categorie) !== String(cat) || String(r.taietura) !== String(cut)) return; const d = dstr_(r.de_la); if (d <= day && (!b || d >= b.d)) b = { d, p: r.pret }; });
  return b && b.p !== '' && b.p != null ? +b.p : null;
}
/** Calcul identic cu cel din pagină: tăietură cu preț fix, preț 0 = fără valoare, preț gol = calculat din restul costului. */
function calcTr_(cuts, kgIn, pa, t, priceOf) {
  const cost = kgIn * pa; let vf = 0, ka = 0; const pr = {};
  cuts.forEach(c => { const x = +t[c.id] || 0, p = priceOf(c.id); pr[c.id] = p; if (p === null) ka += x; else vf += x * p; });
  const pAuto = pa > 0 && kgIn > 0 && ka > 0 ? (cost - vf) / ka : null;
  cuts.forEach(c => { if (pr[c.id] === null) pr[c.id] = pAuto; });
  return { cost, pr, pAuto };
}
function lotPret_(L, id) { const l = L.find(x => +x.id === +id); const p = l && l.pret_kg !== '' && l.pret_kg != null ? +l.pret_kg : 0; return p > 0 ? p : 0; }
/** Prețul mediu ponderat al animalului: pe lotul consumat (din factură); ce nu are factură rămâne la prețul manual. */
function pretAnimal_(cons, L, manual, kgIn) {
  let pk = 0, pv = 0;
  cons.forEach(c => { const p = c.lot === '' ? 0 : lotPret_(L, c.lot); if (p > 0) { pk += c.kg; pv += c.kg * p; } });
  if (pk > 0 && pk >= kgIn - EPS_) return { pa: pv / pk, src: 'FACTURA' };
  if (pk > 0) return { pa: (pv + (kgIn - pk) * (manual > 0 ? manual : pv / pk)) / kgIn, src: 'PARTIAL' };
  return manual > 0 ? { pa: manual, src: 'MANUAL' } : { pa: 0, src: 'FARA_FACTURA' };
}
function setLotPrice_(ids, pr, src) { ids.forEach(i => upd_('Loturi', i, { pret_kg: pr === null || pr === undefined ? '' : r3_(pr), pret_sursa: src })); }
function transarePosteaza_(q, me) {
  asigura_();
  const id = String(q.id), T = rows_('Transari').rows.find(r => String(r.id) === id);
  if (!T) throw new Error('Înregistrarea de tranșare nu există. Introduceți mai întâi datele.');
  if (String(T.stare) === 'final') throw new Error('Tranșarea este deja înregistrată în stoc.');
  const CT = rows_('TransariCategorii').rows.find(c => String(c.id) === String(T.categorie));
  if (!CT || !CT.articol_id) throw new Error('Categoria „' + (CT ? CT.denumire : T.categorie) + '” nu este legată de un articol de tip animal (Admin › Tranșare: animale).');
  const A = rows_('Articole').rows, D = rows_('Depozite').rows, L = rows_('Loturi').rows, PR = rows_('TransariPreturi').rows;
  const an = A.find(a => +a.id === +CT.articol_id);
  if (!an) throw new Error('Articolul animalului nu există.');
  const cuts = rows_('TransariTaieturi').rows.filter(c => String(c.categorie) === String(T.categorie)).sort((a, b) => (+a.ordine || 0) - (+b.ordine || 0));
  let t = {}, dp = {}, lotsOld = {}; try { t = JSON.parse(T.taieturi || '{}'); } catch (e) {} try { dp = JSON.parse(T.depozite || '{}'); } catch (e) {} try { lotsOld = JSON.parse(T.loturi || '{}'); } catch (e) {}
  let kgIn = +T.kg || 0, nAn = +T.animale || 0; const day = dstr_(T.data) || azi_();
  if (kgIn <= 0 && !String(T.alocari || '').includes('lot_id')) throw new Error('Introduceți kg intrat sau alegeți loturile.');
  if (!T.depozit_sursa_id) throw new Error('Alegeți depozitul sursă (de unde se iau animalele).');
  depValid_(D, T.depozit_sursa_id);
  const used = cuts.filter(c => +t[c.id] > 0).map(c => {
    if (!c.articol_id) throw new Error('Tăietura „' + c.denumire + '” nu este legată de un articol (Admin › Tranșare: tăieturi).');
    const ar = A.find(a => +a.id === +c.articol_id); if (!ar) throw new Error('Articolul tăieturii „' + c.denumire + '” nu există.');
    const dest = dp[c.id] || T.depozit_dest_id || ar.depozit_implicit_id;
    if (!dest) throw new Error('Alegeți depozitul pentru „' + c.denumire + '”.');
    depValid_(D, dest);
    return { c, ar, dest: +dest, kg: +t[c.id] };
  });
  if (!used.length) throw new Error('Nu există tăieturi cu greutate.');
  const S = sc_(), mv = [], warn = [];
  let al = []; try { al = JSON.parse(T.alocari || '[]'); } catch (e) {} al = al.filter(a => +a.lot_id && ((+a.kg || 0) > 0 || (+a.buc || 0) > 0));
  let cons = [];
  if (al.length) {   // loturile alese manual: se scade exact din ele
    kgIn = r3_(al.reduce((s, a) => s + (+a.kg || 0), 0)); nAn = r3_(al.reduce((s, a) => s + (+a.buc || 0), 0));
    if (kgIn <= 0) throw new Error('Loturile alese nu au kilograme.');
    al.forEach(a => iesire_(S, L, { articol_id: +an.id, depozit_id: +T.depozit_sursa_id, kg: +a.kg || 0, buc: +a.buc || 0, lot_id: +a.lot_id, tip: 'TRANSARE_IESIRE', sursa_tip: 'Transari', sursa_id: id }, true, mv).forEach(m => cons.push(m)));
  } else cons = iesire_(S, L, { articol_id: +an.id, depozit_id: +T.depozit_sursa_id, kg: kgIn, buc: nAn, tip: 'TRANSARE_IESIRE', sursa_tip: 'Transari', sursa_id: id }, false, mv);
  const lipsa = cons.filter(m => m.lot_id === '').reduce((s, m) => s - m.kg, 0);
  if (lipsa > EPS_) warn.push('Stoc insuficient în depozitul sursă: lipsesc ' + r3_(lipsa) + ' kg (ieșire fără lot, stocul apare negativ).');
  const manual = (T.pret_sursa === 'FACTURA' || T.pret_sursa === 'PARTIAL') ? (+T.pret_manual || 0) : (+T.pret_animal || 0);
  const par = {}; cons.forEach(m => { if (m.lot_id !== '') par[m.lot_id] = (par[m.lot_id] || 0) - m.kg; });
  const pa = pretAnimal_(Object.keys(par).map(k => ({ lot: k, kg: par[k] })), L, manual, kgIn);
  if (pa.src === 'FARA_FACTURA' || pa.src === 'MANUAL') warn.push('FĂRĂ FACTURĂ: lotul consumat nu are încă factură; s-a folosit prețul ' + (pa.src === 'MANUAL' ? 'introdus manual (' + r3_(pa.pa) + ' lei/kg)' : '0') + '. Când factura este confirmată în „Recepție marfă”, costul se recalculează automat.');
  if (pa.src === 'PARTIAL') warn.push('Doar o parte din lotul consumat are factură; restul folosește prețul manual / mediu.');
  const calc = calcTr_(cuts, kgIn, pa.pa, t, cid => pretEf_(PR, T.categorie, cid, day));
  const totalOut = used.reduce((s, u) => s + u.kg, 0), noi = {};
  used.forEach(u => {
    const pc = calc.pr[u.c.id] === null || calc.pr[u.c.id] === undefined ? '' : r3_(calc.pr[u.c.id]);
    let lot = lotsOld[u.c.id] || '';
    if (lot) setLotPrice_([lot], pc === '' ? null : pc, 'TRANSARE');
    else if (u.ar.urmarire_lot !== 'NU') lot = lotNou_({ articol_id: u.ar.id, data: day, sursa_tip: 'TRANSARE', sursa_id: id, pret_kg: pc, pret_sursa: 'TRANSARE' }, A).id;
    mov_({ articol_id: +u.ar.id, lot_id: lot || '', depozit_id: u.dest, kg: u.kg, buc: 0, tip: 'TRANSARE_INTRARE', sursa_tip: 'Transari', sursa_id: id }, S, mv);
    noi[u.c.id] = lot || '';
  });
  scrie_(S, mv, me);
  const lg = [];
  used.forEach(u => { const cl = noi[u.c.id]; if (!cl) return; Object.keys(par).forEach(pl => lg.push({ copil: +cl, parinte: +pl, kg: r3_(par[pl] * u.kg / totalOut) })); });
  if (lg.length) { const s = sh_('LoturiLegaturi'), h = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0], i0 = seq_('LoturiLegaturi', lg.length); room_(s, lg.length);
    s.getRange(s.getLastRow() + 1, 1, lg.length, h.length).setValues(lg.map((g, i) => h.map(k => ({ id: i0 + i, lot_copil_id: g.copil, lot_parinte_id: g.parinte, kg_parinte: g.kg, tip: 'TRANSARE', sursa_tip: 'Transari', sursa_id: id }[k] ?? '')))); }
  upd_('Transari', id, { kg: kgIn, animale: nAn, stare: 'final', finalizat: acum_(), pret_animal: r3_(pa.pa) || T.pret_animal, pret_sursa: pa.src, pret_manual: manual || '', loturi: JSON.stringify(noi), cost_total: Math.round(calc.cost * 100) / 100 });
  return { ok: 1, pret_sursa: pa.src, pret_animal: r3_(pa.pa), avertismente: warn, loturi: noi };
}
function transareStorneaza_(q, me) {
  const id = String(q.id), T = rows_('Transari').rows.find(r => String(r.id) === id);
  if (!T) throw new Error('Înregistrarea nu există.');
  if (String(T.stare) !== 'final') throw new Error('Tranșarea nu este înregistrată în stoc.');
  const S = sc_(), out = [];
  stornare_(S, out, 'Transari', id, true);
  scrie_(S, out, me);
  const g = sh_('LoturiLegaturi'), v = g.getDataRange().getValues(), h = v[0], cs = h.indexOf('sursa_tip'), ci = h.indexOf('sursa_id');
  for (let i = v.length - 1; i >= 1; i--) if (String(v[i][cs]) === 'Transari' && String(v[i][ci]) === id) g.deleteRow(i + 1);
  upd_('Transari', id, { stare: 'draft', finalizat: '' });
  return { ok: 1 };
}
/** După ce se pune/se schimbă prețul unor loturi (din factură), recalculează costul tranșărilor care le-au consumat. */
function recalcTransariDinLoturi_(lotIds) {
  const ids = {}; rows_('LoturiLegaturi').rows.forEach(g => { if (g.sursa_tip === 'Transari' && lotIds.has(String(g.lot_parinte_id))) ids[String(g.sursa_id)] = 1; });
  Object.keys(ids).forEach(recalcTransare_);
}
function recalcTransare_(id) {
  const T = rows_('Transari').rows.find(r => String(r.id) === String(id));
  if (!T || String(T.stare) !== 'final') return;
  const L = rows_('Loturi').rows, PR = rows_('TransariPreturi').rows, par = {};
  rows_('LoturiLegaturi').rows.forEach(g => { if (g.sursa_tip === 'Transari' && String(g.sursa_id) === String(id)) par[g.lot_parinte_id] = (par[g.lot_parinte_id] || 0) + (+g.kg_parinte || 0); });
  const kgIn = +T.kg || 0, manual = +T.pret_manual || 0;
  const pa = pretAnimal_(Object.keys(par).map(k => ({ lot: k, kg: par[k] })), L, manual, kgIn);
  let t = {}, noi = {}; try { t = JSON.parse(T.taieturi || '{}'); } catch (e) {} try { noi = JSON.parse(T.loturi || '{}'); } catch (e) {}
  const cuts = rows_('TransariTaieturi').rows.filter(c => String(c.categorie) === String(T.categorie)), day = dstr_(T.data) || azi_();
  const calc = calcTr_(cuts, kgIn, pa.pa, t, cid => pretEf_(PR, T.categorie, cid, day));
  Object.keys(noi).forEach(cid => { if (noi[cid]) upd_('Loturi', noi[cid], { pret_kg: calc.pr[cid] === null || calc.pr[cid] === undefined ? '' : r3_(calc.pr[cid]), pret_sursa: 'TRANSARE' }); });
  upd_('Transari', id, { pret_animal: r3_(pa.pa) || T.pret_animal, pret_sursa: pa.src, cost_total: Math.round(kgIn * pa.pa * 100) / 100 });
}

/** Corectează kg ale loturilor de animale după factură: diferența se repartizează proporțional pe loturi (mișcare AJUSTARE legată de recepție). */
function corectareKg_(x, rid, S, L, out, A) {
  const IL = rows_('IntrariAnimaleLinii').rows, kgL = {};
  x.ids.forEach(i => { kgL[i] = IL.filter(y => String(y.lot_id) === String(i)).reduce((a, y) => a + (y.tip === 'animal' ? PARTI_.reduce((s, p) => s + (+y[p] || 0), 0) : (+y.kg || 0)), 0); });
  const tot = x.ids.reduce((a, i) => a + kgL[i], 0);
  if (tot <= 0) return;
  x.ids.forEach(i => {
    const lot = L.find(l => +l.id === +i); if (!lot) return;
    const delta = r3_(x.kgFact * kgL[i] / tot - kgL[i]); if (Math.abs(delta) < 0.005) return;
    const rows = S.r.rows.filter(r => String(r.lot_id) === String(i) && (+r.kg > EPS_ || delta > 0)).sort((a, b) => +b.kg - +a.kg), dep = rows.length ? rows[0].depozit_id : '';
    if (dep === '') throw new Error('Lotul ' + lot.cod_lot + ' nu mai are stoc în niciun depozit: corectați manual în Depozit › Mișcări.');
    const base = { articol_id: +lot.articol_id, depozit_id: +dep, lot_id: +i, tip: 'AJUSTARE', sursa_tip: 'Receptii', sursa_id: rid, obs: 'Corecție după factură (' + r3_(kgL[i]) + ' → ' + r3_(kgL[i] + delta) + ' kg)' };
    if (delta > 0) mov_(Object.assign({}, base, { kg: delta, buc: 0 }), S, out);
    else iesire_(S, L, Object.assign({}, base, { kg: -delta, buc: 0 }), true, out);
  });
}
