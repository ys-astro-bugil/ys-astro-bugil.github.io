import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

const safePostMessage = self.postMessage.bind(self);
let pyodidePromise;
function getPyodide() {
  if (!pyodidePromise) pyodidePromise = loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/" });
  return pyodidePromise;
}

function collectFiles(pyodide, root) {
  const files = [];
  const visit = (directory) => {
    for (const name of pyodide.FS.readdir(directory)) {
      if (name === "." || name === "..") continue;
      const path = `${directory}/${name}`;
      const stat = pyodide.FS.stat(path);
      if (pyodide.FS.isDir(stat.mode)) visit(path);
      else {
        const stat = pyodide.FS.stat(path);
        const remaining = 24 * 1024 * 1024 - files.reduce((n, f) => n + f.data.byteLength, 0);
        if (stat.size > 12 * 1024 * 1024 || stat.size > remaining || files.length >= 20) continue;
        const data = pyodide.FS.readFile(path);
        const extension = name.split(".").pop().toLowerCase();
        const mime = ({ png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", csv: "text/csv", json: "application/json", txt: "text/plain", svg: "image/svg+xml", pdf: "application/pdf", html: "text/html", ipynb: "application/x-ipynb+json" })[extension] || "application/octet-stream";
        files.push({ name, mime, data: data.slice() });
      }
    }
  };
  try { visit(root); } catch { /* no output artifacts */ }
  return files;
}

self.onmessage = async (event) => {
  const { id, python } = event.data || {};
  const stdout = [];
  const stderr = [];
  try {
    const pyodide = await getPyodide();
    const sourceCode = String(python || "");
    try { await pyodide.loadPackagesFromImports(sourceCode); }
    catch (error) { stderr.push("기본 패키지 자동 로드 경고: " + (error?.message || String(error))); }
    // Install selected pure-Python extras on demand when the package is not part of Pyodide's bundled set.
    const pypiMap = { sympy:"sympy", plotly:"plotly", seaborn:"seaborn", networkx:"networkx", openpyxl:"openpyxl", PIL:"pillow", yaml:"pyyaml", bs4:"beautifulsoup4", dateutil:"python-dateutil", tabulate:"tabulate", markdown:"markdown", jsonschema:"jsonschema", pytz:"pytz", regex:"regex", rich:"rich", pint:"pint", uncertainties:"uncertainties", statsmodels:"statsmodels", docx:"python-docx", pptx:"python-pptx", odf:"odfpy", pypdf:"pypdf", reportlab:"reportlab", markdown2:"markdown2", attrs:"attrs", dateparser:"dateparser", humanize:"humanize", toml:"toml", tomli:"tomli", xmltodict:"xmltodict", lxml:"lxml", control:"control", ambiance:"ambiance" };
    const imports = new Set();
    for (const match of sourceCode.matchAll(/^\s*(?:from\s+([A-Za-z_][\w.]*)\s+import|import\s+([A-Za-z_][\w.]*))/gm)) imports.add((match[1] || match[2]).split(".")[0]);
    const pipTargets = [...imports].filter(name => pypiMap[name]).map(name => pypiMap[name]);
    if (pipTargets.length) {
      try {
        await pyodide.loadPackage("micropip");
        pyodide.globals.set("__astro_pip_targets", JSON.stringify(pipTargets));
        await pyodide.runPythonAsync("import json, micropip\nawait micropip.install(json.loads(__astro_pip_targets), keep_going=True)");
      } catch (error) { /* bundled packages remain available even if an optional PyPI extra cannot be fetched */ }
    }
    // Restrict ambient browser capabilities before executing user-supplied code.
    // This is defense-in-depth inside a dedicated Worker, not a hardened security boundary.
    // Preserve only a private postMessage closure for returning results to the host page.
    for (const capability of [
      "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "Worker", "SharedWorker",
      "importScripts", "BroadcastChannel", "indexedDB", "caches", "postMessage", "close", "onmessage"
    ]) {
      try { Object.defineProperty(self, capability, { value: undefined, configurable: false, writable: false }); }
      catch { try { self[capability] = undefined; } catch {} }
    }
    pyodide.setStdout({ batched: (line) => stdout.push(line) });
    pyodide.setStderr({ batched: (line) => stderr.push(line) });
    pyodide.FS.mkdirTree("/astro_output");
    pyodide.FS.mkdirTree("/astro_input");
    const cleanDir = (directory) => {
      for (const name of pyodide.FS.readdir(directory)) {
        if (name === "." || name === "..") continue;
        const path = `${directory}/${name}`; const stat = pyodide.FS.stat(path);
        try { if (pyodide.FS.isDir(stat.mode)) pyodide.FS.rmdir(path); else pyodide.FS.unlink(path); } catch { /* worker is recreated for each run */ }
      }
    };
    cleanDir("/astro_output"); cleanDir("/astro_input");
    const inputNames = [];
    for (const file of (Array.isArray(event.data?.files) ? event.data.files.slice(0, 8) : [])) {
      const name = String(file?.name || "input.bin").split(/[\\/]/).pop().replace(/[^\p{L}\p{N}._-]/gu, "_").slice(0, 100) || "input.bin";
      const bytes = file?.data instanceof Uint8Array ? file.data : new Uint8Array(file?.data || []);
      if (bytes.byteLength > 12 * 1024 * 1024) continue;
      pyodide.FS.writeFile(`/astro_input/${name}`, bytes);
      inputNames.push(name);
    }
    pyodide.globals.set("ASTRO_OUTPUT_DIR", "/astro_output");
    pyodide.globals.set("ASTRO_INPUT_DIR", "/astro_input");
    pyodide.globals.set("ASTRO_INPUT_FILES", JSON.stringify(inputNames));
    const wrapped = `
import os, sys, json, traceback
os.environ["MPLBACKEND"] = "Agg"
import warnings
warnings.filterwarnings("ignore", message=".*non-interactive.*")
os.makedirs(ASTRO_OUTPUT_DIR, exist_ok=True)
os.makedirs(ASTRO_INPUT_DIR, exist_ok=True)
print("[Astro AI] 브라우저 Python 준비 완료")
print("[입력 파일] " + (", ".join(json.loads(ASTRO_INPUT_FILES)) if json.loads(ASTRO_INPUT_FILES) else "없음"))
print("[폴더] 입력: /astro_input/ · 출력: /astro_output/")
${String(python || "")}
`;
    let result = "";
    try {
      const value = await pyodide.runPythonAsync(wrapped);
      if (value !== undefined && value !== null) result = String(value);
      if (value && typeof value.destroy === "function") value.destroy();
    } catch (error) {
      stderr.push(error?.message || String(error));
    }
    // 화면이 없으므로 열린 matplotlib 그림을 파일로 저장
    try {
      await pyodide.runPythonAsync(`
import sys as _s
if "matplotlib.pyplot" in _s.modules:
    _p = _s.modules["matplotlib.pyplot"]
    for _n in _p.get_fignums():
        _p.figure(_n).savefig(f"/astro_output/figure_{_n}.png", dpi=130, bbox_inches="tight")
`);
    } catch (error) { stderr.push("그래프 저장 실패: " + (error?.message || error)); }
    const files = collectFiles(pyodide, "/astro_output");
    safePostMessage({ id, result, stdout: stdout.join("\n"), stderr: stderr.join("\n"), files }, files.map(f => f.data.buffer));
  } catch (error) {
    safePostMessage({ id, error: error?.message || String(error) });
  }
};
