import sharp from 'sharp';
import { getDocumentProxy, getResolvedPDFJS, configureUnPDF } from 'unpdf';

// Ensure unpdf uses the official pdf.js build (works well in Node runtimes).
await configureUnPDF({ pdfjs: () => import('pdfjs-dist') });

/**
 * Given a PDF buffer, return a JPEG Buffer of the best headshot candidate or null.
 * Heuristics:
 *  - ignore tiny images (min side < 120)
 *  - prefer near-square / portrait (aspect between ~0.6 and 1.8)
 *  - score = area * (1 - |1 - aspect|)
 *  - try to avoid gigantic full-page scans (> ~7M px) unless nothing else exists
 */
export async function extractHeadshotFromPdf(pdfBuffer) {
  const pdf = await getDocumentProxy(new Uint8Array(pdfBuffer));
  const pdfjs = await getResolvedPDFJS();
  const candidates = [];

  for (let page = 1; page <= pdf.numPages; page += 1) {
    const currentPage = await pdf.getPage(page);
    const operatorList = await currentPage.getOperatorList();
    const { OPS } = await pdfjs;

    for (let i = 0; i < operatorList.fnArray.length; i += 1) {
      const op = operatorList.fnArray[i];
      if (op !== OPS.paintImageXObject) continue;

      const imageKey = operatorList.argsArray[i][0];
      const image = await new Promise((resolve, reject) => {
        try {
          // Use callback form to wait until the object is resolved by PDF.js internals
          currentPage.objs.get(imageKey, (obj) => resolve(obj));
        } catch (e) {
          reject(e);
        }
      });
      if (!image) continue;

      const width = Number(image.width || 0);
      const height = Number(image.height || 0);
      const rawData = image.data || image?.bitmap?.data;
      if (!width || !height || !rawData) continue;

      const area = width * height;
      const aspect = width / height;
      const minSide = Math.min(width, height);
      const channels = Math.max(1, Math.min(4, Math.round(rawData.length / Math.max(1, area))));

      // filter out tiny icons and extreme shapes
      if (minSide < 120) continue;
      if (aspect < 0.6 || aspect > 1.8) continue;

      // likely a full-page scan (allow only if nothing else exists)
      const likelyFullPageScan = area > 7_000_000;
      const score = area * (1 - Math.abs(1 - aspect));

      candidates.push({
        width,
        height,
        channels,
        data: Buffer.from(rawData),
        area,
        aspect,
        score,
        penalty: likelyFullPageScan ? 0.5 : 1
      });
    }
  }

  if (!candidates.length) return null;

  // Rank: penalize huge scans slightly
  candidates.sort((a, b) => (b.score * b.penalty) - (a.score * a.penalty));
  const chosen = candidates[0];

  // Convert raw pixels to JPEG
  const jpegBuffer = await sharp(chosen.data, {
    raw: { width: chosen.width, height: chosen.height, channels: chosen.channels }
  })
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();

  return {
    buffer: jpegBuffer,
    width: chosen.width,
    height: chosen.height
  };
}

