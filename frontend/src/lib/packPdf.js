import { jsPDF } from "jspdf";

const LOGO = "https://customer-assets-0z36b82j.emergentagent.net/job_dalla-a-alla-z-1--969mlcfq/artifacts/2b81c75a8e457b35_Gemini_Generated_Image_vqzfj5vqzfj5vqzf.png";
const PINK = [239, 77, 180];
const BLUE = [76, 170, 201];
const NAVY = [16, 27, 69];

const toDataUrl = async (url) => {
  const blob = await (await fetch(url)).blob();
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
};

export async function downloadPackPdf({ title, sections, notice, fileName }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const L = 18;
  const R = 192;
  let y = 18;
  const ensure = (h) => { if (y + h > 280) { doc.addPage(); y = 18; } };

  try {
    doc.addImage(await toDataUrl(LOGO), "PNG", L, y - 4, 22, 16);
  } catch (e) { /* logo facoltativo */ }
  doc.setFont("times", "normal");
  doc.setFontSize(15);
  let x = L + 25;
  [["Alice ", BLUE], ["NowHere ", PINK], ["Project", BLUE]].forEach(([t, col]) => {
    doc.setTextColor(...col);
    doc.text(t, x, y + 6);
    x += doc.getTextWidth(t);
  });
  y += 22;
  doc.setTextColor(...NAVY);
  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.splitTextToSize(title, R - L).forEach((line) => { doc.text(line, L, y); y += 9; });
  y += 2;

  let anyAffiliate = false;
  sections.filter((s) => s.items?.length).forEach((s) => {
    ensure(18);
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...PINK);
    doc.text(`${s.title || "Varie"}  (${s.items.length})`, L, y);
    doc.setDrawColor(...PINK);
    doc.line(L, y + 2, R, y + 2);
    y += 9;
    s.items.forEach((it) => {
      const note = it.note ? doc.splitTextToSize(it.note, R - L - 10) : [];
      ensure(8 + note.length * 4.5 + (it.affiliate_url ? 5 : 0));
      doc.setDrawColor(...NAVY);
      doc.rect(L, y - 3.6, 4, 4);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...NAVY);
      doc.text(it.name || "Oggetto", L + 8, y);
      y += 5;
      if (note.length) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9.5);
        doc.setTextColor(90, 96, 120);
        note.forEach((line) => { doc.text(line, L + 8, y); y += 4.5; });
      }
      if (it.affiliate_url) {
        anyAffiliate = true;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(...PINK);
        doc.textWithLink("Dove comprarlo >", L + 8, y, { url: it.affiliate_url });
        y += 5;
      }
      y += 2.5;
    });
  });

  if (anyAffiliate && notice) {
    ensure(14);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(110, 110, 130);
    doc.splitTextToSize(notice, R - L).forEach((line) => { doc.text(line, L, y); y += 4; });
  }
  doc.save(fileName);
}
