/* Astro AI 부가 기능: 마크다운·수식 표시, 스트리밍 해석, 로켓 설계 요약 */

// ---------- 마크다운 · 수식 ----------
const CDN = "https://cdn.jsdelivr.net/npm/";
let libs = null, loading = null;
export function loadRenderer() {
  if (!loading) loading = Promise.all([
    import(CDN + "marked@18.4.4/+esm"), import(CDN + "dompurify@3.5.2/+esm"), import(CDN + "katex@0.19.2/+esm")
  ]).then(([m, p, k]) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = CDN + "katex@0.19.2/dist/katex.min.css"; document.head.append(css);
    libs = { marked: m.marked, purify: p.default, katex: k.default };
  }).catch(() => { loading = null; });
  return loading;
}

// 코드 블록 안의 $ 는 건드리지 않고, 수식만 자리표시자로 바꿈 (마크다운이 \ 와 _ 를 훼손하지 않도록)
export function protectMath(text) {
  const math = [];
  const parts = String(text).split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/);
  const out = parts.map((part, i) => i % 2 ? part : part.replace(
    /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?!\s)((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/g,
    (_, a, b, c, d) => { math.push({ tex: a ?? b ?? c ?? d, display: a !== undefined || b !== undefined }); return `@@MATH${math.length - 1}@@`; }
  )).join("");
  return { out, math };
}

export function renderMarkdown(el, text, onRun, opts) {
  if (!libs) { el.style.whiteSpace = "pre-wrap"; el.textContent = text; return; }
  const { out, math } = protectMath(text);
  const clean = libs.purify.sanitize(libs.marked.parse(out, { gfm: true, breaks: true }),
    { FORBID_TAGS: ["img", "style", "form", "input", "button", "iframe", "video", "audio", "svg"], FORBID_ATTR: ["style"] });
  el.style.whiteSpace = "normal"; el.classList.add("md"); el.innerHTML = clean;
  // 수식: 소독이 끝난 뒤 글자 노드에서만 치환
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) if (walker.currentNode.data.includes("@@MATH")) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    node.data.split(/@@MATH(\d+)@@/).forEach((piece, i) => {
      const m = i % 2 ? math[Number(piece)] : null;
      if (!m) { frag.append(piece); return; }
      const span = document.createElement("span");
      try { libs.katex.render(m.tex, span, { displayMode: m.display, throwOnError: false, trust: false }); }
      catch { span.textContent = m.tex; }
      frag.append(span);
    });
    node.replaceWith(frag);
  }
  el.querySelectorAll("a").forEach(a => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
  el.querySelectorAll("pre > code").forEach(code => {
    const bar = document.createElement("div"); bar.className = "codebar";
    const button = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = () => fn(b); bar.append(b); };
    button("복사", b => navigator.clipboard.writeText(code.textContent).then(() => { b.textContent = "복사됨"; }));
    if (onRun && /language-(python|py)\b/i.test(code.className)) button("▶ 실행", () => onRun(code.textContent));
    if (typeof window !== "undefined" && window.__astroPreview && /language-(html|svg|xml|markup)\b/i.test(code.className)) button("미리보기", () => window.__astroPreview(code.textContent, code.className));
    if (typeof window !== "undefined" && window.__astroMath && /language-(math|mathjs|calc)\b/i.test(code.className)) button("계산", () => window.__astroMath(code));
    code.parentElement.before(bar);
  });
  // 리치 블록(다이어그램·인터랙티브 차트)은 최종 렌더에서만 그린다 (스트리밍 중 깜빡임 방지)
  if (opts && opts.rich && typeof window !== "undefined") {
    el.querySelectorAll("pre > code").forEach(code => {
      const cls = code.className || "";
      if (window.__astroMermaid && /language-mermaid\b/i.test(cls)) window.__astroMermaid(code);
      else if (window.__astroPlotly && /language-(plotly|chartjson)\b/i.test(cls)) window.__astroPlotly(code);
    });
  }
}

// ---------- 스트리밍 (SSE) ----------
export async function readStream(response, on) {
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = "", done = false, truncated = false;
  while (!done) {
    const chunk = await reader.read();
    buffer += decoder.decode(chunk.value || new Uint8Array(), { stream: !chunk.done });
    const lines = buffer.split("\n"); buffer = chunk.done ? "" : lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") { done = true; break; }
      let json; try { json = JSON.parse(data); } catch { continue; }
      if (json.astro) { on.meta(json.astro); continue; }
      if (json.error) throw new Error("AI 응답 중 오류가 발생했습니다.");
      const choice = json.choices?.[0];
      const text = choice?.delta?.content || json.response || "";
      if (choice?.finish_reason === "length") truncated = true;
      if (text) on.text(text); else if (choice?.delta?.reasoning_content || choice?.delta?.reasoning) on.thinking();
    }
    if (chunk.done) break;
  }
  return { complete: done, truncated };
}

// ---------- 로켓 설계 ----------
const round = n => Math.round(n * 1000) / 1000;

export function summarizeCsv(text) {
  const lines = String(text).split(/\r?\n/).filter(l => l.trim());
  const comments = lines.filter(l => l.startsWith("#"));
  const rows = lines.filter(l => !l.startsWith("#"));
  if (!rows.length) return "비행 데이터가 없습니다.";
  const sep = rows[0].includes(";") ? ";" : rows[0].includes("\t") ? "\t" : ",";
  let header = comments.map(l => l.slice(1).trim()).find(l => l.split(sep).length > 1 && /time|시간/i.test(l));
  if (!header && !Number.isFinite(Number(rows[0].split(sep)[0]))) header = rows.shift();
  const names = header ? header.split(sep).map(s => s.trim()) : rows[0].split(sep).map((_, i) => `열${i + 1}`);
  const data = rows.map(r => r.split(sep).map(v => v.trim() === "" ? NaN : Number(v)));
  const out = [`데이터 ${data.length}행`];
  for (let c = 1; c < Math.min(names.length, 12); c++) {
    let max = null, min = null;
    for (const r of data) { if (!Number.isFinite(r[c])) continue; if (!max || r[c] > max[c]) max = r; if (!min || r[c] < min[c]) min = r; }
    if (max) out.push(`${names[c]}: 최대 ${round(max[c])} (t=${round(max[0])}), 최소 ${round(min[c])} (t=${round(min[0])})`);
  }
  const events = comments.filter(l => /event/i.test(l)).slice(0, 20);
  return out.concat(events).join("\n");
}

export function summarizeThrust(text) {
  const rows = String(text).split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith(";"));
  const header = rows.shift() || "";
  let t = 0, f = 0, impulse = 0, peak = 0;
  for (const row of rows) {
    const [nt, nf] = row.split(/\s+/).map(Number);
    if (!Number.isFinite(nt) || !Number.isFinite(nf) || nt < t) break;
    impulse += (nt - t) * (nf + f) / 2; peak = Math.max(peak, nf); t = nt; f = nf;
  }
  if (!t) return "추력 곡선을 읽지 못했습니다.";
  const letter = String.fromCharCode(65 + Math.max(0, Math.ceil(Math.log2(impulse / 2.5) - 1e-9)));
  return `모터 헤더(이름 지름 길이 지연 추진제질량 전체질량 제조사): ${header}\n총 임펄스 ${round(impulse)} N·s (${letter}급), 연소시간 ${round(t)} s, 평균추력 ${round(impulse / t)} N, 최대추력 ${round(peak)} N`;
}

// read(path) → 문자열 또는 null. 설계에서 AI에게 줄 요약과 Python에 넘길 파일을 만듦
export async function buildRocket(manifest, read) {
  const files = [], out = [`[로켓 설계] ${manifest.code || ""} ${manifest.name || ""}`.trim()];
  if (manifest.summary) out.push(manifest.summary);
  if (manifest.description) out.push(String(manifest.description).slice(0, 2000));
  out.push(`좌표 단위: ${manifest.units || "mm"}, 머리 방향: ${manifest.noseAxis || "+z"}`);
  if (manifest.specs?.length) out.push("제원:\n" + manifest.specs.map(s => `- ${s[0]}: ${s[1]}`).join("\n"));
  out.push("부품:\n" + (manifest.parts || []).slice(0, 80).map(p =>
    `- ${p.name} [${p.group || "-"}] 재료=${p.material || "-"} 제작=${p.made || "-"} 개수=${p.copies?.count || p.qty || 1} 위치=${JSON.stringify(p.position || [0, 0, 0])}`).join("\n"));
  const extra = async (path, name, title, summarize) => {
    if (!path) return;
    const text = await read(path);
    if (text == null) { out.push(`${title}: 파일을 읽지 못함 (${path})`); return; }
    files.push({ name, text });
    out.push(`${title} (Python 경로 /astro_input/${name}):\n${summarize(text)}\n앞부분:\n${text.split("\n").slice(0, 8).join("\n")}`);
  };
  await extra(manifest.flight?.file, "sim.csv", "비행 시뮬레이션", summarizeCsv);
  await extra(manifest.motor?.thrust, "thrust.eng", "추력 곡선", summarizeThrust);
  out.push("주의: 위 수치는 설계 파일의 값이며 실측이 아님. 무게중심·압력중심 자료가 없으면 안정성을 추정하지 말고 필요한 값을 요청할 것.");
  return { label: `🚀 ${manifest.code || manifest.name || "로켓 설계"}`, text: out.join("\n"), files };
}
