import React, { useRef, useCallback } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface TaxExportProps {
  resultsContentRef: React.RefObject<HTMLDivElement | null>;
  disabled?: boolean;
}

export function TaxExport({ resultsContentRef, disabled }: TaxExportProps) {
  const generatePDF = useCallback(async () => {
    const el = resultsContentRef.current;
    if (!el || disabled) return;

    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });

    const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 36;
    const contentWidth = pageWidth - margin * 2;
    const scale = contentWidth / canvas.width;
    const title = 'Relatório de Planejamento Tributário';
    const nowStr = new Date().toLocaleString('pt-BR');

    let renderedPx = 0;
    const sliceHeightPx = Math.floor((pageHeight - margin * 2) / scale);
    let firstPage = true;
    let cursorY = margin + 40;

    while (renderedPx < canvas.height) {
      const remainingPx = canvas.height - renderedPx;
      const currentSlicePx = Math.min(sliceHeightPx, remainingPx);
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = currentSlicePx;
      const ctx = sliceCanvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(
          canvas,
          0,
          renderedPx,
          canvas.width,
          currentSlicePx,
          0,
          0,
          canvas.width,
          currentSlicePx
        );
      }
      const sliceImgData = sliceCanvas.toDataURL('image/png', 1.0);
      const sliceHeightPt = currentSlicePx * scale;

      if (firstPage) {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(14);
        pdf.text(title, margin, margin + 8);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        pdf.text(`Gerado em: ${nowStr}`, margin, margin + 24);
        pdf.addImage(sliceImgData, 'PNG', margin, cursorY, contentWidth, sliceHeightPt);
        firstPage = false;
      } else {
        pdf.addPage();
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.text(title, margin, margin + 6);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        pdf.text(`Gerado em: ${nowStr}`, margin, margin + 20);
        pdf.addImage(sliceImgData, 'PNG', margin, margin + 30, contentWidth, sliceHeightPt);
      }
      renderedPx += currentSlicePx;
      cursorY = margin + 30;
    }

    pdf.save('planejamento-tributario.pdf');
  }, [resultsContentRef, disabled]);

  const generateHTML = useCallback(() => {
    const el = resultsContentRef.current;
    if (!el || disabled) return;

    const clone = el.cloneNode(true) as HTMLDivElement;
    clone.querySelectorAll('button').forEach((btn) => btn.remove());
    clone.querySelectorAll('[class*="details"]').forEach((box) => {
      (box as HTMLElement).classList.remove('hidden');
      (box as HTMLElement).style.display = 'block';
    });

    const content = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Planejamento Tributário</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    body { font-family: 'Inter', sans-serif; }
    .card { background-color: #fff; border-radius: 0.75rem; box-shadow: 0 10px 15px -3px rgba(0,0,0,.1); }
    .report-section h4 { font-size: 1.1rem; font-weight: 600; color: #3730a3; margin-top: 1rem; border-bottom: 2px solid #c7d2fe; padding-bottom: .5rem; }
    .report-section .highlight { font-weight: 600; color: #4338ca; }
    .results-table th, .results-table td { border-bottom: 1px solid #e5e7eb; }
  </style>
</head>
<body class="bg-slate-100 p-4 md:p-8">
  <div class="card w-full max-w-5xl p-6 md:p-8 mx-auto">
    <div class="text-center mb-8">
      <h1 class="text-2xl md:text-3xl font-bold text-slate-800">Relatório de Planejamento Tributário</h1>
    </div>
    ${clone.innerHTML}
  </div>
</body>
</html>`;

    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'planejamento-tributario.html';
    a.click();
    URL.revokeObjectURL(url);
  }, [resultsContentRef, disabled]);

  return (
    <div className="text-center flex items-center justify-center gap-3 flex-wrap pt-4">
      <button
        type="button"
        onClick={generateHTML}
        disabled={disabled}
        className="font-semibold py-2.5 px-4 rounded-lg bg-slate-600 text-white hover:bg-slate-700 disabled:opacity-50 transition-colors"
      >
        Gerar Arquivo (HTML)
      </button>
      <button
        type="button"
        onClick={generatePDF}
        disabled={disabled}
        className="font-semibold py-2.5 px-4 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
      >
        Gerar PDF
      </button>
    </div>
  );
}
