// Constantes de dias, slots de horário da UNIFEI e pesos de prioridade
var DAYS = { '2': 'Segunda', '3': 'Terça', '4': 'Quarta', '5': 'Quinta', '6': 'Sexta', '7': 'Sábado' };
var DAY_KEYS = ['2', '3', '4', '5', '6', '7'];

var SLOTS = [
  { id: 'M1', time: '07:00 - 07:55' },
  { id: 'M2', time: '07:55 - 08:50' },
  { id: 'M3', time: '08:50 - 09:45' },
  { id: 'M4', time: '10:10 - 11:05' },
  { id: 'M5', time: '11:05 - 12:00' },
  { breakRow: true, major: true, label: '🍽️ Intervalo de almoço (12:00 - 13:30)' },
  { id: 'T1', time: '13:30 - 14:25' },
  { id: 'T2', time: '14:25 - 15:20' },
  { id: 'T3', time: '15:45 - 16:40' },
  { id: 'T4', time: '16:40 - 17:35' },
  { id: 'T5', time: '17:35 - 18:30' },
  { breakRow: true, major: true, label: '🌙 Intervalo da noite (18:30 - 19:00)' },
  { id: 'N1', time: '19:00 - 19:50' },
  { id: 'N2', time: '19:50 - 20:40' },
  { id: 'N3', time: '21:00 - 21:50' },
  { id: 'N4', time: '21:50 - 22:40' },
  { id: 'N5', time: '22:40 - 23:30' }
];

var VALID_SLOT_IDS = {};
for (var i = 0; i < SLOTS.length; i++) {
  if (SLOTS[i].id) VALID_SLOT_IDS[SLOTS[i].id] = true;
}

var WEIGHT_MAP = {
  'obr-alta': 100,
  'obr-media': 70,
  'obr-baixa': 50,
  'opt-padrao': 15
};

var LEVEL_LABELS = {
  'obr-alta': 'Alta (Trava pré-requisito)',
  'obr-media': 'Média (Ideal fazer)',
  'obr-baixa': 'Baixa (Adiantar)',
  'opt-padrao': 'Padrão'
};
