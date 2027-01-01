"""One voice in, its words out: what was said, and the same in English. Nothing is written to disk, and nothing is kept after the answer."""
import io, json, math, os, re, socket, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
HANDS = max(2, min(8, int(os.environ.get("HANDS") or len(os.sched_getaffinity(0))))); MODEL = None; READY = threading.Event(); ONE = threading.Lock(); waiting = 0

def load():
    global MODEL
    from faster_whisper import WhisperModel
    t = time.time(); m = WhisperModel("/model", device="cpu", compute_type="int8", cpu_threads=HANDS, num_workers=1)
    # listening is the slow part, so the second language is written from what was already heard
    real, seen = m.encode, {}
    def encode(f):
        k = hash(f.tobytes())
        if k not in seen:
            if len(seen) > 6: seen.clear()
            seen[k] = real(f)
        return seen[k]
    m.encode, m.forget = encode, seen.clear; MODEL = m; READY.set(); print("ready to write", HANDS, "hands,", round(time.time() - t, 1), "s to load")

def sound(raw):
    import av, numpy as np
    R = av.AudioResampler(format="s16", layout="mono", rate=16000); out = []
    with av.open(io.BytesIO(raw)) as c:
        for f in c.decode(audio=0): out += [g.to_ndarray() for g in R.resample(f)]
    out += [g.to_ndarray() for g in R.resample(None)]
    return np.concatenate(out, axis=1).flatten().astype(np.float32) / 32768

LOOPS = [re.compile(r"(?<!\S)((?:\S+\s+){%s}?\S+?)([.,!?।]*)(?:\s+\1[.,!?।]*){%d,}(?!\S)" % k) for k in (("0,1", 5), ("2,8", 3))]
def unloop(t): # when a voice stops halfway through a word, the software can get stuck and write the last thing it heard over and over
    for L in LOOPS: t = L.sub(lambda m: m.group(1) + (re.search(r"[.,!?।]*$", m.group(0)).group(0) or m.group(2)), t)
    return t

def hear(audio, lang, task):
    from math import exp
    def go(**k): # nobody says more words than this in the time, so a stuck one stops early and never holds up the next voice
        S, info = MODEL.transcribe(audio, language=lang, task=task, beam_size=5, condition_on_previous_text=False, temperature=0.0, max_new_tokens=min(440, int(min(30, len(audio) / 16000) * 25) + 24), **k); S = list(S)
        return re.sub(r"\s+", " ", re.sub("\ufffd+\\s*$", "", "".join(s.text for s in S))).strip(), S
    T, S = go()
    if S and (unloop(T) != T or max(s.compression_ratio for s in S) > 2.4): T, S = go(no_repeat_ngram_size=8) # once more, and this time it may not say the same thing twice
    n = sum(len(s.tokens) for s in S) or 1
    return unloop(T).replace("\ufffd", ""), exp(sum(s.avg_logprob * len(s.tokens) for s in S) / n) if S else 0.0

def write(raw):
    t0 = time.time(); audio = sound(raw)[:16000 * 75]
    try:
        lang, p, every = MODEL.detect_language(audio); every = dict(every or {})
        if lang == "ur" and p < .85: lang = "hi" # spoken Hindi and Urdu sound alike. Unless it's sure, it writes in Hindi letters
        t1 = time.time(); own, sure = hear(audio, lang, "transcribe"); t2 = time.time(); en = "" if lang == "en" or not own else hear(audio, lang, "translate")[0]; t3 = time.time()
    finally: MODEL.forget()
    own, en = own[:1].upper() + own[1:], en[:1].upper() + en[1:]
    if lang in ("hi", "mr", "ne"): own = re.sub(r"\.(?=\s|$)", "।", own)
    return {"lang": lang, "t": own, "x": en, "sure": round(sure, 3), "sec": round(len(audio) / 16000, 1), "ms": [round((b - a) * 1000) for a, b in ((t0, t1), (t1, t2), (t2, t3))]}

class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"; timeout = 60
    def log_message(self, *a): pass
    def end(self, c, o):
        b = json.dumps(o, ensure_ascii=False).encode(); self.send_response(c); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.send_header("Connection", "close"); self.end_headers(); self.wfile.write(b); self.close_connection = True
    def do_GET(self): self.end(200, {"ready": READY.is_set(), "waiting": waiting})
    def do_POST(self):
        global waiting
        n = int(self.headers.get("Content-Length") or 0)
        if not 0 < n < 4_000_000: return self.end(413, {})
        if waiting >= 6: return self.end(503, {})
        raw = self.rfile.read(n); waiting += 1
        try:
            READY.wait(240)
            with ONE: o = write(raw)
            print("wrote", o["sec"], "s in", round(sum(o["ms"]) / 1000, 1), "s", o["lang"]); self.end(200, o)
        except (BrokenPipeError, ConnectionResetError): pass
        except Exception as e: print("couldn't write one:", type(e).__name__); self.end(422, {})
        finally: waiting -= 1

class S(ThreadingHTTPServer):
    address_family = socket.AF_INET6; daemon_threads = True
    def server_bind(self): self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0); super().server_bind()

def selftest():
    READY.wait()
    for u in os.environ["SELFTEST"].split(","):
        try:
            raw = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "words"}), timeout=30).read()
            with ONE: print("TEST", u.split("/")[-1], json.dumps(write(raw), ensure_ascii=False))
        except Exception as e: print("TEST failed", u, repr(e)[:300])
    print("TEST over")
threading.Thread(target=load, daemon=True).start()
if os.environ.get("SELFTEST"): threading.Thread(target=selftest, daemon=True).start()
S(("::", int(os.environ.get("PORT") or 8080)), H).serve_forever()
