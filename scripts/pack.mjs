// The form pack (JOB-57): every template as an editable Word file plus its PDF, in one ZIP at /downloads/.
// Word files are built from each template page's sheet (headings, fields, line-item tables, totals, signatures),
// so a new template joins the pack without touching this script. Called by scripts/pdf.mjs after the PDFs exist.
import { deflateRawSync } from 'node:zlib';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------- ZIP (store + deflate, fixed timestamps so the same input gives the same bytes) ----------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

// entries: [{ name, data: Buffer }]
export function zip(entries) {
  const DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // 2026-01-01 00:00
  const locals = [], centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const deflated = deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(useDeflate ? 8 : 0, 8); local.writeUInt16LE(DOS_TIME, 10); local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(useDeflate ? 8 : 0, 10); central.writeUInt16LE(DOS_TIME, 12); central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(body.length, 20); central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, body);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + body.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}

// ---------- Reading a template sheet into plain blocks (runs in the page) ----------

export function readSheet() {
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const blocks = [];
  const field = (f) => ({ label: text(f.querySelector('.f__label')), tall: f.classList.contains('f--tall'), wide: f.classList.contains('f--wide') || f.classList.contains('f--tall'), strong: f.classList.contains('f--strong') });
  const walk = (el) => {
    for (const c of el.children) {
      const cl = c.classList;
      if (cl.contains('sheet__head')) blocks.push({ t: 'title', text: text(c.querySelector('.sheet__title')), no: text(c.querySelector('.sheet__no .f__label')) });
      else if (cl.contains('sheet__sec')) walk(c);
      else if (cl.contains('sheet__h')) blocks.push({ t: 'h', text: text(c) });
      else if (cl.contains('fields')) blocks.push({ t: 'fields', cols: getComputedStyle(c).gridTemplateColumns.split(' ').length, items: [...c.querySelectorAll(':scope > .f')].map(field) });
      else if (cl.contains('f')) blocks.push({ t: 'fields', cols: 1, items: [field(c)] });
      else if (c.tagName === 'TABLE') blocks.push({ t: 'table', head: [...c.querySelectorAll('thead th')].map(text), numeric: [...c.querySelectorAll('thead th')].map((th) => th.classList.contains('items__n')), rows: c.querySelectorAll('tbody tr').length });
      else if (cl.contains('sums')) blocks.push({ t: 'sums', rows: [...c.querySelectorAll('.sums__row')].map((r) => ({ label: text(r.querySelector('.f__label')), total: r.classList.contains('sums__row--total') })) });
      else if (cl.contains('sigs')) blocks.push({ t: 'sigs', items: [...c.querySelectorAll('.sig')].map((s) => ({ label: text(s.querySelector('.f__label')), date: s.classList.contains('sig--date') })) });
      else if (cl.contains('sheet__foot')) blocks.push({ t: 'p', text: text(c), small: true });
      else if (text(c)) blocks.push({ t: 'p', text: text(c) });
    }
  };
  walk(document.querySelector('.sheet'));
  return blocks;
}

// ---------- Word (WordprocessingML) ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WIDTH = 10800; // twips inside 0.5 in margins on US Letter (8.5 in - 1 in)
const INK = '111827', GRAY = '4B5563', EDGE = '8A919C';
const run = (t, { b, sz, color } = {}) => `<w:r><w:rPr>${b ? '<w:b/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}${sz ? `<w:sz w:val="${sz}"/>` : ''}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const para = (inner, { before = 0, after = 0, align, keep } = {}) =>
  `<w:p><w:pPr>${keep ? '<w:keepNext/>' : ''}<w:spacing w:before="${before}" w:after="${after}"/>${align ? `<w:jc w:val="${align}"/>` : ''}</w:pPr>${inner}</w:p>`;
const label = (t, { strong, align } = {}) => para(run(t, { sz: 16, color: strong ? INK : GRAY, b: strong }), { before: 40, align });
const border = (side, sz = 6, color = INK) => `<w:${side} w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/>`;
const nil = (side) => `<w:${side} w:val="nil"/>`;
// A table cell. `line` draws the write-on line along its bottom; `all` boxes it (line-item tables).
const cell = (w, inner, { span, shade, line, lineSz, all } = {}) =>
  `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span ? `<w:gridSpan w:val="${span}"/>` : ''}<w:tcBorders>${all ? ['top', 'left', 'bottom', 'right'].map((s) => border(s, 6, EDGE)).join('') : nil('top') + nil('left') + (line ? border('bottom', lineSz || 6) : nil('bottom')) + nil('right')}</w:tcBorders>${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ''}<w:vAlign w:val="bottom"/></w:tcPr>${inner || '<w:p/>'}</w:tc>`;
const row = (cells, height) => `<w:tr><w:trPr><w:cantSplit/>${height ? `<w:trHeight w:val="${height}" w:hRule="atLeast"/>` : ''}</w:trPr>${cells.join('')}</w:tr>`;
const table = (widths, rows, { gap = 0 } = {}) =>
  `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(nil).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="${gap}" w:type="dxa"/><w:right w:w="${gap}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
const spacer = (twips) => para('', { before: twips });
// Columns with a blank gutter column between them, so each write-on line stops short of the next.
const GUTTER = 360;
const columns = (n) => {
  const w = Math.floor((WIDTH - GUTTER * (n - 1)) / n);
  return Array.from({ length: n * 2 - 1 }, (_, i) => (i % 2 ? GUTTER : w));
};

function blockXml(b) {
  switch (b.t) {
    case 'title': {
      const widths = [WIDTH - 3600 - GUTTER, GUTTER, 3600];
      return table(widths, [row([cell(widths[0], para(run(b.text, { b: true, sz: 40 }), { after: 60 }), { line: true, lineSz: 16 }), cell(GUTTER, '', { line: true, lineSz: 16 }), cell(widths[2], label(b.no) + spacer(240), { line: true, lineSz: 16 })])]);
    }
    case 'h': return para(run(b.text.toUpperCase(), { b: true, sz: 18, color: GRAY }), { before: 320, keep: true });
    case 'fields': {
      const cols = Math.max(1, b.cols);
      const widths = columns(cols);
      const rows = [];
      let cur = [];
      const flush = () => {
        if (!cur.length) return;
        while (cur.length < cols) cur.push(null);
        rows.push(row(cur.flatMap((f, i) => {
          const c = f ? cell(widths[i * 2], label(f.label, f) + spacer(260), { line: true }) : cell(widths[i * 2], '');
          return i < cols - 1 ? [c, cell(GUTTER, '')] : [c];
        })));
        cur = [];
      };
      for (const f of b.items) {
        if (f.wide) {
          flush();
          rows.push(row([cell(WIDTH, label(f.label, f) + spacer(f.tall ? 1100 : 260), { line: true, span: widths.length })]));
          continue;
        }
        cur.push(f);
        if (cur.length === cols) flush();
      }
      flush();
      return table(widths, rows);
    }
    case 'table': {
      const narrow = 1600;
      const widths = b.numeric.map((num) => (num ? narrow : 0));
      const wide = b.numeric.filter((num) => !num).length || 1;
      const free = WIDTH - widths.reduce((a, c) => a + c, 0);
      for (let i = 0; i < widths.length; i++) if (!widths[i]) widths[i] = Math.floor(free / wide);
      const head = row(b.head.map((h, i) => cell(widths[i], para(run(h, { b: true, sz: 16 }), { before: 40, after: 40, align: b.numeric[i] ? 'right' : undefined }), { shade: 'F3F4F6', all: true })));
      const empty = row(widths.map((w) => cell(w, '', { all: true })), 400);
      return spacer(120) + table(widths, [head, ...Array(b.rows).fill(empty)], { gap: 80 });
    }
    case 'sums': {
      const widths = [WIDTH - 2600 - GUTTER - 2400, 2400, GUTTER, 2600];
      return table(widths, b.rows.map((r) => row([cell(widths[0], ''), cell(widths[1], para(run(r.label, { b: r.total, sz: r.total ? 20 : 18 }), { align: 'right' })), cell(GUTTER, ''), cell(widths[3], spacer(240), { line: true, lineSz: r.total ? 12 : 6 })])));
    }
    case 'sigs': {
      const widths = [WIDTH - 3200 - GUTTER, GUTTER, 3200];
      const rows = [];
      // Each signature line gets its own row; a date line that follows it sits beside it.
      for (let i = 0; i < b.items.length; i++) {
        const pair = b.items[i].date ? [undefined, b.items[i]] : [b.items[i], b.items[i + 1]?.date ? b.items[++i] : undefined];
        rows.push(row([cell(widths[0], '', { line: !!pair[0] }), cell(GUTTER, ''), cell(widths[2], '', { line: !!pair[1] })], 640));
        rows.push(row([cell(widths[0], pair[0] ? label(pair[0].label) : ''), cell(GUTTER, ''), cell(widths[2], pair[1] ? label(pair[1].label) : '')]));
      }
      return table(widths, rows);
    }
    case 'p': return para(run(b.text, { sz: b.small ? 14 : 18, color: b.small ? '6B7280' : undefined }), { before: b.small ? 240 : 280 });
    default: return '';
  }
}

export function docx(blocks, title) {
  const body = blocks.map(blockXml).join('');
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:color w:val="111827"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title><dc:creator>Jobchit</dc:creator></cp:coreProperties>`;
  return zip([
    { name: '[Content_Types].xml', data: Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`) },
    { name: '_rels/.rels', data: Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`) },
    { name: 'word/_rels/document.xml.rels', data: Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) },
    { name: 'word/document.xml', data: Buffer.from(document) },
    { name: 'word/styles.xml', data: Buffer.from(styles) },
    { name: 'docProps/core.xml', data: Buffer.from(core) },
  ]);
}

const README = (n) => `Jobchit contractor form pack

${n} free change order and estimate forms, each as:
  PDF/   ready to print (US Letter, one page)
  Word/  editable .docx: add your logo, business name and license number, then print or save as PDF

Each form is also free to print or download, one at a time, at https://jobchit.com/templates/
General information, not legal advice. Some states have their own rules for change orders; check with your state licensing board.
`;

// Builds the Word files and the ZIP. `page` is a Playwright page; PDFs must already be in <dir>/templates/.
export async function buildPack({ dir, page, origin, prefix, templates, file }) {
  const entries = [];
  for (const { slug, name } of templates) {
    await page.goto(`${origin}${prefix}templates/${slug}/`, { waitUntil: 'load' });
    const blocks = await page.evaluate(readSheet);
    if (!blocks.some((b) => b.t === 'title')) throw new Error(`${slug}: no sheet title found for the Word file`);
    entries.push({ name: `Word/${slug}.docx`, data: docx(blocks, name) });
    entries.push({ name: `PDF/${slug}.pdf`, data: readFileSync(join(dir, 'templates', `${slug}.pdf`)) });
  }
  entries.unshift({ name: 'README.txt', data: Buffer.from(README(templates.length)) });
  mkdirSync(join(dir, 'downloads'), { recursive: true });
  const out = join(dir, 'downloads', file);
  writeFileSync(out, zip(entries));
  console.log(`PACK ${out} (${templates.length} forms, PDF + Word)`);
}
