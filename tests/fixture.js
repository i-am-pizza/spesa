// A small copy of the list tab, for tests only. Test accounts use example.com.
module.exports = {
  list: [
    ['id', 'aisle', 'item', 'qty', 'note', 'status', 'updated_by', 'updated_at'],
    [1, '🥬 Frutta e verdura', 'Limone', '', '', 'open'],
    [2, '🥬 Frutta e verdura', 'Uva', '', 'solo se è buona', 'open'],
    [8, '🥬 Frutta e verdura', 'Mais dolce (sweetcorn)', 2, '', 'open'],
    [18, '🧀 Latticini e banco frigo', 'Latte intero', 2, '', 'open'],
    [21, '🧀 Latticini e banco frigo', 'Burro senza sale', '', '', 'open'],
    [26, '🍗 Carne e alternative', 'Prosciutto cotto (ham)', '', 'NON da Aldi, deve essere non ricomposto (not formed/reformed)', 'open'],
    [31, '🥣 Dispensa e snack', 'Sale', '', '', 'done'],
    [37, '🥣 Dispensa e snack', 'Budino di riso (rice pudding)', 6, '', 'open'],
    [39, '🧺 Casa', 'Detersivo liquido per bucato', '', 'bio, colorati', 'open'],
    [43, '❄️ Surgelati (per ultimi)', 'Frutti di bosco surgelati', '', '', 'done'],
    [44, '❄️ Surgelati (per ultimi)', 'Pizza margherita surgelata', '', '', 'open'],
    ['', '🥣 Dispensa e snack', 'Riga aggiunta a mano senza id', '', '', '']
  ],
  history: [['time', 'user', 'item_id', 'item', 'action', 'detail']],
  editors: ['owner@example.com', 'anna@example.com', 'bea@example.com']
};
