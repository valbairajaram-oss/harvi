import { apiUrl, beginApiRequest, endApiRequest } from './client';

export interface CalcPdfPayload {
  calculatorTitle: string;
  clientName?: string;
  inputs: { label: string; value: string }[];
  highlights: { label: string; value: string }[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export async function downloadCalculatorPdf(payload: CalcPdfPayload, fileName = 'harvi-calculation.pdf') {
  beginApiRequest();
  try {
    const res = await fetch(apiUrl('/calculators/pdf'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error('Failed to generate PDF');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } finally {
    endApiRequest();
  }
}
