/**
 * Client-side PDF Case File generator using vendored jsPDF (window.jspdf.jsPDF).
 * Renders crisp Hindi Devanagari headers, deal terms, and attendance calendar
 * using the browser's HarfBuzz shaper with our locally bundled Noto Sans Devanagari font
 * onto high-DPI canvases embedded into the PDF, while writing the SHA-256 hash chain
 * table, structured numbers, and exact disclaimer footer as native selectable PDF text.
 */

import { t } from '../i18n.js';
import {
  buildCalendarMonths,
  formatHindiDate,
  formatRupees,
  getWeekdaysShort,
} from '../ui/calendar.js';

export const PDF_LEGAL_FOOTER =
  'The hash shows this record has not changed since capture. Not legal advice or a court certificate.';

function renderCanvasToImage(widthPx, heightPx, drawFn) {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(widthPx * scale);
  canvas.height = Math.round(heightPx * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, widthPx, heightPx);
  drawFn(ctx, widthPx, heightPx);
  return canvas.toDataURL('image/jpeg', 0.92);
}

function drawSummaryCanvas({ workerName, deal, workedDays, amountOwed, verification, lang = 'hi' }) {
  const s = t(lang);
  const w = 740;
  const h = 300;
  return renderCanvasToImage(w, h, (ctx) => {
    const font = '"Noto Sans Devanagari", sans-serif';

    // Top header band
    ctx.fillStyle = '#1B4D89';
    ctx.fillRect(0, 0, w, 64);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 22px ${font}`;
    ctx.fillText(s.pdfHeaderTitle, 22, 34);

    ctx.font = `400 12px ${font}`;
    ctx.fillStyle = '#DCE8F7';
    ctx.fillText(s.pdfHeaderSub(workerName, formatHindiDate(new Date().toISOString().slice(0, 10), lang)), 22, 54);

    // Verification badge text (top-right inside band)
    const statusText = verification.valid
      ? s.pdfVerifiedBadge(verification.checkedCount)
      : s.pdfBrokenBadge(verification.firstBrokenSeq);
    ctx.font = `700 13px ${font}`;
    ctx.fillStyle = verification.valid ? '#D1FAE5' : '#FEE2E2';
    ctx.textAlign = 'right';
    ctx.fillText(statusText, w - 22, 38);
    ctx.textAlign = 'left';

    // Deal Terms Box
    ctx.strokeStyle = '#D1D9D3';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 78, 455, 210);

    ctx.fillStyle = '#131A16';
    ctx.font = `700 15px ${font}`;
    ctx.fillText(s.pdfDealTermsTitle, 16, 102);

    const rows = [
      [s.termContractorName, deal.data.contractorName],
      [s.termContractorPhone, deal.data.contractorPhone],
      [s.termSite, deal.data.site],
      [s.termDailyRate, s.ratePerDayDisplay(formatRupees(deal.data.dailyRate))],
      [s.termWorkers, s.workersUnit(deal.data.workerCount)],
      [s.termStartDate, formatHindiDate(deal.data.startDate, lang)],
    ];

    let y = 130;
    for (const [label, value] of rows) {
      ctx.font = `600 13px ${font}`;
      ctx.fillStyle = '#4A5850';
      ctx.fillText(label, 16, y);

      ctx.font = `600 13px ${font}`;
      ctx.fillStyle = '#131A16';
      const clipped = String(value ?? '—').slice(0, 38);
      ctx.fillText(clipped, 162, y);
      y += 26;
    }

    // Amount Owed Summary Box
    ctx.fillStyle = '#F3F7F4';
    ctx.fillRect(472, 78, 267, 210);
    ctx.strokeStyle = '#B8D4C2';
    ctx.strokeRect(472, 78, 267, 210);

    ctx.fillStyle = '#157347';
    ctx.font = `700 14px ${font}`;
    ctx.fillText(s.pdfAmountBoxTitle, 490, 106);

    ctx.fillStyle = '#131A16';
    ctx.font = `700 32px ${font}`;
    ctx.fillText(formatRupees(amountOwed), 490, 152);

    ctx.fillStyle = '#4A5850';
    ctx.font = `500 13px ${font}`;
    ctx.fillText(s.pdfTotalAttendance(workedDays), 490, 186);
    ctx.fillText(s.pdfRateFormula(formatRupees(deal.data.dailyRate), workedDays), 490, 210);
    ctx.fillText(s.pdfWorkersLine(deal.data.workerCount), 490, 234);

    ctx.fillStyle = verification.valid ? '#157347' : '#B42318';
    ctx.font = `700 12px ${font}`;
    ctx.fillText(
      verification.valid ? s.pdfChainOkLine : s.pdfChainBrokenLine(verification.firstBrokenSeq),
      490,
      268
    );
  });
}

function drawCalendarCanvas(months, lang = 'hi') {
  const s = t(lang);
  const weekdays = getWeekdaysShort(lang);
  const cols = Math.min(2, months.length);
  const rowsCount = Math.ceil(months.length / 2);
  const w = 740;
  const cardW = 358;
  const cardH = 215;
  const gap = 24;
  const headerH = 38;
  const h = headerH + rowsCount * cardH + (rowsCount - 1) * 16 + 10;

  return renderCanvasToImage(w, h, (ctx) => {
    const font = '"Noto Sans Devanagari", sans-serif';

    ctx.fillStyle = '#131A16';
    ctx.font = `700 15px ${font}`;
    ctx.fillText(s.pdfCalendarTitle, 0, 20);

    // Legend
    ctx.fillStyle = '#157347';
    ctx.fillRect(465, 9, 12, 12);
    ctx.fillStyle = '#131A16';
    ctx.font = `500 12px ${font}`;
    ctx.fillText(s.pdfLegendWorked, 482, 20);

    ctx.fillStyle = '#F3E8E8';
    ctx.fillRect(600, 9, 12, 12);
    ctx.strokeStyle = '#D9B3B3';
    ctx.strokeRect(600, 9, 12, 12);
    ctx.fillStyle = '#131A16';
    ctx.fillText(s.pdfLegendGap, 617, 20);

    months.forEach((month, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / 2);
      const ox = col * (cardW + gap);
      const oy = headerH + row * (cardH + 16);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ox, oy, cardW, cardH);
      ctx.strokeStyle = '#D1D9D3';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, oy, cardW, cardH);

      ctx.fillStyle = '#131A16';
      ctx.font = `700 13px ${font}`;
      ctx.fillText(month.title, ox + 12, oy + 22);

      ctx.fillStyle = '#157347';
      ctx.font = `600 11px ${font}`;
      ctx.textAlign = 'right';
      ctx.fillText(s.pdfMonthStats(month.workedCount, month.gapCount), ox + cardW - 12, oy + 22);
      ctx.textAlign = 'left';

      // Weekday headers
      const cellW = 46;
      const cellH = 24;
      const startX = ox + 16;
      const startY = oy + 42;

      ctx.font = `600 10px ${font}`;
      ctx.fillStyle = '#5B6860';
      for (let d = 0; d < 7; d += 1) {
        ctx.textAlign = 'center';
        ctx.fillText(weekdays[d], startX + d * cellW + cellW / 2, startY);
      }

      // Day cells
      month.cells.forEach((cell, cIdx) => {
        if (cell.empty) return;
        const gx = cIdx % 7;
        const gy = Math.floor(cIdx / 7);
        const cx = startX + gx * cellW + 3;
        const cy = startY + 8 + gy * (cellH + 3);
        const bw = cellW - 6;
        const bh = cellH - 2;

        if (cell.status === 'worked') {
          ctx.fillStyle = '#157347';
          ctx.fillRect(cx, cy, bw, bh);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 11px ${font}`;
        } else if (cell.status === 'gap') {
          ctx.fillStyle = '#F9ECEC';
          ctx.fillRect(cx, cy, bw, bh);
          ctx.strokeStyle = '#E2BABA';
          ctx.strokeRect(cx, cy, bw, bh);
          ctx.fillStyle = '#8F2D2D';
          ctx.font = `500 11px ${font}`;
        } else {
          ctx.fillStyle = '#F6F7F4';
          ctx.fillRect(cx, cy, bw, bh);
          ctx.fillStyle = '#9BA59F';
          ctx.font = `400 10px ${font}`;
        }
        ctx.textAlign = 'center';
        ctx.fillText(String(cell.day), cx + bw / 2, cy + 15);
      });
      ctx.textAlign = 'left';
    });
  });
}

function addFooterToPage(doc, pageNum, totalPages) {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setDrawColor(210, 216, 212);
  doc.line(12, pageHeight - 16, pageWidth - 12, pageHeight - 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(74, 88, 80);
  doc.text(PDF_LEGAL_FOOTER, 12, pageHeight - 10);
  doc.text(`Page ${pageNum} / ${totalPages}`, pageWidth - 12, pageHeight - 10, { align: 'right' });
}

/**
 * Generate and download the Gawah Case File PDF using vendored jsPDF.
 * Returns { filename, pageCount, amountOwed, workedDays }.
 */
export async function generateCaseFilePdf({ workerName, deal, checkins, entries, verification, lang = 'hi' }) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error(lang === 'en' ? 'jsPDF failed to load. Reload the page.' : 'jsPDF लोड नहीं हुआ। कृपया पेज रीलोड करें।');
  }
  if (!deal) {
    throw new Error(lang === 'en' ? 'Record a deal before generating the PDF.' : 'PDF बनाने के लिए पहले काम की जानकारी (Deal) जोड़ें।');
  }

  // Ensure local Noto Sans Devanagari font is loaded before canvas draw
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 12;
  const contentW = pageWidth - margin * 2; // 186mm

  const workedDays = checkins.length;
  const amountOwed = workedDays * Number(deal.data.dailyRate || 0);

  // 1. Summary & Deal Terms (high-DPI canvas block)
  const summaryImg = drawSummaryCanvas({ workerName, deal, workedDays, amountOwed, verification, lang });
  const summaryH = (300 / 740) * contentW;
  doc.addImage(summaryImg, 'JPEG', margin, 10, contentW, summaryH, undefined, 'FAST');

  // 2. Attendance Calendar (high-DPI canvas block)
  const months = buildCalendarMonths(deal.data.startDate, checkins, lang);
  const calImg = drawCalendarCanvas(months, lang);
  const calRows = Math.ceil(months.length / 2);
  const calPxH = 38 + calRows * 215 + (calRows - 1) * 16 + 10;
  let calH = (calPxH / 740) * contentW;
  let cursorY = 10 + summaryH + 6;

  if (cursorY + calH > pageHeight - 25) {
    doc.addPage();
    cursorY = 14;
  }
  doc.addImage(calImg, 'JPEG', margin, cursorY, contentW, calH, undefined, 'FAST');
  cursorY += calH + 8;

  // 3. Machine-readable Summary Line & SHA-256 Hash Chain Table (native selectable PDF text)
  if (cursorY > pageHeight - 55) {
    doc.addPage();
    cursorY = 14;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(19, 26, 22);
  doc.text('SHA-256 Hash Chain Verification Table', margin, cursorY);
  cursorY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(74, 88, 80);
  doc.text(
    `Phone: ${deal.data.contractorPhone} | Daily Rate: Rs. ${deal.data.dailyRate} | Workers: ${deal.data.workerCount} | Days Worked: ${workedDays} | Amount Owed: Rs. ${amountOwed} | Chain: ${verification.valid ? 'VERIFIED OK' : `BROKEN AT #${verification.firstBrokenSeq}`}`,
    margin,
    cursorY
  );
  cursorY += 6;

  // Table header
  const drawTableHeader = (yPos) => {
    doc.setFillColor(240, 243, 240);
    doc.rect(margin, yPos - 4, contentW, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(19, 26, 22);
    doc.text('#', margin + 2, yPos);
    doc.text('Type', margin + 10, yPos);
    doc.text('Date / Time', margin + 26, yPos);
    doc.text('Prev Hash (12)', margin + 62, yPos);
    doc.text('Entry SHA-256 Hash (24)', margin + 96, yPos);
    doc.text('Status', margin + 162, yPos);
    return yPos + 6;
  };

  cursorY = drawTableHeader(cursorY);

  const detailBySeq = new Map(verification.details.map((d) => [d.seq, d]));
  const sortedEntries = [...entries].sort((a, b) => a.seq - b.seq);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);

  for (const entry of sortedEntries) {
    if (cursorY > pageHeight - 22) {
      doc.addPage();
      cursorY = 16;
      cursorY = drawTableHeader(cursorY);
      doc.setFont('courier', 'normal');
      doc.setFontSize(7.5);
    }

    const check = detailBySeq.get(entry.seq);
    const isOk = check ? check.ok : true;

    if (!isOk) {
      doc.setFillColor(254, 226, 226);
      doc.rect(margin, cursorY - 3.6, contentW, 5.4, 'F');
    }

    const dtLabel =
      entry.type === 'checkin'
        ? `${entry.data.date} ${entry.data.time}`
        : `${entry.data.startDate} (Deal)`;

    doc.setTextColor(19, 26, 22);
    doc.text(String(entry.seq), margin + 2, cursorY);
    doc.text(entry.type.toUpperCase(), margin + 10, cursorY);
    doc.text(dtLabel, margin + 26, cursorY);
    doc.text(`${String(entry.prevHash || '').slice(0, 12)}...`, margin + 62, cursorY);
    doc.text(`${String(entry.hash || '').slice(0, 24)}...`, margin + 96, cursorY);

    if (isOk) {
      doc.setTextColor(21, 115, 71);
      doc.text('OK', margin + 162, cursorY);
    } else {
      doc.setTextColor(180, 35, 24);
      doc.text('BROKEN', margin + 162, cursorY);
    }

    cursorY += 5.4;
  }

  // Add footer to every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    addFooterToPage(doc, p, totalPages);
  }

  const filename = `gawah-case-file-${deal.data.startDate || 'record'}.pdf`;
  doc.save(filename);

  return { filename, pageCount: totalPages, amountOwed, workedDays };
}
