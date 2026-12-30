-- =====================================================================
--  AYT HALAL MEAT — MODEL DE DATE (MySQL 8, InnoDB, utf8mb4)
--  Aceleași nume de tabele și coloane se folosesc și în Google Sheets (faza de tranziție),
--  ca migrarea să fie 1:1: fiecare foaie = un tabel, fiecare antet = o coloană.
--
--  REGULI (valabile în tot sistemul)
--   1. Orice legătură între tabele se face prin ID numeric (niciodată prin nume sau text).
--   2. Un „lucru” (materie primă, animal, tăietură, semiprodus, produs finit, ambalaj) există O SINGURĂ DATĂ în `articole`.
--   3. Nimic nu se șterge dacă este folosit: se dezactivează (activ = 0).
--   4. Date: AAAA-LL-ZZ; data+ora: AAAA-LL-ZZ HH:MM:SS (Europe/Bucharest). Cantități: punct zecimal, 3 zecimale.
--   5. Valori logice: 1 / 0 (nu „TRUE”). Liste fixe: coduri MAJUSCULE fără diacritice (ENUM).
--   6. Unitatea nu mai este text („doner 20”, „burger 130 buc”), ci coloane: um, dimensiune_kg, gramaj_g.
-- =====================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- 1. ACCES, MENIU, SETĂRI
-- ---------------------------------------------------------------------
CREATE TABLE utilizatori (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  utilizator    VARCHAR(60)  NOT NULL UNIQUE,
  parola_hash   VARCHAR(255) NOT NULL,                       -- niciodată parola în clar
  rol           ENUM('ADMIN','UTILIZATOR') NOT NULL DEFAULT 'UTILIZATOR',
  activ         TINYINT(1)   NOT NULL DEFAULT 1,
  creat_la      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE meniu_sectiuni (                              -- cele 7 secțiuni; ordinea se schimbă din Admin (⠿)
  cod       VARCHAR(30)  PRIMARY KEY,
  titlu     VARCHAR(60)  NOT NULL,
  ordine    INT          NOT NULL DEFAULT 0,
  activ     TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE meniu_pagini (                                -- o pagină poate fi mutată în altă secțiune
  cod            VARCHAR(40) PRIMARY KEY,
  sectiune_cod   VARCHAR(30) NOT NULL,
  titlu          VARCHAR(80) NOT NULL,
  ordine         INT         NOT NULL DEFAULT 0,
  doar_admin     TINYINT(1)  NOT NULL DEFAULT 0,
  activ          TINYINT(1)  NOT NULL DEFAULT 1,
  FOREIGN KEY (sectiune_cod) REFERENCES meniu_sectiuni(cod)
) ENGINE=InnoDB;

CREATE TABLE drepturi_utilizator (                         -- înlocuiește lista „pagini/scriere” din Utilizatori
  utilizator_id  BIGINT UNSIGNED NOT NULL,
  pagina_cod     VARCHAR(40)     NOT NULL,
  nivel          ENUM('VEDE','MODIFICA') NOT NULL,
  PRIMARY KEY (utilizator_id, pagina_cod),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id),
  FOREIGN KEY (pagina_cod)    REFERENCES meniu_pagini(cod)
) ENGINE=InnoDB;

CREATE TABLE setari (cheie VARCHAR(60) PRIMARY KEY, valoare VARCHAR(255) NOT NULL) ENGINE=InnoDB;   -- plan_min, plan_max ...

CREATE TABLE jurnal_modificari (                           -- cine, când, ce a schimbat (urmărire și anulare erori)
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  data_ora     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  utilizator_id BIGINT UNSIGNED NULL,
  tabel        VARCHAR(60) NOT NULL,
  rand_id      BIGINT UNSIGNED NULL,
  actiune      ENUM('ADAUGARE','MODIFICARE','STERGERE') NOT NULL,
  valori_vechi JSON NULL,
  valori_noi   JSON NULL,
  KEY ix_jurnal_tabel (tabel, rand_id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. PARTENERI
-- ---------------------------------------------------------------------
CREATE TABLE clienti (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  denumire      VARCHAR(160) NOT NULL UNIQUE,
  cif           VARCHAR(30)  NULL,
  email_portal  VARCHAR(190) NULL,
  activ         TINYINT(1)   NOT NULL DEFAULT 1,
  creat_la      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE locatii_client (                              -- foaia LOCATION: punctele de livrare ale unui client
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_id     BIGINT UNSIGNED NOT NULL,
  numar_loc     INT          NULL,                           -- „A Number” din foaia veche
  denumire      VARCHAR(160) NOT NULL,
  adresa        VARCHAR(255) NULL,
  adresa_harta  VARCHAR(255) NULL,
  latitudine    DECIMAL(10,7) NULL,
  longitudine   DECIMAL(10,7) NULL,
  regiune       VARCHAR(80)  NULL,
  oras          VARCHAR(80)  NULL,
  detalii       VARCHAR(500) NULL,
  foto_url      VARCHAR(500) NULL,
  activ         TINYINT(1)   NOT NULL DEFAULT 1,
  KEY ix_loc_client (client_id),
  FOREIGN KEY (client_id) REFERENCES clienti(id)
) ENGINE=InnoDB;

CREATE TABLE conturi_portal (                              -- PO_Conturi + PO_Acces (parole doar ca hash)
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_id   BIGINT UNSIGNED NOT NULL,
  utilizator  VARCHAR(190) NOT NULL UNIQUE,                  -- e-mail sau cod (C0001)
  salt        VARCHAR(80)  NULL,
  parola_hash VARCHAR(255) NOT NULL,
  FOREIGN KEY (client_id) REFERENCES clienti(id)
) ENGINE=InnoDB;

CREATE TABLE furnizori (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  denumire       VARCHAR(160) NOT NULL UNIQUE,
  cif            VARCHAR(30)  NULL,
  aduce_animale  TINYINT(1)   NOT NULL DEFAULT 0,            -- coloana „carcas” (D) din foaia Furnizori
  activ          TINYINT(1)   NOT NULL DEFAULT 1,
  creat_la       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_furn_cif (cif)
) ENGINE=InnoDB;

CREATE TABLE furnizori_alias (                             -- alte nume sub care apare furnizorul pe facturi
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  furnizor_id  BIGINT UNSIGNED NOT NULL,
  alias        VARCHAR(160) NOT NULL,
  UNIQUE KEY uq_alias (furnizor_id, alias),
  FOREIGN KEY (furnizor_id) REFERENCES furnizori(id)
) ENGINE=InnoDB;

CREATE TABLE soferi (
  id      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume    VARCHAR(100) NOT NULL UNIQUE,
  activ   TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;
-- „null” din sistemul vechi nu mai este un șofer: comanda fără șofer are sofer_id NULL,
-- iar ridicarea de către client are mod_livrare = 'RIDICARE' (două lucruri diferite).

-- ---------------------------------------------------------------------
-- 3. ARTICOLE (UN SINGUR CATALOG PENTRU TOT SISTEMUL)
-- ---------------------------------------------------------------------
CREATE TABLE categorii_articole (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tip_articol  ENUM('MATERIE_PRIMA','ANIMAL','TAIETURA','SEMIPRODUS','PRODUS_FINIT','AMBALAJ') NOT NULL,
  denumire     VARCHAR(80) NOT NULL,
  ordine       INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_categorie (tip_articol, denumire)
) ENGINE=InnoDB;

CREATE TABLE articole (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cod             VARCHAR(20)  NOT NULL UNIQUE,              -- produs finit = codul din cod de bare (ex. 00360); restul: MP-0001, AN-001, TZ-001, SP-001, AM-001
  denumire        VARCHAR(160) NOT NULL,
  tip_articol     ENUM('MATERIE_PRIMA','ANIMAL','TAIETURA','SEMIPRODUS','PRODUS_FINIT','AMBALAJ') NOT NULL,
  categorie_id    BIGINT UNSIGNED NULL,
  um_baza         ENUM('KG','BUC') NOT NULL DEFAULT 'KG',    -- în ce se ține stocul
  kg_per_buc      DECIMAL(8,3) NULL,                         -- greutate medie / cutie (fostul „kg_unitate”)
  mod_receptie    ENUM('STANDARD','ANIMAL_4_PARTI','ANIMAL_BUCATI') NOT NULL DEFAULT 'STANDARD',
                                                             -- ANIMAL_4_PARTI: Manzat/Superioara/Vita (2 pulpa + 2 piept); ANIMAL_BUCATI: Oaie/Oaie slab/Miel (nr + kg)
  tip_vanzare     ENUM('CUTIE','KG','DONER','BURGER') NULL,  -- doar pentru produse finite (fostul „tip”)
  sarja_kg        DECIMAL(10,3) NULL,                        -- mărimea șarjei (semiprodus)
  valabilitate_zile INT NULL,                                -- data expirării = data producției + valabilitate (dacă se completează)
  urmarire_lot    TINYINT(1)   NOT NULL DEFAULT 1,           -- se ține lot + dată de expirare
  ordine_afisare  INT NOT NULL DEFAULT 0,                    -- fosta coloană „ordine” (Stoc / Plan)
  activ           TINYINT(1)   NOT NULL DEFAULT 1,
  creat_la        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_art_tip (tip_articol, activ),
  FOREIGN KEY (categorie_id) REFERENCES categorii_articole(id)
) ENGINE=InnoDB;

CREATE TABLE articole_furnizor (                           -- „cum se numește la furnizor” → articolul nostru (potrivire sigură pe facturi)
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  furnizor_id         BIGINT UNSIGNED NOT NULL,
  articol_id          BIGINT UNSIGNED NOT NULL,
  denumire_furnizor   VARCHAR(190) NOT NULL,
  UNIQUE KEY uq_art_furn (furnizor_id, denumire_furnizor),
  FOREIGN KEY (furnizor_id) REFERENCES furnizori(id),
  FOREIGN KEY (articol_id)  REFERENCES articole(id)
) ENGINE=InnoDB;

CREATE TABLE preturi_articole (                            -- cost / preț de achiziție pe kg, cu istoric (fostul „pret_kg”)
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  articol_id   BIGINT UNSIGNED NOT NULL,
  pret_kg      DECIMAL(12,4) NOT NULL,
  valabil_de_la DATE NOT NULL,
  UNIQUE KEY uq_pret_art (articol_id, valabil_de_la),
  FOREIGN KEY (articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;

CREATE TABLE dimensiuni_doner (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, dimensiune_kg DECIMAL(8,3) NOT NULL UNIQUE, min_kg DECIMAL(8,3) NOT NULL, max_kg DECIMAL(8,3) NOT NULL) ENGINE=InnoDB;
CREATE TABLE gramaje_burger (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, gramaj_g INT NOT NULL UNIQUE) ENGINE=InnoDB;

CREATE TABLE produse_client (                              -- ce poate comanda un client și la ce preț (fostul ProduseClient)
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_id   BIGINT UNSIGNED NOT NULL,
  articol_id  BIGINT UNSIGNED NOT NULL,
  pret        DECIMAL(12,4) NULL,
  activ       TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_prod_client (client_id, articol_id),
  FOREIGN KEY (client_id)  REFERENCES clienti(id),
  FOREIGN KEY (articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;

-- Rețete: un singur model pentru produse finite ȘI semiprocesate (ingredientul poate fi la rândul lui semiprodus)
CREATE TABLE retete (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  articol_id  BIGINT UNSIGNED NOT NULL,                      -- ce se obține
  versiune    INT NOT NULL DEFAULT 1,
  sarja_kg    DECIMAL(10,3) NULL,
  activ       TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_reteta (articol_id, versiune),
  FOREIGN KEY (articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;
CREATE TABLE retete_linii (
  id                    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reteta_id             BIGINT UNSIGNED NOT NULL,
  ingredient_articol_id BIGINT UNSIGNED NOT NULL,
  procent               DECIMAL(8,4) NOT NULL,
  UNIQUE KEY uq_reteta_ing (reteta_id, ingredient_articol_id),
  FOREIGN KEY (reteta_id) REFERENCES retete(id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. LOCAȚII DE STOC, LOTURI, MIȘCĂRI (PREGĂTIT PENTRU GESTIUNE)
-- ---------------------------------------------------------------------
CREATE TABLE situri (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, denumire VARCHAR(100) NOT NULL UNIQUE, adresa VARCHAR(255) NULL) ENGINE=InnoDB;   -- cele 3 locații
CREATE TABLE depozite (                                    -- cele 5 depozite
  id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sit_id    BIGINT UNSIGNED NOT NULL,
  denumire  VARCHAR(100) NOT NULL,
  tip_depozit ENUM('CARCASE','MATERII_PRIME','PRODUSE_FINITE','MIXT') NOT NULL DEFAULT 'MIXT',   -- în Sheets: coloana tip_depozit
  activ     TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_depozit (sit_id, denumire),
  FOREIGN KEY (sit_id) REFERENCES situri(id)
) ENGINE=InnoDB;

CREATE TABLE loturi (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  articol_id      BIGINT UNSIGNED NOT NULL,
  cod_lot         VARCHAR(60) NOT NULL,
  data_productie  DATE NULL,
  data_expirare   DATE NULL,
  furnizor_id     BIGINT UNSIGNED NULL,
  sursa_tip       ENUM('RECEPTIE','PRODUCTIE','TRANSARE','AJUSTARE') NOT NULL,
  sursa_id        BIGINT UNSIGNED NULL,
  pret_kg         DECIMAL(14,4) NULL,                        -- cost / preț pe kg al lotului (din factură sau calculat la tranșare)
  pret_sursa      ENUM('FACTURA','TRANSARE','MANUAL','PRODUCTIE') NULL,
  creat_la        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_lot (articol_id, cod_lot, furnizor_id),
  KEY ix_lot_exp (data_expirare),
  FOREIGN KEY (articol_id)  REFERENCES articole(id),
  FOREIGN KEY (furnizor_id) REFERENCES furnizori(id)
) ENGINE=InnoDB;

CREATE TABLE loturi_legaturi (                              -- urmărire lot: din ce loturi s-a obținut un lot (tranșare, producție)
  id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lot_copil_id     BIGINT UNSIGNED NOT NULL,
  lot_parinte_id   BIGINT UNSIGNED NOT NULL,
  kg_parinte       DECIMAL(14,3) NOT NULL,                   -- kg din lotul părinte atribuite lotului copil
  tip              ENUM('TRANSARE','PRODUCTIE','TRANSFER_SCHIMBARE') NOT NULL,
  sursa_tip        VARCHAR(30) NOT NULL,
  sursa_id         VARCHAR(60) NOT NULL,
  KEY ix_leg_copil (lot_copil_id), KEY ix_leg_parinte (lot_parinte_id),
  FOREIGN KEY (lot_copil_id)   REFERENCES loturi(id),
  FOREIGN KEY (lot_parinte_id) REFERENCES loturi(id)
) ENGINE=InnoDB;

CREATE TABLE miscari_stoc (                                -- JURNALUL STOCULUI: intrare = +, ieșire = −; stocul = suma mișcărilor
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  data_ora       DATETIME NOT NULL,
  articol_id     BIGINT UNSIGNED NOT NULL,
  lot_id         BIGINT UNSIGNED NULL,
  depozit_id     BIGINT UNSIGNED NULL,
  tip_miscare    ENUM('RECEPTIE','PRODUCTIE_INTRARE','CONSUM_PRODUCTIE','TRANSARE_INTRARE','TRANSARE_IESIRE',
                      'VANZARE_IESIRE','TRANSFER','AJUSTARE','INTRARE_MANUALA','IESIRE_MANUALA','INVENTAR') NOT NULL,
  cantitate_kg   DECIMAL(14,3) NOT NULL,                     -- cu semn
  cantitate_buc  DECIMAL(12,3) NULL,                         -- cu semn (animale, cutii)
  sursa_tip      VARCHAR(30) NOT NULL,                       -- 'receptii', 'scanari', 'transari', 'productie'...
  sursa_id       BIGINT UNSIGNED NOT NULL,                   -- rândul care a generat mișcarea
  transfer_id    BIGINT UNSIGNED NULL,                       -- leagă cele 2 rânduri ale unui transfer între depozite
  utilizator_id  BIGINT UNSIGNED NULL,
  observatii     VARCHAR(255) NULL,
  stornat_de     BIGINT UNSIGNED NULL,                       -- id-ul mișcării care a stornat-o (jurnalul nu se modifică, se corectează prin STORNARE)
  KEY ix_stoc_art (articol_id, depozit_id, lot_id),
  KEY ix_stoc_sursa (sursa_tip, sursa_id),
  FOREIGN KEY (articol_id)    REFERENCES articole(id),
  FOREIGN KEY (lot_id)        REFERENCES loturi(id),
  FOREIGN KEY (depozit_id)    REFERENCES depozite(id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id)
) ENGINE=InnoDB;

CREATE TABLE stoc_curent (                                 -- stoc instantaneu, actualizat la fiecare mișcare (în Sheets: foaia StocCurent)
  articol_id  BIGINT UNSIGNED NOT NULL,
  lot_id      BIGINT UNSIGNED NULL,
  depozit_id  BIGINT UNSIGNED NULL,
  kg          DECIMAL(14,3) NOT NULL DEFAULT 0,
  buc         DECIMAL(12,3) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_stoc (articol_id, lot_id, depozit_id),
  FOREIGN KEY (articol_id) REFERENCES articole(id),
  FOREIGN KEY (lot_id)     REFERENCES loturi(id),
  FOREIGN KEY (depozit_id) REFERENCES depozite(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. APROVIZIONARE ȘI RECEPȚIE
-- ---------------------------------------------------------------------
CREATE TABLE comenzi_furnizor (                            -- „Comenzi materii prime”: un furnizor, o săptămână
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  furnizor_id     BIGINT UNSIGNED NOT NULL,
  saptamana_start DATE NOT NULL,                             -- luni
  observatii      VARCHAR(500) NULL,
  UNIQUE KEY uq_cmd_furn (furnizor_id, saptamana_start),
  FOREIGN KEY (furnizor_id) REFERENCES furnizori(id)
) ENGINE=InnoDB;
CREATE TABLE comenzi_furnizor_linii (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  comanda_id  BIGINT UNSIGNED NOT NULL,
  articol_id  BIGINT UNSIGNED NOT NULL,                      -- pentru furnizori de animale: articole de tip ANIMAL (în BUC)
  um          ENUM('KG','BUC') NOT NULL,
  kg_per_buc  DECIMAL(8,3) NULL,                             -- conversie când factura este în kg dar se comandă în buc
  observatii  VARCHAR(255) NULL,
  UNIQUE KEY uq_cmd_linie (comanda_id, articol_id),
  FOREIGN KEY (comanda_id) REFERENCES comenzi_furnizor(id) ON DELETE CASCADE,
  FOREIGN KEY (articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;
CREATE TABLE comenzi_furnizor_zile (                       -- cantitatea pe zi (luni…duminică)
  linie_id      BIGINT UNSIGNED NOT NULL,
  data_livrare  DATE NOT NULL,
  cantitate     DECIMAL(12,3) NOT NULL,
  PRIMARY KEY (linie_id, data_livrare),
  FOREIGN KEY (linie_id) REFERENCES comenzi_furnizor_linii(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE facturi_furnizor (                            -- documentul (scanat cu OCR)
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  furnizor_id   BIGINT UNSIGNED NOT NULL,
  nr_factura    VARCHAR(60) NOT NULL,
  data_factura  DATE NOT NULL,
  scadent_la    DATE NULL,
  moneda        CHAR(3) NOT NULL DEFAULT 'RON',
  total_factura DECIMAL(14,2) NULL,
  utilizator_id BIGINT UNSIGNED NULL,
  creat_la      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_factura_furn (furnizor_id, nr_factura),    -- aceeași factură nu se poate introduce de două ori
  FOREIGN KEY (furnizor_id)   REFERENCES furnizori(id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id)
) ENGINE=InnoDB;
CREATE TABLE facturi_furnizor_linii (
  id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  factura_id       BIGINT UNSIGNED NOT NULL,
  nr_crt           INT NOT NULL,
  articol_id       BIGINT UNSIGNED NULL,                     -- se completează la confirmare (din articole_furnizor sau alegere manuală)
  denumire_factura VARCHAR(255) NOT NULL,                    -- textul exact de pe factură, păstrat
  um_factura       VARCHAR(20) NULL,
  cantitate        DECIMAL(14,3) NOT NULL,
  pret             DECIMAL(14,4) NULL,
  valoare          DECIMAL(14,2) NULL,
  tva              DECIMAL(6,2) NULL,
  cod_lot          VARCHAR(60) NULL,
  data_productie   DATE NULL,
  data_expirare    DATE NULL,
  UNIQUE KEY uq_factura_linie (factura_id, nr_crt),
  FOREIGN KEY (factura_id) REFERENCES facturi_furnizor(id) ON DELETE CASCADE,
  FOREIGN KEY (articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;

CREATE TABLE receptii (                                    -- recepția fizică a mărfii (NIR); independentă de factură
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  furnizor_id     BIGINT UNSIGNED NOT NULL,
  data_receptie   DATE NOT NULL,
  depozit_id      BIGINT UNSIGNED NULL,
  tip_receptie    ENUM('MATERII','ANIMALE') NOT NULL,
  factura_id      BIGINT UNSIGNED NULL,                      -- factura asociată (poate sosi mai târziu)
  nr_factura_ref  VARCHAR(60) NULL,
  stare           ENUM('PROVIZORIU','FINAL') NOT NULL DEFAULT 'PROVIZORIU',
  observatii      VARCHAR(500) NULL,
  utilizator_id   BIGINT UNSIGNED NULL,
  creat_la        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finalizat_la    DATETIME NULL,
  KEY ix_rec_data (data_receptie, furnizor_id),
  FOREIGN KEY (furnizor_id)   REFERENCES furnizori(id),
  FOREIGN KEY (depozit_id)    REFERENCES depozite(id),
  FOREIGN KEY (factura_id)    REFERENCES facturi_furnizor(id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id)
) ENGINE=InnoDB;
CREATE TABLE receptii_linii (                              -- materii prime, tăieturi gata făcute, oi/miei la bucată
  id                        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  receptie_id               BIGINT UNSIGNED NOT NULL,
  articol_id                BIGINT UNSIGNED NOT NULL,
  lot_id                    BIGINT UNSIGNED NULL,
  cantitate_buc             DECIMAL(12,3) NULL,
  cantitate_kg              DECIMAL(14,3) NOT NULL,
  observatii                VARCHAR(255) NULL,
  comanda_furnizor_linie_id BIGINT UNSIGNED NULL,
  factura_linie_id          BIGINT UNSIGNED NULL,
  FOREIGN KEY (receptie_id) REFERENCES receptii(id) ON DELETE CASCADE,
  FOREIGN KEY (articol_id)  REFERENCES articole(id),
  FOREIGN KEY (lot_id)      REFERENCES loturi(id),
  FOREIGN KEY (comanda_furnizor_linie_id) REFERENCES comenzi_furnizor_linii(id),
  FOREIGN KEY (factura_linie_id)          REFERENCES facturi_furnizor_linii(id)
) ENGINE=InnoDB;
CREATE TABLE receptii_animale (                            -- un animal (Manzat / Superioara / Vita) = 4 părți
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  receptie_id    BIGINT UNSIGNED NOT NULL,
  data_receptie  DATE NOT NULL,                              -- copiat din recepție ca să se poată impune unicitatea codului pe zi
  articol_id     BIGINT UNSIGNED NOT NULL,                   -- tipul animalului (articol de tip ANIMAL)
  cod_animal     VARCHAR(4) NOT NULL,                        -- A, B, C… continuă pe toată ziua, separat pentru fiecare tip
  lot_id         BIGINT UNSIGNED NULL,
  UNIQUE KEY uq_cod_animal_zi (data_receptie, articol_id, cod_animal),
  FOREIGN KEY (receptie_id) REFERENCES receptii(id) ON DELETE CASCADE,
  FOREIGN KEY (articol_id)  REFERENCES articole(id),
  FOREIGN KEY (lot_id)      REFERENCES loturi(id)
) ENGINE=InnoDB;
CREATE TABLE receptii_animale_parti (                      -- A1 pulpa, A2 piept, A3 pulpa, A4 piept; 4 părți = 1 animal, 2 = 0,5, 1 = 0,25
  animal_id   BIGINT UNSIGNED NOT NULL,
  nr_parte    TINYINT UNSIGNED NOT NULL,                     -- 1..4
  tip_parte   ENUM('PULPA','PIEPT') NOT NULL,
  kg          DECIMAL(10,3) NOT NULL,
  PRIMARY KEY (animal_id, nr_parte),
  CHECK (nr_parte BETWEEN 1 AND 4),
  FOREIGN KEY (animal_id) REFERENCES receptii_animale(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. TRANȘARE
-- ---------------------------------------------------------------------
CREATE TABLE taieturi_animal (                             -- ce tăieturi se obțin din fiecare animal (fostul TransariTaieturi)
  animal_articol_id   BIGINT UNSIGNED NOT NULL,
  taietura_articol_id BIGINT UNSIGNED NOT NULL,
  ordine              INT NOT NULL DEFAULT 0,
  PRIMARY KEY (animal_articol_id, taietura_articol_id),
  FOREIGN KEY (animal_articol_id)   REFERENCES articole(id),
  FOREIGN KEY (taietura_articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;
CREATE TABLE preturi_taieturi (                            -- fostul TransariPreturi
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  animal_articol_id   BIGINT UNSIGNED NOT NULL,
  taietura_articol_id BIGINT UNSIGNED NOT NULL,
  pret_kg             DECIMAL(12,4) NOT NULL,
  valabil_de_la       DATE NOT NULL,
  UNIQUE KEY uq_pret_taietura (animal_articol_id, taietura_articol_id, valabil_de_la),
  FOREIGN KEY (animal_articol_id)   REFERENCES articole(id),
  FOREIGN KEY (taietura_articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;
CREATE TABLE transari (                                    -- o tranșare: animale (nr + kg) → tăieturi (kg)
  id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  data_transare    DATE NOT NULL,
  animal_articol_id BIGINT UNSIGNED NOT NULL,
  nr_animale       DECIMAL(8,2) NOT NULL,
  kg_intrare       DECIMAL(12,3) NOT NULL,
  pret_animal      DECIMAL(12,4) NULL,
  depozit_id       BIGINT UNSIGNED NULL,
  lot_id           BIGINT UNSIGNED NULL,                     -- lotul de animale consumat
  formule          JSON NULL,
  utilizator_id    BIGINT UNSIGNED NULL,
  creat_la         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_transari_data (data_transare),
  FOREIGN KEY (animal_articol_id) REFERENCES articole(id),
  FOREIGN KEY (depozit_id)  REFERENCES depozite(id),
  FOREIGN KEY (lot_id)      REFERENCES loturi(id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id)
) ENGINE=InnoDB;
CREATE TABLE transari_linii (
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  transare_id         BIGINT UNSIGNED NOT NULL,
  taietura_articol_id BIGINT UNSIGNED NOT NULL,
  kg                  DECIMAL(12,3) NOT NULL,
  lot_id              BIGINT UNSIGNED NULL,                  -- lotul nou al tăieturii
  UNIQUE KEY uq_transare_taietura (transare_id, taietura_articol_id),
  FOREIGN KEY (transare_id) REFERENCES transari(id) ON DELETE CASCADE,
  FOREIGN KEY (taietura_articol_id) REFERENCES articole(id),
  FOREIGN KEY (lot_id) REFERENCES loturi(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. PRODUCȚIE
-- ---------------------------------------------------------------------
CREATE TABLE plan_productie (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  saptamana_start DATE NOT NULL,
  articol_id      BIGINT UNSIGNED NOT NULL,
  dimensiune_kg   DECIMAL(8,3) NULL,                         -- doner: 5, 10, 15 … 100
  cantitate_buc   INT NOT NULL,
  UNIQUE KEY uq_plan (saptamana_start, articol_id, dimensiune_kg),
  FOREIGN KEY (articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. VÂNZĂRI, LIVRARE, SCANARE
-- ---------------------------------------------------------------------
CREATE TABLE comenzi_client (                              -- antet: un client, o zi de livrare
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_id     BIGINT UNSIGNED NOT NULL,
  locatie_id    BIGINT UNSIGNED NULL,                        -- punctul de livrare
  data_livrare  DATE NOT NULL,
  mod_livrare   ENUM('LIVRARE','RIDICARE') NOT NULL DEFAULT 'LIVRARE',
  sofer_id      BIGINT UNSIGNED NULL,                        -- NULL = încă nealocată; alegerea șoferului BLOCHEAZĂ comanda pentru client
  status        ENUM('NOUA','PRELUATA','INCARCATA','LIVRATA','ANULATA') NOT NULL DEFAULT 'NOUA',
  sursa         ENUM('INTERN','PORTAL') NOT NULL DEFAULT 'INTERN',
  ref_portal    VARCHAR(40) NULL UNIQUE,                     -- numărul comenzii din portal
  observatii    VARCHAR(500) NULL,
  utilizator_id BIGINT UNSIGNED NULL,
  creat_la      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_cmd_zi (data_livrare, sofer_id),
  KEY ix_cmd_client (client_id, data_livrare),
  FOREIGN KEY (client_id)  REFERENCES clienti(id),
  FOREIGN KEY (locatie_id) REFERENCES locatii_client(id),
  FOREIGN KEY (sofer_id)   REFERENCES soferi(id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id)
) ENGINE=InnoDB;
CREATE TABLE comenzi_client_linii (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  comanda_id     BIGINT UNSIGNED NOT NULL,
  articol_id     BIGINT UNSIGNED NOT NULL,
  um             ENUM('KG','BUC') NOT NULL,
  cantitate      DECIMAL(12,3) NOT NULL,
  dimensiune_kg  DECIMAL(8,3) NULL,                          -- doner: „doner 20” → 20
  gramaj_g       INT NULL,                                   -- burger: „burger 130 buc” → 130
  pret_unitar    DECIMAL(12,4) NULL,
  FOREIGN KEY (comanda_id) REFERENCES comenzi_client(id) ON DELETE CASCADE,
  FOREIGN KEY (articol_id) REFERENCES articole(id)
) ENGINE=InnoDB;

CREATE TABLE facturi_client (                              -- factura emisă (numărul vine din programul de facturare)
  id                 BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nr_factura_extern  VARCHAR(60) NOT NULL,
  client_id          BIGINT UNSIGNED NOT NULL,
  data_factura       DATE NOT NULL,
  sofer_id           BIGINT UNSIGNED NULL,
  creat_la           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_factura_client (nr_factura_extern),
  FOREIGN KEY (client_id) REFERENCES clienti(id),
  FOREIGN KEY (sofer_id)  REFERENCES soferi(id)
) ENGINE=InnoDB;

CREATE TABLE scanari (                                     -- fostul Scanari: intrare în producție și ieșire la vânzare
  id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  data_ora         DATETIME NOT NULL,
  tip_scanare      ENUM('INTRARE_PRODUCTIE','IESIRE_VANZARE') NOT NULL,
  cod_bare         CHAR(13) NOT NULL,
  articol_id       BIGINT UNSIGNED NOT NULL,
  kg               DECIMAL(10,3) NOT NULL,
  lot_id           BIGINT UNSIGNED NULL,
  depozit_id       BIGINT UNSIGNED NULL,
  client_id        BIGINT UNSIGNED NULL,
  sofer_id         BIGINT UNSIGNED NULL,
  comanda_id       BIGINT UNSIGNED NULL,
  factura_client_id BIGINT UNSIGNED NULL,
  utilizator_id    BIGINT UNSIGNED NULL,
  linie            INT NULL,
  KEY ix_scan_zi (data_ora, tip_scanare),
  KEY ix_scan_client (client_id, data_ora),
  KEY ix_scan_cod (cod_bare),
  FOREIGN KEY (articol_id) REFERENCES articole(id),
  FOREIGN KEY (lot_id)     REFERENCES loturi(id),
  FOREIGN KEY (depozit_id) REFERENCES depozite(id),
  FOREIGN KEY (client_id)  REFERENCES clienti(id),
  FOREIGN KEY (sofer_id)   REFERENCES soferi(id),
  FOREIGN KEY (comanda_id) REFERENCES comenzi_client(id),
  FOREIGN KEY (factura_client_id) REFERENCES facturi_client(id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori(id)
) ENGINE=InnoDB;

CREATE TABLE curse (                                       -- cursa unui șofer într-o zi
  id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  data      DATE NOT NULL,
  sofer_id  BIGINT UNSIGNED NOT NULL,
  UNIQUE KEY uq_cursa (data, sofer_id),
  FOREIGN KEY (sofer_id) REFERENCES soferi(id)
) ENGINE=InnoDB;
CREATE TABLE curse_opriri (                                -- opririle cursei, în ordinea parcursului (fostele Livrari + OrdineCurse)
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cursa_id      BIGINT UNSIGNED NOT NULL,
  client_id     BIGINT UNSIGNED NOT NULL,
  locatie_id    BIGINT UNSIGNED NULL,
  comanda_id    BIGINT UNSIGNED NULL,
  ordine        INT NOT NULL DEFAULT 0,
  status        ENUM('IN_ASTEPTARE','LIVRAT') NOT NULL DEFAULT 'IN_ASTEPTARE',
  ora_livrare   TIME NULL,
  utilizator_id BIGINT UNSIGNED NULL,
  UNIQUE KEY uq_oprire (cursa_id, client_id),
  FOREIGN KEY (cursa_id)   REFERENCES curse(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id)  REFERENCES clienti(id),
  FOREIGN KEY (locatie_id) REFERENCES locatii_client(id),
  FOREIGN KEY (comanda_id) REFERENCES comenzi_client(id)
) ENGINE=InnoDB;
CREATE TABLE mesaje_curse (                                -- fostul Chat (zilnic)
  id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  data_ora  DATETIME NOT NULL,
  expeditor VARCHAR(60) NOT NULL,
  mesaj     VARCHAR(1000) NOT NULL
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 9. VEDERI (rapoarte fără a duplica date)
-- ---------------------------------------------------------------------
-- Cantități primite pe recepție (animalele se numără: 4 părți = 1, 2 = 0,5, 1 = 0,25)
CREATE OR REPLACE VIEW v_receptii_cantitati AS
  SELECT r.id AS receptie_id, r.data_receptie, r.furnizor_id, r.stare, l.articol_id,
         COALESCE(l.cantitate_buc, 0) AS buc, l.cantitate_kg AS kg
    FROM receptii r JOIN receptii_linii l ON l.receptie_id = r.id
  UNION ALL
  SELECT r.id, r.data_receptie, r.furnizor_id, r.stare, a.articol_id,
         COUNT(p.nr_parte) / 4, COALESCE(SUM(p.kg), 0)
    FROM receptii r
    JOIN receptii_animale a ON a.receptie_id = r.id
    LEFT JOIN receptii_animale_parti p ON p.animal_id = a.id
   GROUP BY r.id, r.data_receptie, r.furnizor_id, r.stare, a.id, a.articol_id;

-- Stoc curent pe articol / lot / depozit
CREATE OR REPLACE VIEW v_stoc_curent AS
  SELECT articol_id, lot_id, depozit_id, SUM(cantitate_kg) AS kg, SUM(COALESCE(cantitate_buc, 0)) AS buc
    FROM miscari_stoc GROUP BY articol_id, lot_id, depozit_id HAVING ABS(SUM(cantitate_kg)) > 0.0005;

-- ---------------------------------------------------------------------
-- 10. DATE INIȚIALE: MENIUL (poate fi rearanjat din Admin)
-- ---------------------------------------------------------------------
INSERT INTO meniu_sectiuni (cod, titlu, ordine) VALUES
 ('acasa','Acasă',1),('aprovizionare','Recepție',2),('productie','Producție',3),('retete','Rețete',4),
 ('transare','Tranșare',5),('vanzari','Vânzări și livrare',6),('admin','Admin',7);
INSERT INTO meniu_pagini (cod, sectiune_cod, titlu, ordine, doar_admin) VALUES
 ('acasa','acasa','Acasă',1,0),
 ('comenzi_mp','aprovizionare','Comenzi materii prime',1,0),
 ('receptie_scan','aprovizionare','Scanare factură',2,0),
 ('receptie_facturi','aprovizionare','Facturi furnizori',3,0),
 ('receptie_animale','aprovizionare','Intrare animale',4,0),
 ('receptie_raport','aprovizionare','Rapoarte furnizori',5,0),
 ('stoc','productie','Stoc',1,0),('plan','productie','Plan',2,0),('necesar','productie','Necesar materii',3,0),('intrare','productie','Intrare producție (scanare)',4,0),
 ('articole','retete','Articole (materii prime, semiprocesate)',1,0),('semiprocesate','retete','Semiprocesate',2,0),('retete','retete','Rețete',3,0),
 ('transari_zi','transare','Tranșare pe zi',1,0),('transari_lunar','transare','Tabel lunar',2,0),('transari_preturi','transare','Prețuri',3,0),('transari_rapoarte','transare','Rapoarte',4,0),
 ('comenzi','vanzari','Comenzi clienți',1,0),('iesire','vanzari','Ieșire (scanare)',2,0),('curse','vanzari','Curse șoferi',3,0),('facturi','vanzari','Facturi',4,0),('locatii','vanzari','Locații',5,0),
 ('admin','admin','Administrare',1,1);
