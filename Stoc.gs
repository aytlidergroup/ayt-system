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
    num: ['kg_per_buc', 'sarja_kg', 'valabilitate_zile', 'ordine_afisare'], fk: { categorie_id: 'CategoriiArticole' } },
  CategoriiArticole: { req: ['tip_articol', 'denumire'], en: { tip_articol: EN_TIP }, uniq: [['tip_articol', 'denumire']], num: ['ordine'] },
  Situri: { req: ['denumire'], uniq: [['denumire']] },
  Depozite: { req: ['sit_id', 'denumire', 'tip_depozit'], fk: { sit_id: 'Situri' },
    en: { tip_depozit: ['CARCASE', 'MATERII_PRIME', 'PRODUSE_FINITE', 'MIXT'], activ: EN_ACT }, uniq: [['sit_id', 'denumire']] },
  Loturi: { req: ['articol_id'], noNew: 1, fk: { articol_id: 'Articole' }, en: { activ: EN_ACT }, uniq: [['cod_lot']] },
  MiscariStoc: { ro: 1, fk: { articol_id: 'Articole', lot_id: 'Loturi', depozit_id: 'Depozite' } },
  StocCurent: { ro: 1 },
  Secvente: { ro: 1 }
};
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
    const dup = all.find(x => String(x.id) !== String(o.id) && cols.every(c => nrm_(x[c]) === nrm_(o[c])));
    if (dup) throw new Error(sheet + ': există deja o înregistrare cu ' + cols.map(c => c + ' = ' + o[c]).join(', ') + '.');
  });
  return o;
}
/** Un rând nu se șterge dacă este folosit în altă parte (se dezactivează). */
function refCheck_(sheet, row) {
  Object.keys(META).forEach(t => {
    const fk = META[t].fk || {};
    Object.keys(fk).forEach(c => {
      if (fk[c] !== sheet) return;
      if (rows_(t).rows.some(x => String(x[c]) === String(row.id)))
        throw new Error('Nu se poate șterge: este folosit în ' + t + '. Treceți-l pe „Inactiv”.');
    });
  });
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
  if (rk > EPS_ || rb > EPS_) {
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
  s.getRange(s.getLastRow() + 1, 1, 1, 10).setValues([[id, cod, o.articol_id, d, dp, de, o.lot_furnizor || '', o.sursa_tip || '', o.sursa_id === undefined ? '' : o.sursa_id, 'Activ']]);
  return { id, cod_lot: cod, data_expirare: de };
}
function depImpl_(cheie) {
  const S = rows_('Setari').rows.find(x => x.cheie === cheie), D = rows_('Depozite').rows.filter(d => String(d.activ) !== 'Inactiv');
  const id = S && String(S.valoare) !== '' ? Number(S.valoare) : 0;
  if (id && D.some(d => +d.id === id)) return id;
  const pf = D.find(d => String(d.tip_depozit) === 'PRODUSE_FINITE');
  return pf ? +pf.id : (D[0] ? +D[0].id : 0);
}
function stornare_(S, out, sursa_tip, sursa_id) {
  const ms = sh_('MiscariStoc'), v = ms.getDataRange().getValues(), h = v[0], c = k => h.indexOf(k), orig = [];
  for (let i = 1; i < v.length; i++)
    if (String(v[i][c('sursa_tip')]) === sursa_tip && String(v[i][c('sursa_id')]) === String(sursa_id) && String(v[i][c('stornat_de')]) === '' && String(v[i][c('observatii')]).indexOf('STORNARE') !== 0) orig.push({ row: i + 1, m: v[i] });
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
  seedCore_();
  oglinda_('Produse', rows_('Produse').rows);
  oglinda_('MateriiPrime', rows_('MateriiPrime').rows);
  const A = rows_('Articole').rows, k = {}; A.forEach(a => k[a.tip_articol] = (k[a.tip_articol] || 0) + 1);
  Logger.log('Articole: %s | pe tipuri: %s', A.length, JSON.stringify(k));
  Logger.log('PAS URMĂTOR: în aplicație, Admin › Articole — verificați tipul fiecărui articol (ANIMAL, TAIETURA…) și „mod_receptie” pentru animale.');
  return { articole: A.length, tipuri: k };
}
function seedCore_() {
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
  const scrie = () => { if (!wr('MiscariStoc')) throw new Error('Nu aveți permisiunea'); };
  switch (q.action) {
    case 'stocSumar': return sumar_();
    case 'stocMiscari': return miscariList_(q);
    case 'lotTrace': return trace_(q);
    case 'stocIntrare': scrie(); return lock_(() => intrareManual_(q, me));
    case 'stocIesire': scrie(); return lock_(() => iesireManual_(q, me));
    case 'stocTransfer': scrie(); return lock_(() => transfer_(q, me));
    case 'stocAjustare': scrie(); return lock_(() => ajustare_(q, me));
    case 'stocRecalcul': if (me.rol !== 'admin') throw new Error('Nu aveți permisiunea'); return lock_(recalcul_);
  }
  throw new Error('Operațiune invalidă');
}
function sumar_() {
  const A = rows_('Articole').rows, D = rows_('Depozite').rows, SI = rows_('Situri').rows, L = rows_('Loturi').rows, S = rows_('StocCurent').rows;
  return {
    articole: A, depozite: D, situri: SI,
    loturi: L.map(l => Object.assign({}, l, { data_creare: dstr_(l.data_creare), data_productie: dstr_(l.data_productie), data_expirare: dstr_(l.data_expirare) })),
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
