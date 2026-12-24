import * as Print from 'expo-print';
import QRCode from 'qrcode';
import { Platform } from 'react-native';

async function cardHtml(code: string) {
  const svg = await QRCode.toString(code, { type: 'svg', errorCorrectionLevel: 'Q', margin: 4 });
  // Station codes contain only letters, numbers and dashes, so they are safe to place in HTML.
  return `<!doctype html><html><head><meta charset="utf-8"><title>${code}</title><style>
    body { margin: 0; padding: 20mm; text-align: center; font-family: system-ui, sans-serif; }
    svg { width: 90mm; } h1 { margin: 0; font-size: 40pt; } p { font-size: 16pt; }
  </style></head><body>${svg}<h1>${code}</h1><p>Scan in the app to start playing</p></body></html>`;
}

export async function printStationQr(code: string) {
  const html = await cardHtml(code);
  if (Platform.OS !== 'web') {
    // iOS also rejects when the person closes the print sheet, so this is not shown as an error.
    await Print.printAsync({ html }).catch(() => {});
    return;
  }
  // On web, expo-print can only print the current page, so print the card from its own frame.
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  frame.srcdoc = html;
  frame.onload = () => {
    frame.contentWindow?.addEventListener('afterprint', () => frame.remove());
    frame.contentWindow?.print();
  };
  document.body.append(frame);
}
