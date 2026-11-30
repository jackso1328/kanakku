const TARGET_SAMPLE_RATE = 16000;

export interface CaptureResult {
  blob: Blob;
  mimeType: string;
  durationMs: number;
  peakRms: number;
}

export interface ActiveCaptureHandle {
  stop: () => void;
  cancel: () => void;
  promise: Promise<CaptureResult | null>;
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return '';
}

/**
 * Starts microphone recording with echoCancellation, noiseSuppression, and autoGainControl.
 * Automatically stops after `silenceTimeoutMs` (default 1500ms) of silence once speech starts
 * (or after `maxDurationMs` if specified, e.g. 3000ms for yes/no voice confirmation).
 */
export async function startVoiceCapture(options?: {
  silenceTimeoutMs?: number;
  maxDurationMs?: number;
  onLevel?: (level: number) => void;
}): Promise<ActiveCaptureHandle> {
  const silenceTimeoutMs = options?.silenceTimeoutMs ?? 1500;
  const maxDurationMs = options?.maxDurationMs ?? 30000;

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  });

  const mimeType = pickSupportedMimeType();
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  const startedAt = Date.now();

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);

  const timeData = new Float32Array(analyser.fftSize);
  let peakRms = 0;
  let hasSpoken = false;
  let silenceStart: number | null = null;
  let cancelled = false;
  let stopped = false;
  let monitorInterval: number | undefined;
  let maxTimer: number | undefined;

  const cleanup = () => {
    if (monitorInterval !== undefined) window.clearInterval(monitorInterval);
    if (maxTimer !== undefined) window.clearTimeout(maxTimer);
    stream.getTracks().forEach((t) => t.stop());
    audioCtx.close().catch(() => undefined);
    options?.onLevel?.(0);
  };

  const promise = new Promise<CaptureResult | null>((resolve) => {
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    recorder.onstop = () => {
      const durationMs = Date.now() - startedAt;
      cleanup();
      if (cancelled || chunks.length === 0) {
        resolve(null);
        return;
      }
      const finalMime = recorder.mimeType || mimeType || 'audio/webm';
      const blob = new Blob(chunks, { type: finalMime });
      resolve({
        blob,
        mimeType: finalMime,
        durationMs,
        peakRms,
      });
    };

    recorder.onerror = () => {
      cleanup();
      resolve(null);
    };

    recorder.start(150);

    // Poll audio RMS every 80ms for UI ring pulse & 1.5s silence auto-stop
    const SPEECH_THRESHOLD = 0.018;
    const SILENCE_THRESHOLD = 0.011;

    monitorInterval = window.setInterval(() => {
      if (stopped) return;
      analyser.getFloatTimeDomainData(timeData);
      let sumSq = 0;
      for (let i = 0; i < timeData.length; i++) {
        sumSq += timeData[i] * timeData[i];
      }
      const rms = Math.sqrt(sumSq / timeData.length);
      if (rms > peakRms) peakRms = rms;

      const normalizedLevel = Math.min(1, rms * 8);
      options?.onLevel?.(normalizedLevel);

      const now = Date.now();
      if (rms >= SPEECH_THRESHOLD) {
        hasSpoken = true;
        silenceStart = null;
      } else if (rms < SILENCE_THRESHOLD) {
        // Start silence clock once user has spoken, or after initial 1.2s grace period
        if (hasSpoken || now - startedAt > 1200) {
          if (silenceStart === null) {
            silenceStart = now;
          } else if (now - silenceStart >= silenceTimeoutMs) {
            stopped = true;
            if (recorder.state !== 'inactive') recorder.stop();
          }
        }
      }
    }, 80);

    maxTimer = window.setTimeout(() => {
      if (!stopped) {
        stopped = true;
        if (recorder.state !== 'inactive') recorder.stop();
      }
    }, maxDurationMs);
  });

  return {
    stop: () => {
      if (!stopped) {
        stopped = true;
        if (recorder.state !== 'inactive') recorder.stop();
      }
    },
    cancel: () => {
      cancelled = true;
      stopped = true;
      if (recorder.state !== 'inactive') recorder.stop();
    },
    promise,
  };
}

/**
 * Decodes an audio Blob to 16 kHz mono Float32Array for Whisper inference.
 */
export async function decodeBlobTo16kHzMono(blob: Blob): Promise<{
  samples: Float32Array;
  rms: number;
  durationSec: number;
}> {
  const arrayBuf = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx({ sampleRate: TARGET_SAMPLE_RATE });

  try {
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    let finalBuffer = decoded;

    if (decoded.sampleRate !== TARGET_SAMPLE_RATE) {
      const frameCount = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
      const offline = new OfflineAudioContext(1, frameCount, TARGET_SAMPLE_RATE);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.connect(offline.destination);
      src.start(0);
      finalBuffer = await offline.startRendering();
    }

    const length = finalBuffer.length;
    const mono = new Float32Array(length);
    const channels = finalBuffer.numberOfChannels;

    if (channels === 1) {
      mono.set(finalBuffer.getChannelData(0));
    } else {
      for (let c = 0; c < channels; c++) {
        const ch = finalBuffer.getChannelData(c);
        for (let i = 0; i < length; i++) {
          mono[i] += ch[i] / channels;
        }
      }
    }

    let sumSq = 0;
    for (let i = 0; i < length; i++) {
      sumSq += mono[i] * mono[i];
    }
    const rms = length > 0 ? Math.sqrt(sumSq / length) : 0;

    return {
      samples: mono,
      rms,
      durationSec: length / TARGET_SAMPLE_RATE,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}
