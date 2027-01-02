// Pyodide runs in this Web Worker so time.sleep / long loops never freeze the page.
// Main thread can terminate() this worker to stop a run, then creates a fresh one.
"use strict";
var INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
importScripts(INDEX_URL + "pyodide.js");

var pyodide = null;
var stdinQueue = [];
var decoder = new TextDecoder("utf-8");
var outBuf = "", outCls = "", outTimer = null, totalChars = 0;
var MAX_CHARS = 500000;

function flushOut() {
  if (outTimer) { clearTimeout(outTimer); outTimer = null; }
  if (!outBuf) return;
  var text = outBuf, cls = outCls;
  outBuf = "";
  self.postMessage({ type: "out", text: text, cls: cls });
}

function makeWriter(cls) {
  return {
    write: function (buf) {
      var text = decoder.decode(buf, { stream: true });
      if (totalChars > MAX_CHARS) return buf.length; // drop flood output
      totalChars += text.length;
      if (outBuf && outCls !== cls) flushOut();
      outCls = cls;
      outBuf += text;
      // Flush synchronously on newline/CR or large chunks: timers cannot fire
      // while Python blocks this thread (e.g. time.sleep in a clock loop).
      if (/[\n\r\f\x1b]/.test(text) || outBuf.length > 4096) flushOut();
      else if (!outTimer) outTimer = setTimeout(flushOut, 100);
      return buf.length;
    }
  };
}

var FIG_CODE = [
  "import io, base64",
  "_out=[]",
  "try:",
  "    import matplotlib",
  "    matplotlib.use('Agg')",
  "    import matplotlib.pyplot as _plt",
  "    for _n in _plt.get_fignums():",
  "        _f=_plt.figure(_n); _b=io.BytesIO(); _f.savefig(_b,format='png',dpi=110,bbox_inches='tight')",
  "        _out.append(base64.b64encode(_b.getvalue()).decode())",
  "    _plt.close('all')",
  "except Exception:",
  "    pass",
  "_out"
].join("\n");

async function init() {
  self.postMessage({ type: "status", kind: "loading", text: "正在加载 Python…" });
  pyodide = await loadPyodide({ indexURL: INDEX_URL });
  pyodide.setStdout(makeWriter(""));
  pyodide.setStderr(makeWriter("err"));
  // input() reads pre-filled lines sent with each run (no SharedArrayBuffer needed).
  pyodide.setStdin({ stdin: function () { return stdinQueue.length ? stdinQueue.shift() : null; } });
  self.postMessage({ type: "status", kind: "loading", text: "正在加载 numpy 和画图库…" });
  await pyodide.loadPackage(["numpy", "matplotlib"]);
  await pyodide.runPythonAsync("import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as _p; _p.show=lambda *a,**k: None");
  pyodide.globals.set("play_tone", function (freq, dur) {
    self.postMessage({ type: "tone", freq: freq, dur: dur || 0.5 });
  });
  pyodide.globals.set("speak", function (text) {
    self.postMessage({ type: "speak", text: String(text) });
  });
  self.postMessage({ type: "ready" });
}

self.onmessage = async function (e) {
  var msg = e.data || {};
  if (msg.type === "init") {
    try { await init(); }
    catch (err) { self.postMessage({ type: "init-error", message: err && err.message ? err.message : String(err) }); }
  } else if (msg.type === "run") {
    stdinQueue = msg.stdin || [];
    totalChars = 0;
    var failed = false, errMsg = "";
    try {
      await pyodide.runPythonAsync(msg.code);
    } catch (err) {
      failed = true;
      errMsg = err && err.message ? err.message : String(err);
    }
    flushOut();
    var figs = [];
    try {
      var imgs = await pyodide.runPythonAsync(FIG_CODE);
      figs = imgs.toJs(); imgs.destroy();
    } catch (e2) { /* no figures */ }
    flushOut();
    self.postMessage({ type: "done", failed: failed, message: errMsg, figures: figs });
  }
};
