// App wording in Italian and English. Item names come from the Sheet and are not translated.
// The language starts from the phone's setting and can be changed in the account menu.
(function () {
  const KEY = 'spesa.lang';
  const plural = (n, one, many) => (n === 1 ? one : many);

  const T = {
    it: {
      locale: 'it-IT', gsi: 'it',
      tagline: 'La lista della spesa di famiglia',
      navShop: 'Spesa', navCat: 'Catalogo', navHist: 'Storico',
      titleShop: 'Spesa', titleCat: 'Catalogo', titleHist: 'Storico',
      subShop: (n, c) => (n ? `${n} da comprare${c ? ` · ${c} nel carrello` : ''}` : 'Tutto fatto'),
      subCat: (t, n) => `${t} prodotti · ${n} in lista`,
      subHist: 'Chi ha cambiato cosa',
      syncOk: 'Sincronizzato', syncOffline: 'Offline: le modifiche restano sul telefono',
      syncing: 'Sincronizzazione in corso', syncPending: (n) => `${n} ${plural(n, 'modifica', 'modifiche')} da inviare`,
      syncError: 'Errore di sincronizzazione',
      account: 'Account', syncBtn: 'Sincronizza', settings: 'Impostazioni',
      share: "Condividi l'app", shareText: 'Spesa, la nostra lista della spesa', linkCopied: 'Link copiato',
      shareHint: 'Per entrare serve anche il permesso di modifica sul foglio Spesa.',
      other: 'Altro', pcs: 'pz',
      qtyAria: (note) => (note ? 'Leggi la nota, quantità' : 'Quantità e nota'),
      hasNote: "C'è una nota", pendingDot: 'Da inviare',
      swipeDone: 'Preso', swipeBack: 'Rimetti', swipeMissing: "Non c'è",
      missingSnack: (n) => `${n}: non c'è`,
      tourAgain: 'Rivedi il tour', tourSkip: 'Salta', tourBack: 'Indietro', tourNext: 'Avanti', tourEnd: 'Inizia', tourStep: (a, b) => `${a} di ${b}`,
      tour: [
        { e: '🛒', h: 'Benvenuto in Spesa', p: "La lista è divisa per corsie, nell'ordine dell'Aldi. Le corsie partono chiuse: tocca una corsia per aprirla." },
        { e: '✅', h: 'Spunta', p: 'Tocca il cerchio quando metti qualcosa nel carrello. Tocca il nome per la nota e la quantità.' },
        { e: '👆', h: 'Scorri', p: "Scorri a destra: preso. Scorri a sinistra: non c'è." },
        { e: '🕘', h: 'Storico', p: 'Vedi chi ha cambiato cosa. «Ripristina» annulla un errore.' },
        { e: '⚙️', h: 'Impostazioni', p: "Lingua, tema e questo tour sono sotto l'ingranaggio, in alto." }
      ],
      missingChip: "Non c'era", ariaTaken: ', preso', ariaInList: ', in lista',
      taken: (n) => `${n}: preso`, aisleDone: (a) => `✓ ${a} finita!`,
      backOnList: (n) => `${n}: di nuovo da comprare`, undo: 'Annulla',
      tickAria: (n) => `Spunta ${n}`, detailsAria: (n) => `${n}: nota e quantità`,
      restore: 'Ripristina', restored: (n) => `${n}: ripristinato`,
      inList: (n) => `${n}: in lista`, offList: (n) => `${n}: tolto dalla lista`,
      already: (n) => `${n} è già nel catalogo: rimesso in lista`, added: (n) => `${n} aggiunto`,
      rejected: (n) => (n === 1 ? 'Una modifica è stata superata da una più recente' : `${n} modifiche superate da altre più recenti`),
      authExpired: 'Accesso scaduto o revocato. Accedi di nuovo: le modifiche in attesa non vanno perse.',
      loading: 'Caricamento…', loadErr: "Non riesco a raggiungere il foglio. Riprova quando c'è segnale.",
      loadFirst: 'Scarico la lista per la prima volta.',
      allTaken: 'Tutto preso!', allTakenP: 'Niente da comprare. Aggiungi prodotti dal Catalogo.', openCat: 'Apri il Catalogo',
      inCart: (n) => `Nel carrello (${n})`,
      searchPh: 'Cerca o aggiungi', search: 'Cerca', clear: 'Cancella', addQ: (s) => `Aggiungi «${s}»`,
      catEmpty: 'Catalogo vuoto', catInList: (n) => `${n} in lista`, fabNew: 'Nuovo',
      today: 'Oggi', yesterday: 'Ieri',
      pendingCard: (n) => `${n} ${plural(n, 'modifica', 'modifiche')} in attesa di invio. Partono da sole appena c'è segnale.`,
      histEmpty: 'Ancora niente', histEmptyP: 'Qui vedrai chi ha spuntato o cambiato cosa.',
      lastUpdate: 'Ultimo aggiornamento', never: 'mai', lastChange: 'ultima modifica',
      waiting: (n) => `${n} ${plural(n, 'modifica', 'modifiche')} in attesa`,
      missingBtn: "Non c'è", missingUndo: "Invece c'è", putBack: 'Rimetti in lista', takenBtn: 'Preso', save: 'Salva',
      note: 'Nota', notePh: 'Es. solo se è buona, va bene simile…', qty: 'Quantità', less: 'Meno', more: 'Più',
      newTitle: 'Nuovo prodotto', newHint: 'Nome in italiano; tra parentesi il nome inglese se in negozio non è ovvio.',
      aisle: 'Corsia', cancel: 'Annulla', addToList: 'Aggiungi alla lista',
      theme: 'Tema', themeAuto: 'Automatico', themeLight: 'Chiaro', themeDark: 'Scuro', language: 'Lingua',
      syncNow: 'Aggiorna ora', logout: 'Esci',
      logoutConfirm: (n) => `Ci sono ${n} modifiche non ancora inviate. Uscendo andranno perse. Uscire comunque?`,
      notConfigured: 'App non ancora configurata: manca API_URL o GOOGLE_CLIENT_ID in config.js.',
      firstOnline: 'Serve la connessione solo per il primo accesso.',
      gsiErr: "Non riesco a caricare l'accesso Google. Controlla la connessione.",
      signingIn: 'Accesso in corso…',
      notAllowed: (e) => `L'account ${e} non ha accesso. Chiedi di condividere con te il foglio Spesa, poi riprova.`,
      loginFail: (e) => `Accesso non riuscito (${e}). Riprova.`,
      serverErr: 'Non riesco a raggiungere il server. Riprova tra poco.',
      // history is stored in the Sheet in Italian
      action: (a) => a,
      detail: (d) => d
    },
    en: {
      locale: 'en-GB', gsi: 'en-GB',
      tagline: 'The family shopping list',
      navShop: 'Shop', navCat: 'Catalogue', navHist: 'History',
      titleShop: 'Shopping', titleCat: 'Catalogue', titleHist: 'History',
      subShop: (n, c) => (n ? `${n} to buy${c ? ` · ${c} in the trolley` : ''}` : 'All done'),
      subCat: (t, n) => `${t} items · ${n} on the list`,
      subHist: 'Who changed what',
      syncOk: 'Up to date', syncOffline: 'Offline: changes stay on the phone',
      syncing: 'Syncing', syncPending: (n) => `${n} ${plural(n, 'change', 'changes')} to send`,
      syncError: 'Sync error',
      account: 'Account', syncBtn: 'Sync', settings: 'Settings',
      share: 'Share the app', shareText: 'Spesa, our shopping list', linkCopied: 'Link copied',
      shareHint: 'To get in, they also need edit access to the Spesa Sheet.',
      other: 'Other', pcs: 'pcs',
      qtyAria: (note) => (note ? 'Read note, quantity' : 'Quantity and note'),
      hasNote: 'Has a note', pendingDot: 'Not sent yet',
      swipeDone: 'Got it', swipeBack: 'Put back', swipeMissing: 'Not there',
      missingSnack: (n) => `${n}: not there`,
      tourAgain: 'Show the tour again', tourSkip: 'Skip', tourBack: 'Back', tourNext: 'Next', tourEnd: "Let's go", tourStep: (a, b) => `${a} of ${b}`,
      tour: [
        { e: '🛒', h: 'Welcome to Spesa', p: 'The list is grouped by aisle, in Aldi walking order. Aisles start closed: tap one to open it.' },
        { e: '✅', h: 'Tick', p: 'Tap the circle when something goes in the trolley. Tap the name for the note and quantity.' },
        { e: '👆', h: 'Swipe', p: 'Swipe right: got it. Swipe left: not in the shop.' },
        { e: '🕘', h: 'History', p: 'See who changed what. Restore undoes a mistake.' },
        { e: '⚙️', h: 'Settings', p: 'Language, theme and this tour are under the cog, at the top.' }
      ],
      missingChip: 'Not there', ariaTaken: ', got it', ariaInList: ', on the list',
      taken: (n) => `${n}: got it`, aisleDone: (a) => `✓ ${a} done!`,
      backOnList: (n) => `${n}: back on the list`, undo: 'Undo',
      tickAria: (n) => `Tick ${n}`, detailsAria: (n) => `${n}: note and quantity`,
      restore: 'Restore', restored: (n) => `${n}: restored`,
      inList: (n) => `${n}: on the list`, offList: (n) => `${n}: taken off the list`,
      already: (n) => `${n} is already in the catalogue: back on the list`, added: (n) => `${n} added`,
      rejected: (n) => (n === 1 ? 'One change was overtaken by a newer one' : `${n} changes were overtaken by newer ones`),
      authExpired: 'Sign-in expired or removed. Please sign in again: changes waiting to be sent are kept.',
      loading: 'Loading…', loadErr: "Can't reach the Sheet. Try again when there's signal.",
      loadFirst: 'Downloading the list for the first time.',
      allTaken: 'Got everything!', allTakenP: 'Nothing to buy. Add items from the Catalogue.', openCat: 'Open the Catalogue',
      inCart: (n) => `In the trolley (${n})`,
      searchPh: 'Search or add', search: 'Search', clear: 'Clear', addQ: (s) => `Add “${s}”`,
      catEmpty: 'Catalogue empty', catInList: (n) => `${n} on the list`, fabNew: 'New',
      today: 'Today', yesterday: 'Yesterday',
      pendingCard: (n) => `${n} ${plural(n, 'change', 'changes')} waiting to be sent. They go by themselves as soon as there's signal.`,
      histEmpty: 'Nothing yet', histEmptyP: "Here you'll see who ticked or changed what.",
      lastUpdate: 'Last updated', never: 'never', lastChange: 'last change',
      waiting: (n) => `${n} ${plural(n, 'change', 'changes')} waiting`,
      missingBtn: 'Not there', missingUndo: 'It is there', putBack: 'Put back on the list', takenBtn: 'Got it', save: 'Save',
      note: 'Note', notePh: 'E.g. only if good, something similar is fine…', qty: 'Quantity', less: 'Less', more: 'More',
      newTitle: 'New item', newHint: 'Name in Italian, with the English shelf name in brackets if it isn’t obvious in the shop.',
      aisle: 'Aisle', cancel: 'Cancel', addToList: 'Add to the list',
      theme: 'Theme', themeAuto: 'Automatic', themeLight: 'Light', themeDark: 'Dark', language: 'Language',
      syncNow: 'Refresh now', logout: 'Sign out',
      logoutConfirm: (n) => `${n} changes haven't been sent yet. Signing out will lose them. Sign out anyway?`,
      notConfigured: 'App not configured yet: API_URL or GOOGLE_CLIENT_ID missing in config.js.',
      firstOnline: 'You only need signal for the first sign-in.',
      gsiErr: "Can't load Google sign-in. Check the connection.",
      signingIn: 'Signing in…',
      notAllowed: (e) => `The account ${e} doesn't have access. Ask for the Spesa Sheet to be shared with you, then try again.`,
      loginFail: (e) => `Sign-in failed (${e}). Please try again.`,
      serverErr: "Can't reach the server. Try again shortly.",
      action: (a) => ({ spuntato: 'ticked', 'da comprare': 'to buy', 'non trovato': 'not there', 'quantità': 'quantity', nota: 'note', aggiunto: 'added' }[a] || a),
      detail: (d) => String(d).replace(/^era (.*)$/, (m, s) => 'was ' + ({ spuntato: 'ticked', 'da comprare': 'to buy', 'non trovato': 'not there' }[s] || s))
    }
  };

  function get() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && T[saved]) return saved;
    } catch (e) { /* ignore */ }
    return /^it\b/i.test(navigator.language || '') ? 'it' : 'en';
  }
  let lang = get();
  document.documentElement.lang = lang;

  function t(key, ...args) {
    const v = T[lang][key] !== undefined ? T[lang][key] : T.it[key];
    return typeof v === 'function' ? v(...args) : v;
  }
  function set(l) {
    if (!T[l]) return;
    lang = l;
    document.documentElement.lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
  }
  self.SpesaI18n = { t, set, get: () => lang };
})();
