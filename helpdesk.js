(function () {
  'use strict';
  const TIME_ZONE = 'Asia/Makassar';

  function localParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', 
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(date);
    return Object.fromEntries(parts.filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
  }

  function parseDate(value) {
    const s = String(value || '').trim();
    let match = s.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (match) return `${match[3]}-${match[2]}-${match[1]}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    return '';
  }

  async function fetchText(path) {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Tidak dapat memuat ${path} (HTTP ${response.status}).`);
    return response.text();
  }

  async function getLocations() {
    const lines = (await fetchText('list_SPKLU.csv')).replace(/^\uFEFF/, '').split(/\r?\n/);
    const map = {};
    lines.slice(1).filter(Boolean).forEach(line => {
      const [id, ...rest] = ScheduleCore.parseCSVLine(line);
      if (id && rest.length) map[id.trim()] = rest.join(',').trim();
    });
    return map;
  }

  async function getSchedule() {
    const lines = (await fetchText('jadwal.csv')).replace(/^\uFEFF/, '').split(/\r?\n/);
    if (!lines.length || !lines[0].trim()) throw new Error('File jadwal.csv kosong atau tidak memiliki header.');
    return lines.slice(1).filter(line => line.trim()).map((line, index) => {
      const [date, start, end, name, phone] = ScheduleCore.parseCSVLine(line);
      const normalizedDate = parseDate(date);
      if (!normalizedDate || !start || !end || !name) throw new Error(`Format jadwal.csv tidak valid pada baris ${index + 2}.`);
      return { date: normalizedDate, start: start.trim(), end: end.trim(), name: name.trim(), phone: String(phone || '').replace(/\D/g, '') };
    });
  }

  function isActive(row, dateISO, time) {
    const current = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
    const start = Number(row.start.slice(0, 2)) * 60 + Number(row.start.slice(3, 5));
    const end = Number(row.end.slice(0, 2)) * 60 + Number(row.end.slice(3, 5));
    if (start <= end) return row.date === dateISO && current >= start && current <= end;
    // Support overnight shifts: after midnight belongs to the previous date's shift.
    const previous = new Date(`${dateISO}T00:00:00Z`);
    previous.setUTCDate(previous.getUTCDate() - 1);
    const previousISO = previous.toISOString().slice(0, 10);
    return (row.date === dateISO && current >= start) || (row.date === previousISO && current <= end);
  }

  async function start() {
    const locationEl = document.getElementById('lokasi');
    const statusEl = document.getElementById('status');
    const actionEl = document.getElementById('action');
    const loaderEl = document.getElementById('loader');
    const id = new URL(window.location.href).searchParams.get('id');

    try {
      if (!id) throw new Error('ID lokasi SPKLU tidak ditemukan. Pastikan QR Code menggunakan parameter ?id=SPKLU01.');
      const locations = await getLocations();
      const location = locations[id] || id;
      locationEl.textContent = location;

      const now = localParts();
      const dateISO = `${now.day}-${now.month}-${now.year}`;
      const time = `${now.hour}:${now.minute}`;
      const schedule = await getSchedule();
      const active = schedule.filter(row => isActive(row, dateISO, time));

      if (active.length > 1) throw new Error('Terdapat jadwal teknisi yang bentrok. Hubungi administrator O&M.');
      if (!active.length) throw new Error('Tidak ada teknisi piket pada waktu ini. Silakan hubungi administrator O&M.');

      const technician = active[0];
      if (!/^62\d{8,15}$/.test(technician.phone)) {
        throw new Error(`Jadwal piket aktif: ${technician.name}. Nomor WhatsApp belum diatur atau tidak valid. Hubungi administrator O&M.`);
      }

      const message = `Halo Mas ${technician.name}, saya berada di ${location}.\n\n• Detail kendala: [Isi kendala SPKLU]\n• Waktu: ${dateISO} ${time} WITA\n\nMohon bantuannya. Saya akan melampirkan foto kendala jika tersedia.`;
      const link = `https://wa.me/${technician.phone}?text=${encodeURIComponent(message)}`;
      statusEl.textContent = `Teknisi piket: ${technician.name}. Siap menghubungkan ke WhatsApp.`;
      const button = document.createElement('a');
      button.className = 'primary-button';
      button.href = link;
      button.target = '_blank';
      button.rel = 'noopener noreferrer';
      button.textContent = `Hubungi ${technician.name} melalui WhatsApp`;
      actionEl.appendChild(button);
      statusEl.insertAdjacentText('beforeend', ' Jika tidak terbuka otomatis, tekan tombol berikut.');
      // Preserve the original QR flow: attempt automatic WhatsApp navigation, with a visible fallback button.
      window.setTimeout(() => { window.location.href = link; }, 2500);
    } catch (error) {
      statusEl.className = 'error';
      statusEl.textContent = error.message || 'Terjadi kesalahan saat memuat jadwal.';
    } finally {
      loaderEl.hidden = true;
    }
  }

  window.addEventListener('DOMContentLoaded', start);
})();
