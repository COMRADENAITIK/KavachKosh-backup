import { jsPDF } from 'jspdf';
import { sanitizePhone, sanitizeText, sanitizeWageAmount } from './sanitize.js';

function addWrappedSection(doc, title, text, cursor, pageHeight, margin, maxWidth) {
  let y = cursor;
  if (y > pageHeight - 25) {
    doc.addPage();
    y = margin;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(title, margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const lines = doc.splitTextToSize(String(text || 'N/A'), maxWidth);
  for (const line of lines) {
    if (y > pageHeight - 18) {
      doc.addPage();
      y = margin;
    }
    doc.text(line, margin, y);
    y += 5;
  }
  return y + 4;
}

/**
 * Generates and downloads a formal wage-theft / welfare claim PDF dossier
 * stamped with the SHA-256 verbal contract cryptographic proof hash.
 *
 * @param {object} claimData
 * @param {string} contractProofHash
 * @param {object} [options]
 * @returns {{ filename: string, blob: Blob, arrayBuffer: ArrayBuffer, doc: jsPDF }}
 */
export function downloadClaimPdf(claimData = {}, contractProofHash = '', options = {}) {
  const { autoDownload = true, onSave, filename: customFilename } = options;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;

  const generatedAt = new Date().toISOString();
  const safeId = String(claimData.client_id || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = customFilename || `kavachkosh-claim-${safeId}.pdf`;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('KAVACHKOSH - OFFICIAL LABOR & WELFARE CLAIM DOSSIER', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Generated: ${generatedAt}  |  Claim Ref: ${safeId}`, margin, 20);

  doc.setTextColor(15, 23, 42);
  let y = 36;

  // Target Authority & Parties Summary
  const safeAuthority = sanitizeText(claimData.target_authority, { maxLength: 180, allowNewlines: false }) || 'Assistant Labour Commissioner / District Labour Office';
  const safeWorkerName = sanitizeText(claimData.worker_name, { maxLength: 100, allowNewlines: false }) || 'Informal Worker';
  const safeWorkerPhone = sanitizePhone(claimData.worker_phone) || 'Not Provided';
  const safeEmployer = sanitizeText(claimData.employer_name || claimData.extracted_fields?.employer_name, { maxLength: 120, allowNewlines: false }) || 'Not Specified';
  const safeWorkType = sanitizeText(claimData.work_type || claimData.extracted_fields?.work_type, { maxLength: 100, allowNewlines: false }) || 'Informal Labour';
  const safeLocation = sanitizeText(claimData.location || claimData.extracted_fields?.location, { maxLength: 120, allowNewlines: false }) || 'India';
  const rawDisputed = claimData.amount_disputed_inr ?? claimData.extracted_fields?.amount_disputed_inr;
  const safeAmount = rawDisputed != null ? sanitizeWageAmount(rawDisputed) : 'As per Wage Log';

  const summaryLines = [
    `Target Authority: ${safeAuthority}`,
    `Worker Name: ${safeWorkerName}   |   Phone: ${safeWorkerPhone}`,
    `Employer / Contractor: ${safeEmployer}`,
    `Work Type & Location: ${safeWorkType} — ${safeLocation}`,
    `Disputed Amount (INR): Rs. ${safeAmount}`,
  ];

  y = addWrappedSection(doc, '1. Case & Authority Summary', summaryLines.join('\n'), y, pageHeight, margin, maxWidth);

  if (claimData.extracted_fields && Object.keys(claimData.extracted_fields).length > 0) {
    const fieldsText = Object.entries(claimData.extracted_fields)
      .slice(0, 12)
      .map(([k, v]) => `- ${sanitizeText(k, { maxLength: 60, allowNewlines: false })}: ${sanitizeText(typeof v === 'object' ? JSON.stringify(v) : String(v), { maxLength: 300 })}`)
      .join('\n');
    y = addWrappedSection(doc, '2. Extracted Evidence Fields', fieldsText, y, pageHeight, margin, maxWidth);
  }

  y = addWrappedSection(
    doc,
    '3. Formal Grievance / Claim Letter (English)',
    sanitizeText(claimData.claim_letter_en || claimData.grievance_text, { maxLength: 5000 }) ||
      'Formal request for unpaid wages / welfare entitlement verification.',
    y,
    pageHeight,
    margin,
    maxWidth
  );

  if (claimData.claim_letter_hi) {
    y = addWrappedSection(
      doc,
      '4. Worker Language Reference (Hindi)',
      sanitizeText(claimData.claim_letter_hi, { maxLength: 5000 }),
      y,
      pageHeight,
      margin,
      maxWidth
    );
  }

  // Cryptographic Integrity Proof Box
  if (y > pageHeight - 36) {
    doc.addPage();
    y = margin;
  }
  doc.setDrawColor(16, 185, 129);
  doc.setFillColor(240, 253, 244);
  doc.roundedRect(margin, y, maxWidth, 24, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 95, 70);
  doc.text('TAMPER-EVIDENT CRYPTOGRAPHIC PROOF (WEB CRYPTO SHA-256)', margin + 4, y + 7);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  const hashLines = doc.splitTextToSize(
    `Contract Proof Hash: ${contractProofHash || 'NOT_ATTACHED'}`,
    maxWidth - 8
  );
  doc.text(hashLines, margin + 4, y + 14);

  if (autoDownload) {
    if (typeof onSave === 'function') {
      onSave(filename, doc);
    } else if (typeof doc.save === 'function') {
      doc.save(filename);
    }
  }

  const arrayBuffer = doc.output('arraybuffer');
  const blob = new Blob([arrayBuffer], { type: 'application/pdf' });

  return { filename, blob, arrayBuffer, doc };
}
