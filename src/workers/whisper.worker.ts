import { env, pipeline } from '@huggingface/transformers';

// Ensure WASM works without COOP/COEP (SharedArrayBuffer) headers on GitHub Pages & plain Nginx
env.allowRemoteModels = true;
if (env.backends?.onnx?.wasm) {
  if (typeof self !== 'undefined' && !self.crossOriginIsolated) {
    env.backends.onnx.wasm.numThreads = 1;
  }
}

type TranscriberFn = (
  audio: Float32Array,
  options?: Record<string, unknown>
) => Promise<{ text?: string } | Array<{ text?: string }>>;

let currentModelId: string | null = null;
let transcriber: TranscriberFn | null = null;
let loadingPromise: Promise<TranscriberFn> | null = null;

async function hasWebGPU(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !('gpu' in navigator)) return false;
    const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
    if (!gpu) return false;
    const adapter = await gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function loadModel(modelId: string, modelBase?: string): Promise<TranscriberFn> {
  if (transcriber && currentModelId === modelId) {
    return transcriber;
  }
  if (loadingPromise && currentModelId === modelId) {
    return loadingPromise;
  }

  currentModelId = modelId;
  transcriber = null;

  if (modelBase && modelBase.trim()) {
    env.localModelPath = modelBase.endsWith('/') ? modelBase : `${modelBase}/`;
    env.allowLocalModels = true;
  } else {
    env.allowLocalModels = false;
  }

  const fileBytes = new Map<string, { loaded: number; total: number }>();

  const onProgress = (info: {
    status?: string;
    file?: string;
    loaded?: number;
    total?: number;
    progress?: number;
  }) => {
    if (info.file && typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
      fileBytes.set(info.file, { loaded: info.loaded, total: info.total });
      let sumLoaded = 0;
      let sumTotal = 0;
      for (const v of fileBytes.values()) {
        sumLoaded += v.loaded;
        sumTotal += v.total;
      }
      const pct = sumTotal > 0 ? Math.min(99, Math.round((sumLoaded / sumTotal) * 100)) : 0;
      self.postMessage({ type: 'progress', modelId, percent: pct });
    } else if (typeof info.progress === 'number') {
      self.postMessage({
        type: 'progress',
        modelId,
        percent: Math.min(99, Math.round(info.progress)),
      });
    }
  };

  loadingPromise = (async () => {
    self.postMessage({ type: 'status', status: 'downloading', modelId, percent: 0 });
    const useGpu = await hasWebGPU();

    if (useGpu) {
      try {
        const pipe = (await pipeline('automatic-speech-recognition', modelId, {
          device: 'webgpu',
          dtype: {
            encoder_model: 'fp32',
            decoder_model_merged: 'q4',
          },
          progress_callback: onProgress,
        })) as unknown as TranscriberFn;

        transcriber = pipe;
        self.postMessage({ type: 'status', status: 'ready', modelId, backend: 'webgpu' });
        return pipe;
      } catch {
        // Cleanly fall back to WASM q8 if WebGPU shader/adapter initialization fails
      }
    }

    const wasmPipe = (await pipeline('automatic-speech-recognition', modelId, {
      device: 'wasm',
      dtype: 'q8',
      progress_callback: onProgress,
    })) as unknown as TranscriberFn;

    transcriber = wasmPipe;
    self.postMessage({ type: 'status', status: 'ready', modelId, backend: 'wasm' });
    return wasmPipe;
  })();

  try {
    return await loadingPromise;
  } catch (err) {
    currentModelId = null;
    transcriber = null;
    loadingPromise = null;
    throw err;
  } finally {
    loadingPromise = null;
  }
}

self.addEventListener('message', async (event: MessageEvent) => {
  const msg = event.data;
  if (!msg || typeof msg.type !== 'string') return;

  if (msg.type === 'load') {
    try {
      await loadModel(msg.modelId, msg.modelBase);
    } catch (err) {
      self.postMessage({
        type: 'error',
        modelId: msg.modelId,
        message: err instanceof Error ? err.message : 'Model download failed',
      });
    }
    return;
  }

  if (msg.type === 'transcribe') {
    const { requestId, audio, modelId, modelBase, language } = msg as {
      requestId: string;
      audio: Float32Array;
      modelId: string;
      modelBase?: string;
      language: 'ta' | 'en' | 'hi' | 'auto';
    };

    try {
      const pipe = await loadModel(modelId, modelBase);
      const options: Record<string, unknown> = {
        task: 'transcribe',
        chunk_length_s: 30,
        stride_length_s: 5,
      };
      if (language === 'ta') {
        options.language = 'tamil';
      } else if (language === 'en') {
        options.language = 'english';
      } else if (language === 'hi') {
        options.language = 'hindi';
      }

      const output = await pipe(audio, options);
      const text = Array.isArray(output)
        ? output.map((o) => o.text || '').join(' ').trim()
        : (output?.text || '').trim();

      self.postMessage({ type: 'result', requestId, text });
    } catch (err) {
      self.postMessage({
        type: 'transcribe_error',
        requestId,
        message: err instanceof Error ? err.message : 'Transcription failed',
      });
    }
  }
});
