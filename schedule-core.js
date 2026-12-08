/* Weekly roster engine. Works in browsers and Node.js. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ScheduleCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_CONFIG = Object.freeze({
    timezone: 'Asia/Makassar',
    anchorDate: '2026-12-07', // Monday: Islah starts the first reference week.
    startDate: '2026-12-01',
    endDate: '2027-12-31',
    shiftStart: '00:00',
    shiftEnd: '23:59',
    technicians: [
      { name: 'Islah', phone: '6283119911807' },
      { name: 'Ilham', phone: '6287758889879' }
    ]
  });

  function parseISODate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) throw new Error('Tanggal harus berformat YYYY-MM-DD.');
    const [y, m, d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
      throw new Error(`Tanggal tidak valid: ${value}`);
    }
    return date;
  }

  function toISODate(date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  }

  function addDays(date, amount) {
    const result = new Date(date.getTime());
    result.setUTCDate(result.getUTCDate() + amount);
    return result;
  }

  function mondayOf(date) {
    const day = date.getUTCDay();
    return addDays(date, -((day + 6) % 7));
  }

  function validateConfig(config) {
    const c = { ...DEFAULT_CONFIG, ...config };
    c.technicians = Array.isArray(config.technicians) ? config.technicians : DEFAULT_CONFIG.technicians;
    if (c.technicians.length !== 2) throw new Error('Pola rotasi ini harus menggunakan tepat 2 teknisi.');
    if (!c.technicians.every(t => t && String(t.name || '').trim())) throw new Error('Nama kedua teknisi wajib diisi.');
    if (c.technicians[0].name.trim().toLowerCase() === c.technicians[1].name.trim().toLowerCase()) throw new Error('Nama teknisi harus berbeda.');
    const start = parseISODate(c.startDate);
    const end = parseISODate(c.endDate);
    const anchor = parseISODate(c.anchorDate);
    if (start > end) throw new Error('Tanggal awal tidak boleh melewati tanggal akhir.');
    if (anchor.getUTCDay() !== 1) throw new Error('Tanggal acuan rotasi harus hari Senin.');
    if (!/^\d{2}:\d{2}$/.test(c.shiftStart) || !/^\d{2}:\d{2}$/.test(c.shiftEnd)) throw new Error('Jam shift harus berformat HH:MM.');
    const toMinutes = s => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
    if (toMinutes(c.shiftStart) > 1439 || toMinutes(c.shiftEnd) > 1439 || toMinutes(c.shiftStart) > toMinutes(c.shiftEnd)) {
      throw new Error('Jam shift tidak valid. Untuk pola ini gunakan shift dalam satu hari, misalnya 00:00–23:59.');
    }
    return c;
  }

  function technicianForDate(dateISO, config) {
    const c = validateConfig({ ...config, startDate: dateISO, endDate: dateISO });
    const date = parseISODate(dateISO);
    const anchorMonday = parseISODate(c.anchorDate);
    const targetMonday = mondayOf(date);
    const weekIndex = Math.floor((targetMonday.getTime() - anchorMonday.getTime()) / 604800000);
    const technicianIndex = ((weekIndex % 2) + 2) % 2;
    return c.technicians[technicianIndex];
  }

  function generateRows(config) {
    const c = validateConfig(config);
    const start = parseISODate(c.startDate);
    const end = parseISODate(c.endDate);
    const rows = [];
    for (let cursor = start; cursor <= end; cursor = addDays(cursor, 1)) {
      const dateISO = toISODate(cursor);
      const technician = technicianForDate(dateISO, c);
      rows.push({
        tanggal: `${String(cursor.getUTCDate()).padStart(2, '0')}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}-${cursor.getUTCFullYear()}`,
        jam_mulai: c.shiftStart,
        jam_selesai: c.shiftEnd,
        teknisi: technician.name.trim(),
        nomor: String(technician.phone || '').replace(/\D/g, '')
      });
    }
    return rows;
  }

  function toCSV(rows) {
    const header = ['tanggal', 'jam_mulai', 'jam_selesai', 'teknisi', 'nomor'];
    const quote = value => {
      const s = String(value ?? '');
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [header.join(','), ...rows.map(row => header.map(key => quote(row[key])).join(','))].join('\r\n') + '\r\n';
  }

  function parseCSVLine(line) {
    const fields = [];
    let value = '', quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && quoted && line[i + 1] === '"') { value += '"'; i++; }
      else if (ch === '"') quoted = !quoted;
      else if (ch === ',' && !quoted) { fields.push(value); value = ''; }
      else value += ch;
    }
    fields.push(value);
    return fields;
  }

  return { DEFAULT_CONFIG, parseISODate, toISODate, mondayOf, validateConfig, technicianForDate, generateRows, toCSV, parseCSVLine };
});
