import { jsPDF } from 'jspdf';
import { Patient, Encounter, Recording } from '../types/stethonova';

export interface GenerateReportOptions {
  patient: Patient;
  encounter: Encounter;
  recording: Recording;
}

/**
 * Generates an authentic clinical PDF report and provides native sharing or direct download
 */
export async function generateClinicalReportPdf(options: GenerateReportOptions): Promise<{ blob: Blob; filename: string }> {
  const { patient, encounter, recording } = options;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // Header Background Banner
  doc.setFillColor(21, 101, 216); // #1565D8 Primary Blue
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Brand Titles
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('STETHONOVA AI', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(234, 243, 255);
  doc.text('Smart Listening. Clearer Insights. | Clinical Auscultation Report', margin, 20);

  // Encounter Date & Report ID (Top Right)
  const reportDateStr = new Date(recording.timestamp).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  doc.setFontSize(8.5);
  doc.text(`Encounter: ${reportDateStr}`, pageWidth - margin, 13, { align: 'right' });
  doc.text(`Ref ID: ${recording.id.toUpperCase().slice(0, 16)}`, pageWidth - margin, 20, { align: 'right' });

  let y = 35;

  // Fictional Demo Banner if applicable
  if (patient.isFictionalDemo || recording.source === 'demo') {
    doc.setFillColor(254, 244, 235); // orange soft
    doc.setDrawColor(242, 140, 40); // orange border
    doc.roundedRect(margin, y, contentWidth, 8, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(180, 83, 9);
    doc.text('DEMO RECORD – FICTIONAL PATIENT DATA (FOR PROTOTYPE EVALUATION ONLY)', pageWidth / 2, y + 5.5, { align: 'center' });
    y += 12;
  }

  // Patient Demographics Section Card
  doc.setFillColor(246, 249, 252);
  doc.setDrawColor(221, 230, 240);
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 36, 59);
  doc.text('Patient Demographics', margin + 4, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(88, 103, 125);

  const col1 = margin + 4;
  const col2 = margin + 55;
  const col3 = margin + 115;

  doc.text('Patient Name:', col1, y + 14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 36, 59);
  doc.text(patient.name, col1 + 22, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(88, 103, 125);
  doc.text('Patient ID:', col1, y + 21);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 36, 59);
  doc.text(patient.displayId, col1 + 22, y + 21);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(88, 103, 125);
  doc.text('Age / Sex:', col2, y + 14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 36, 59);
  doc.text(`${patient.age} yrs / ${patient.sex}`, col2 + 20, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(88, 103, 125);
  doc.text('Location:', col2, y + 21);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 36, 59);
  doc.text(patient.location, col2 + 20, y + 21);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(88, 103, 125);
  doc.text('Medical History:', col3, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(20, 36, 59);
  doc.text(patient.medicalHistory.join(', ') || 'None documented', col3 + 26, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(88, 103, 125);
  doc.text('Allergies:', col3, y + 21);
  doc.setTextColor(20, 36, 59);
  doc.text(patient.allergies.join(', ') || 'NKDA', col3 + 26, y + 21);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(88, 103, 125);
  doc.text('Visit Encounter:', col1, y + 28);
  doc.setTextColor(20, 36, 59);
  doc.text(encounter.title, col1 + 24, y + 28);

  y += 39;

  // Recording Acquisition Details Card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(221, 230, 240);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(20, 36, 59);
  doc.text('Auscultation Acquisition Details', margin + 4, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(88, 103, 125);

  const examTypeStr = recording.examType === 'heart' ? 'Cardiac Phonocardiogram (PCG)' : 'Pulmonary Auscultation';
  doc.text(`Exam Mode: ${examTypeStr}`, col1, y + 13);
  doc.text(`Anatomical Site: ${recording.siteLabel}`, col1, y + 19);

  const sourceLabels: Record<string, string> = {
    demo: 'Demo Synthetic Fixture',
    web_ble: 'ESP32 Web Bluetooth LE',
    native_ble: 'ESP32 Native Bluetooth LE',
    wifi: 'ESP32 Wi-Fi WebSocket Stream',
  };
  doc.text(`Data Source: ${sourceLabels[recording.source] || recording.source}`, col2 + 10, y + 13);
  doc.text(`Duration: ${recording.durationSeconds}s | Sample Rate: ${recording.sampleRate} Hz`, col2 + 10, y + 19);

  if (recording.isIncomplete) {
    doc.setTextColor(220, 38, 38);
    doc.setFont('helvetica', 'bold');
    doc.text('Status: Incomplete (Stream interrupted)', col3, y + 13);
  } else {
    doc.setTextColor(22, 132, 91);
    doc.setFont('helvetica', 'bold');
    doc.text('Status: Complete (Preserved)', col3, y + 13);
  }

  y += 28;

  // Waveform Section: Phonocardiogram (PCG) Snapshot
  doc.setFillColor(246, 249, 252);
  doc.setDrawColor(221, 230, 240);
  doc.roundedRect(margin, y, contentWidth, 54, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(20, 36, 59);
  doc.text('Phonocardiogram (PCG) Acoustic Tracing', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(88, 103, 125);
  doc.text('Amplitude (relative acoustic energy)', margin + 4, y + 11);
  doc.text(`Filter Applied: ${recording.appliedFilter.toUpperCase()}`, pageWidth - margin - 4, y + 6, { align: 'right' });

  // Draw Waveform Grid & Axis
  const chartX = margin + 8;
  const chartY = y + 14;
  const chartW = contentWidth - 16;
  const chartH = 32;
  const midY = chartY + chartH / 2;

  // Background grid
  doc.setDrawColor(225, 232, 240);
  doc.setLineWidth(0.2);
  for (let gridX = chartX; gridX <= chartX + chartW; gridX += chartW / 10) {
    doc.line(gridX, chartY, gridX, chartY + chartH);
  }
  doc.line(chartX, chartY, chartX + chartW, chartY);
  doc.line(chartX, midY, chartX + chartW, midY);
  doc.line(chartX, chartY + chartH, chartX + chartW, chartY + chartH);

  // Draw PCG Waveform Vector Lines
  const peaks = recording.waveformPeaks || [];
  if (peaks.length > 1) {
    doc.setDrawColor(21, 101, 216); // #1565D8
    doc.setLineWidth(0.35);

    const step = chartW / (peaks.length - 1);
    for (let i = 0; i < peaks.length; i++) {
      const px = chartX + i * step;
      const amp = Math.min(1.0, peaks[i]);
      const peakHeight = (amp * (chartH - 4)) / 2;

      // Draw top and bottom envelope reflections
      doc.line(px, midY - peakHeight, px, midY + peakHeight);
    }
  }

  // Time Axis Labels
  doc.setFontSize(7);
  doc.setTextColor(140, 153, 169);
  doc.text('0.0s', chartX, chartY + chartH + 3.5);
  doc.text(`${(recording.durationSeconds / 2).toFixed(1)}s`, chartX + chartW / 2, chartY + chartH + 3.5, { align: 'center' });
  doc.text(`${recording.durationSeconds.toFixed(1)}s`, chartX + chartW, chartY + chartH + 3.5, { align: 'right' });

  y += 58;

  // Signal Quality & Measurements Card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(221, 230, 240);
  doc.roundedRect(margin, y, contentWidth, 32, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(20, 36, 59);
  doc.text('Signal Quality & Auscultation Metrics', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(88, 103, 125);

  const q = recording.signalQuality;
  doc.text(`Quality Assessment: ${q.score.toUpperCase()}`, col1, y + 13);
  doc.text(`Signal-to-Noise Ratio: ${q.snrDb} dB`, col1, y + 19);
  doc.text(`Input Clipping: ${q.clippingPercentage}%`, col1, y + 25);

  // Heart Rate Calculation
  doc.text('Heart Rate Measurement:', col2 + 10, y + 13);
  doc.setFont('helvetica', 'bold');
  if (recording.estimatedHeartRate) {
    doc.setTextColor(20, 36, 59);
    doc.text(`${recording.estimatedHeartRate} BPM`, col2 + 55, y + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(88, 103, 125);
    doc.text(`Source: ${recording.heartRateSource || 'PCG Envelope Detection'}`, col2 + 10, y + 18);
  } else {
    doc.setTextColor(88, 103, 125);
    doc.text('--', col2 + 55, y + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('Source: Non-cardiac or insufficient PCG signal', col2 + 10, y + 18);
  }

  doc.setFontSize(8);
  doc.setTextColor(88, 103, 125);
  doc.text(`Quality Note: ${q.message}`, col2 + 10, y + 25);

  y += 36;

  // Clinician Notes & Findings
  doc.setFillColor(246, 249, 252);
  doc.setDrawColor(221, 230, 240);
  doc.roundedRect(margin, y, contentWidth, 54, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(20, 36, 59);
  doc.text('Clinician Observations & Analysis Findings', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 36, 59);

  doc.text('Clinician Notes:', margin + 4, y + 12);
  const splitNotes = doc.splitTextToSize(recording.notes || encounter.clinicianNotes || 'None documented.', contentWidth - 8);
  doc.setTextColor(88, 103, 125);
  doc.text(splitNotes, margin + 4, y + 17);

  // Analysis block
  const analysisY = y + 26;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  if (recording.analysis) {
    const isDemoAnalysis = recording.analysis.status === 'sample_demo';
    doc.setTextColor(isDemoAnalysis ? 242 : 21, isDemoAnalysis ? 140 : 101, isDemoAnalysis ? 40 : 216);
    doc.text(`[${recording.analysis.headline}]`, margin + 4, analysisY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(88, 103, 125);
    let findingText = '';
    if (recording.analysis.observations && recording.analysis.observations.length > 0) {
      findingText = recording.analysis.observations.map((o) => `• ${o.title}: ${o.detail}`).join('\n');
    } else {
      findingText = 'No automated findings registered for this recording.';
    }
    const splitFindings = doc.splitTextToSize(findingText, contentWidth - 8);
    doc.text(splitFindings, margin + 4, analysisY + 5);
  } else {
    doc.setTextColor(88, 103, 125);
    doc.text('AI Analysis: Not requested for this recording.', margin + 4, analysisY);
  }

  // Clinical Review Disclaimer Badge
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(140, 153, 169);
  doc.text(
    'Prototype – clinician review required. Not an FDA/CE cleared diagnostic device. All acoustic interpretations must be verified by a licensed clinician.',
    pageWidth / 2,
    y + 50,
    { align: 'center' }
  );

  // MANDATORY DEVELOPER CREDIT FOOTER
  // Exactly: DEVELOPED BY HARI BOT & BUSINESS SOLUTIONS
  doc.setDrawColor(221, 230, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 36, 59); // Primary text
  doc.text('DEVELOPED BY HARI BOT & BUSINESS SOLUTIONS', pageWidth / 2, pageHeight - 8.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(88, 103, 125);
  doc.text(`Report Generated: ${new Date().toLocaleString()}`, margin, pageHeight - 8.5);
  doc.text('Page 1 of 1', pageWidth - margin, pageHeight - 8.5, { align: 'right' });

  const pdfBlob = doc.output('blob');
  const safeName = patient.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const filename = `stethonova-${safeName}-${recording.site}-${new Date().toISOString().slice(0, 10)}.pdf`;

  return { blob: pdfBlob, filename };
}

/**
 * Shares report via Web Share API if supported, or triggers immediate browser download
 */
export async function exportOrShareReportPdf(options: GenerateReportOptions): Promise<void> {
  const { blob, filename } = await generateClinicalReportPdf(options);

  // Check if Web Share API with files is supported
  const file = new File([blob], filename, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `STETHONOVA AI Report - ${options.patient.name}`,
        text: `Clinical Auscultation Report (${options.recording.siteLabel})`,
        files: [file],
      });
      return;
    } catch (e: unknown) {
      if (e instanceof Error && e.name === 'AbortError') {
        return; // User cancelled share sheet
      }
      // Fallback to direct download
    }
  }

  // Standard browser file download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}
