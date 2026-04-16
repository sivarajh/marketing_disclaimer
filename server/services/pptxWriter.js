import PptxGenJS from 'pptxgenjs';
import PizZip from 'pizzip';
import { readFileSync } from 'fs';

// Color palette
const SENSITIVITY_COLORS = {
  standard:              { badge: '27AE60', badgeLabel: 'STANDARD' },
  elevated:              { badge: 'E67E22', badgeLabel: 'ELEVATED' },
  requires_legal_review: { badge: 'C0392B', badgeLabel: 'LEGAL REVIEW REQUIRED' },
};

const NAVY = '1A3A5C';
const WHITE = 'FFFFFF';
const LIGHT_BG = 'F7F9FC';
const TEXT_DARK = '1C2B3A';
const TEXT_MUTED = '6B7A8D';

/**
 * Group disclaimers into slides: max 2 per slide if combined text < 600 chars, else 1 per slide.
 */
function groupDisclaimers(list) {
  const groups = [];
  let i = 0;
  while (i < list.length) {
    const a = list[i];
    const b = list[i + 1];
    if (b && (a.disclaimerText.length + b.disclaimerText.length) < 600) {
      groups.push([a, b]);
      i += 2;
    } else {
      groups.push([a]);
      i += 1;
    }
  }
  return groups;
}

/**
 * Build a standalone PPTX containing only the disclaimer slides.
 * Returns a Buffer.
 */
async function buildDisclaimerPptx(disclaimers) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.33" x 7.5"

  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit', month: 'long', year: 'numeric',
  });

  // --- Cover slide ---
  const cover = pptx.addSlide();
  cover.background = { color: NAVY };

  cover.addShape(pptx.ShapeType.rect, {
    x: 0, y: 0, w: '100%', h: 0.08, fill: { color: '2E86AB' },
  });
  cover.addText('Regulatory Disclosures', {
    x: 0.5, y: 2.2, w: 12.33, h: 1.2,
    fontSize: 36, bold: true, color: WHITE, align: 'center',
  });
  cover.addText('& Marketing Disclaimers', {
    x: 0.5, y: 3.2, w: 12.33, h: 0.8,
    fontSize: 24, bold: false, color: 'BDC3C7', align: 'center',
  });
  cover.addText(dateStr, {
    x: 0.5, y: 4.2, w: 12.33, h: 0.45,
    fontSize: 13, color: '7F8C8D', align: 'center',
  });
  cover.addText(
    `${disclaimers.length} disclaimer${disclaimers.length !== 1 ? 's' : ''} attached  ·  AI-assisted drafts — verify with Legal before client delivery`,
    { x: 0.5, y: 6.6, w: 12.33, h: 0.4, fontSize: 9, color: '7F8C8D', align: 'center', italic: true }
  );

  // --- Content slides ---
  const groups = groupDisclaimers(disclaimers);

  for (const group of groups) {
    const slide = pptx.addSlide();
    slide.background = { color: LIGHT_BG };

    // Top header bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0, w: '100%', h: 0.5, fill: { color: NAVY },
    });
    slide.addText('Regulatory Disclosures', {
      x: 0.3, y: 0.1, w: 9, h: 0.3,
      fontSize: 11, color: WHITE, bold: true,
    });
    slide.addText('CONFIDENTIAL — FOR DISCUSSION PURPOSES ONLY', {
      x: 0, y: 0.1, w: 13.03, h: 0.3,
      fontSize: 8, color: 'BDC3C7', align: 'right',
    });

    const slotH = group.length === 1 ? 6.6 : 3.1;

    group.forEach((disc, idx) => {
      const y = 0.65 + idx * (slotH + 0.15);
      const colors = SENSITIVITY_COLORS[disc.sensitivity] || SENSITIVITY_COLORS.standard;

      // Product + country label
      slide.addText(`${disc.product}  |  ${disc.country}`, {
        x: 0.3, y, w: 9.5, h: 0.35,
        fontSize: 11, bold: true, color: TEXT_DARK,
      });

      // Sensitivity badge
      slide.addText(colors.badgeLabel, {
        x: 10.2, y: y + 0.02, w: 2.8, h: 0.3,
        fontSize: 8, bold: true, color: WHITE, align: 'center',
        fill: { color: colors.badge },
        line: { color: colors.badge, width: 0 },
      });

      // Disclaimer text body
      const bodyH = slotH - (disc.regulatoryRefs?.length ? 1.1 : 0.7);
      slide.addText(disc.disclaimerText, {
        x: 0.3, y: y + 0.4, w: 12.73, h: bodyH,
        fontSize: 9.5, color: TEXT_DARK, wrap: true, valign: 'top',
        paraSpaceAfter: 4,
      });

      // Regulatory references
      if (disc.regulatoryRefs?.length) {
        const refsText = `Regulatory references: ${disc.regulatoryRefs.join('  ·  ')}`;
        slide.addText(refsText, {
          x: 0.3, y: y + slotH - 0.55, w: 12.73, h: 0.45,
          fontSize: 8, color: TEXT_MUTED, italic: true, wrap: true,
        });
      }

      // Legal review watermark
      if (disc.sensitivity === 'requires_legal_review') {
        slide.addText('PENDING LEGAL REVIEW', {
          x: 1.5, y: y + slotH / 2 - 0.4, w: 10, h: 0.8,
          fontSize: 28, bold: true, color: 'C0392B', align: 'center',
          rotate: 345, transparency: 65,
        });
      }
    });
  }

  return pptx.write({ outputType: 'nodebuffer' });
}

/**
 * Append disclaimer slides to an existing PPTX file using pizzip ZIP manipulation.
 * Returns a Buffer of the modified PPTX.
 */
export async function appendDisclaimersToFile(originalPath, disclaimers) {
  const disclaimerBuffer = await buildDisclaimerPptx(disclaimers);

  const origBytes = readFileSync(originalPath);
  const origZip = new PizZip(origBytes);
  const newZip = new PizZip(disclaimerBuffer);

  // Find highest existing slide number in original PPTX
  const existingSlideKeys = Object.keys(origZip.files)
    .filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k));
  const maxSlideNum = existingSlideKeys.reduce((max, k) => {
    const n = parseInt(k.match(/slide(\d+)/)[1]);
    return Math.max(max, n);
  }, 0);

  // Get slide keys from new PPTX
  const newSlideKeys = Object.keys(newZip.files)
    .filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)/)[1]);
      const nb = parseInt(b.match(/slide(\d+)/)[1]);
      return na - nb;
    });

  // Track rId assignments
  const rIdMap = [];

  // Find current max rId in presentation.xml.rels
  const presRelsText = origZip.files['ppt/_rels/presentation.xml.rels']?.asText() || '';
  const rIdNums = [...presRelsText.matchAll(/Id="rId(\d+)"/g)].map(m => parseInt(m[1]));
  let maxRId = rIdNums.length ? Math.max(...rIdNums) : 10;

  // Copy each new slide into the original ZIP
  newSlideKeys.forEach((key, idx) => {
    const destSlideNum = maxSlideNum + idx + 1;
    const destKey = `ppt/slides/slide${destSlideNum}.xml`;

    // Copy slide XML
    origZip.file(destKey, newZip.files[key].asNodeBuffer());

    // Copy slide relationship file
    const baseName = key.split('/').pop();
    const relKey = `ppt/slides/_rels/${baseName}.rels`;
    if (newZip.files[relKey]) {
      origZip.file(
        `ppt/slides/_rels/slide${destSlideNum}.xml.rels`,
        newZip.files[relKey].asNodeBuffer()
      );
    }

    maxRId++;
    rIdMap.push({ rId: `rId${maxRId}`, slideNum: destSlideNum });
  });

  // Patch ppt/presentation.xml — add <p:sldId> entries
  let presXml = origZip.files['ppt/presentation.xml'].asText();
  const idMatches = [...presXml.matchAll(/\bid="(\d+)"/g)];
  let maxSldId = idMatches.length
    ? Math.max(...idMatches.map(m => parseInt(m[1])))
    : 255;

  const sldIdInserts = rIdMap.map(({ rId }) => {
    maxSldId++;
    return `<p:sldId id="${maxSldId}" r:id="${rId}"/>`;
  }).join('');

  presXml = presXml.replace('</p:sldIdLst>', `${sldIdInserts}</p:sldIdLst>`);
  origZip.file('ppt/presentation.xml', presXml);

  // Patch ppt/_rels/presentation.xml.rels — add <Relationship> entries
  const relType = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide';
  const relInserts = rIdMap.map(({ rId, slideNum }) =>
    `<Relationship Id="${rId}" Type="${relType}" Target="slides/slide${slideNum}.xml"/>`
  ).join('');

  const patchedRels = presRelsText.replace('</Relationships>', `${relInserts}</Relationships>`);
  origZip.file('ppt/_rels/presentation.xml.rels', patchedRels);

  // Patch [Content_Types].xml — add <Override> entries
  const ctXml = origZip.files['[Content_Types].xml'].asText();
  const slideContentType = 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml';
  const ctInserts = rIdMap.map(({ slideNum }) =>
    `<Override PartName="/ppt/slides/slide${slideNum}.xml" ContentType="${slideContentType}"/>`
  ).join('');
  const patchedCt = ctXml.replace('</Types>', `${ctInserts}</Types>`);
  origZip.file('[Content_Types].xml', patchedCt);

  return origZip.generate({ type: 'nodebuffer', compression: 'DEFLATE' });
}
