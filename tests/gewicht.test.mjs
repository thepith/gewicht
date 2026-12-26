// Aufruf: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const part = (id, name) => new Function(html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1] + `\nreturn ${name};`)();
const K = part("kern", "Kern"), L = part("lesen", "Lesen");
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} statt ${b}`);
const T0 = +new Date(2025, 0, 1, 7), D = 864e5;
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
const make = (n, f, g = () => null) => Array.from({ length: n }, (_, i) => ({ t: T0 + i * D, kg: f(i), fat: g(i) }));

test("BMI und Einteilung", () => { near(K.bmi(80, 180), 24.69, .01); assert.deepEqual([18.4, 18.5, 24.9, 25, 30].map(K.group), ["Untergewicht", "Normalgewicht", "Normalgewicht", "Übergewicht", "Adipositas"]); });
test("ein einzelner Wert ist der Trend", () => near(K.trend(make(1, () => 80), "kg").last.y, 80, 1e-9));
test("Trend trifft Niveau und Tempo trotz Schwankung", () => { const T = K.trend(make(120, i => 90 - i * .05 + gauss() * .8), "kg"); near(T.last.y, 84.05, .8); near(T.last.v * 7, -.35, .25); assert.ok(K.sure(K.change(T, 91))); near(K.change(T, 91).by, -4.55, 1); });
test("konstantes Gewicht: selten eine sichere Veränderung", () => { let n = 0; for (let k = 0; k < 40; k++) { const T = K.trend(make(90, () => 80 + gauss() * .7), "kg"); if (Math.abs(T.last.v) > 2 * T.last.vsd) n++; } assert.ok(n <= 6, String(n)); });
test("Unsicherheit passt: wahrer Wert liegt meist im Band", () => { let ok = 0; for (let k = 0; k < 60; k++) { const f = i => 80 + 1.5 * Math.sin(i / 40 + k), T = K.trend(make(100, i => f(i) + gauss() * .7), "kg"); if (Math.abs(T.last.y - f(99)) < 2 * T.last.sd) ok++; } assert.ok(ok >= 50, String(ok)); });
test("Ausreißer verschiebt den Trend nicht", () => { const T = K.trend(make(30, i => i === 20 ? 28 : 82), "kg"); near(T.last.y, 82, .01); assert.ok(T.raw[20].out); });
test("lange Lücke wird nicht überbrückt", () => { const E = [...make(10, () => 80), ...make(10, () => 85).map(e => ({ ...e, t: e.t + 300 * D }))], T = K.trend(E, "kg"); assert.ok(K.at(T, T.from + 150).gap); near(T.last.y, 85, .5); });
test("Ziel: Datum nur bei passender Richtung", () => { const T = K.trend(make(120, i => 90 - i * .05 + gauss() * .3), "kg"); near(K.until(T, 80), 80, 25); assert.equal(K.until(T, 95), null); });
test("Fettmasse und übrige Masse ergeben das Gewicht", () => { const E = make(30, () => 80, () => 20), m = K.mass(K.trend(E, "kg"), K.trend(E, "fat"), K.day(E[29].t)); near(m.fat, 16, 1e-6); near(m.lean, 64, 1e-6); });

const rec = (type, unit, value, date, more = "") => ` <Record type="HKQuantityTypeIdentifier${type}" sourceName="Waage &quot;X&quot;" device="&lt;&lt;HKDevice: 0x1>, name:Y>" unit="${unit}" creationDate="${date}" startDate="${date}" endDate="${date}" value="${value}"${more}\n`;
const A = "2025-03-01 07:00:00 +0100", XML = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE HealthData [\n<!ELEMENT Record (MetadataEntry*)>\n]>\n<HealthData locale="de_DE">\n` + rec("Height", "cm", 181, A, "/>") + rec("BodyMassIndex", "count", 24, A, "/>") +
  rec("BodyMass", "kg", 81.234, A, ">\n  <MetadataEntry key=\"ä\" value=\"1\"/>\n </Record>") + rec("BodyMass", "kg", 81.234, "2025-03-01 07:00:20 +0100", "/>") + rec("BodyFatPercentage", "%", 0.213, "2025-03-01 07:00:05 +0100", "/>") +
  rec("BodyMass", "lb", 180, "2025-03-02 07:00:00 +0100", "/>") + rec("BodyFatPercentage", "%", 0.2, "2025-03-05 07:00:00 +0100", "/>") + rec("StepCount", "count", 5, A, "/>") + "<Workout/>".repeat(500) + "</HealthData>";
const check = r => { assert.equal(r.height, 181); assert.deepEqual(r.entries, [{ t: Date.parse("2025-03-01T07:00:00+01:00"), kg: 81.23, fat: 21.3, note: "" }, { t: Date.parse("2025-03-02T07:00:00+01:00"), kg: 81.65, fat: null, note: "" }, { t: Date.parse("2025-03-05T07:00:00+01:00"), kg: null, fat: 20, note: "" }]); };
test("Health: jede Stückelung liefert dasselbe", () => { for (const n of [1, 7, 64, 333, 1e6]) { const s = L.scanner(); for (let i = 0; i < XML.length; i += n) s.push(XML.slice(i, i + n)); check(s.end()); } });
function zip(files) {
  const out = [], dir = []; let at = 0;
  for (const [name, txt] of files) { const n = Buffer.from(name), raw = Buffer.from(txt), d = deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(n.length, 26); // Größen fehlen hier, wie beim iPhone
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    out.push(h, n, d); dir.push(c, n); at += 30 + n.length + d.length; }
  const cd = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16);
  return new Blob([...out, cd, e]);
}
test("Health: ZIP und entpackte XML", async () => { check(await L.health(zip([["apple_health_export/export_cda.xml", "x".repeat(99999)], ["apple_health_export/Export.xml", XML]]))); check(await L.health(new Blob([XML]))); await assert.rejects(L.health(zip([["a.txt", "x"]])), /leer/); });
test("Zusammenführen: nichts doppelt, Fett ergänzt, Gelöschtes bleibt weg", () => {
  const a = { t: T0, kg: 80, fat: null, note: "n" }, b = { t: T0 + D, kg: 81, fat: 20, note: "" }, c = { t: T0 + 2 * D, kg: 82, fat: null, note: "" };
  const r = L.merge([a], [{ ...a, fat: 19, note: "" }, b, c], [L.key(c)]); assert.deepEqual([r.added, r.filled, r.skipped], [1, 1, 1]); assert.equal(r.entries[0].note, "n"); assert.equal(r.entries[0].fat, 19);
  const s = L.merge(r.entries, [a, b]); assert.deepEqual([s.added, s.filled, s.skipped], [0, 0, 2]);
});
test("CSV", () => { const r = L.csv('\ufeffZeit;Gewicht (kg);Körperfett (%);Notiz\r\n2025-01-02 07:30;80,5;21,2;"a ""b"";c"\r\n03.01.2025;81\r\n31.02.2025;80\r\n04.01.2025;8000'); assert.deepEqual(r.bad, [4, 5]); assert.equal(r.entries.length, 2); assert.equal(r.entries[0].note, 'a "b";c'); assert.equal(r.entries[0].kg, 80.5); assert.equal(r.entries[1].t, +new Date(2025, 0, 3, 8)); });
