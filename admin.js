(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  let currentRows = [];
  let currentCSV = '';

  function configFromForm() {
    return {
      timezone: 'Asia/Makassar',
      anchorDate: $('anchorDate').value,
      startDate: $('startDate').value,
      endDate: $('endDate').value,
      shiftStart: $('shiftStart').value,
      shiftEnd: $('shiftEnd').value,
      technicians: [
        { name: $('tech1').value.trim(), phone: $('phone1').value.trim() },
        { name: $('tech2').value.trim(), phone: $('phone2').value.trim() }
      ]
    };
  }

  function formatDay(iso) {
    return new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', weekday: 'long' }).format(new Date(`${iso}T00:00:00Z`));
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function render(rows, config) {
    $('rowCount').textContent = `${rows.length} hari`;
    const weeks = new Map();
    rows.forEach(row => weeks.set(row.teknisi, (weeks.get(row.teknisi) || 0) + 1));
    $('summary').innerHTML = config.technicians.map(tech => `
      <div class="summary-card"><span>${escapeHTML(tech.name)}</span><strong>${weeks.get(tech.name) || 0} hari</strong><small>${tech.phone ? 'Nomor WhatsApp terisi' : 'Nomor WhatsApp belum diisi'}</small></div>
    `).join('');
    $('previewBody').innerHTML = rows.map(row => {
      const iso = row.tanggal.split('-').reverse().join('-');
      return `<tr><td>${row.tanggal}</td><td>${formatDay(iso)}</td><td>${row.jam_mulai}–${row.jam_selesai}</td><td><strong>${escapeHTML(row.teknisi)}</strong></td><td>${row.nomor ? escapeHTML(row.nomor) : '<span class="missing">Belum diisi</span>'}</td></tr>`;
    }).join('');
  }

  function generate() {
    try {
      const config = configFromForm();
      currentRows = ScheduleCore.generateRows(config);
      currentCSV = ScheduleCore.toCSV(currentRows);
      const missing = config.technicians.filter(t => !/^62\d{8,15}$/.test(String(t.phone || '').replace(/\D/g, '')));
      $('validation').className = missing.length ? 'validation warning' : 'validation success';
      $('validation').textContent = missing.length
        ? `Jadwal berhasil dibuat, tetapi nomor WhatsApp ${missing.map(t => t.name).join(' dan ')} belum valid/diisi. Isi nomor sebelum CSV diterapkan ke helpdesk.`
        : 'Jadwal berhasil dibuat. Tidak ditemukan konflik: hanya satu teknisi bertugas pada setiap tanggal.';
      $('downloadBtn').disabled = false;
      render(currentRows, config);
    } catch (error) {
      currentRows = [];
      currentCSV = '';
      $('downloadBtn').disabled = true;
      $('validation').className = 'validation error';
      $('validation').textContent = error.message;
      $('rowCount').textContent = 'Belum dibuat';
      $('previewBody').innerHTML = '<tr><td colspan="5" class="empty">Perbaiki konfigurasi, lalu generate ulang.</td></tr>';
      $('summary').innerHTML = '';
    }
  }

  function download() {
    if (!currentCSV) return;
    const blob = new Blob([currentCSV], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jadwal.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  window.addEventListener('DOMContentLoaded', () => {
    $('generateBtn').addEventListener('click', generate);
    $('downloadBtn').addEventListener('click', download);
    generate();
  });
})();
