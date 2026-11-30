/* Lemon Ear: on-device speech recognition, only used to find WHEN each word is said.
   Runs Whisper (tiny, English) in the browser with Transformers.js. The model is downloaded once
   from Hugging Face and kept in the browser's cache; the audio never leaves the device. */
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";

env.allowLocalModels = false;
const MODEL = "Xenova/whisper-tiny.en";
let asr = null;
// the app asks for 20-second pieces (with 30, the model sometimes skips a whole stretch read over background music)

self.onmessage = async e => {
  const { audio, chunk } = e.data;
  const cl = chunk || 30, st = cl >= 30 ? 5 : 4;
  try {
    if (!asr) {
      const seen = {};
      asr = await pipeline("automatic-speech-recognition", MODEL, {
        progress_callback: p => {
          if (p.status === "progress" && p.total) {
            seen[p.file] = [p.loaded, p.total];
            let a = 0, b = 0; for (const k in seen) { a += seen[k][0]; b += seen[k][1]; }
            self.postMessage({ type: "download", loaded: a, total: b });
          }
        }
      });
    }
    self.postMessage({ type: "step" });
    let out;
    try {
      out = await asr(audio, { return_timestamps: "word", chunk_length_s: cl, stride_length_s: st });
    } catch (err) {
      // some devices fail on word timing: fall back to phrase timing
      out = await asr(audio, { return_timestamps: true, chunk_length_s: cl, stride_length_s: st });
      out.coarse = true;
    }
    self.postMessage({ type: "done", chunks: out.chunks || [], coarse: !!out.coarse });
  } catch (err) {
    self.postMessage({ type: "error", msg: String((err && err.message) || err) });
  }
};
