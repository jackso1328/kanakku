#!/usr/bin/env node
/**
 * Optional self-hosting helper: `npm run fetch-model`
 * Downloads the ONNX Whisper model files from Hugging Face Hub into `public/models/<modelId>`
 * so Kanakku can serve the model locally with `VITE_MODEL_BASE=/models`.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const modelId = process.env.VITE_MODEL_ID || process.argv[2] || 'onnx-community/whisper-base';
const destBase = path.join(rootDir, 'public', 'models', modelId);

const FILES_TO_FETCH = [
  'config.json',
  'generation_config.json',
  'preprocessor_config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'onnx/encoder_model.onnx',
  'onnx/encoder_model_q8.onnx',
  'onnx/decoder_model_merged_q4.onnx',
  'onnx/decoder_model_merged_q8.onnx',
];

async function downloadFile(relPath) {
  const url = `https://huggingface.co/${modelId}/resolve/main/${relPath}`;
  const outPath = path.join(destBase, relPath);
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  process.stdout.write(`Fetching ${relPath} ... `);
  const res = await fetch(url);
  if (!res.ok) {
    console.log(`skipped (${res.status})`);
    return false;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(outPath, buf);
  console.log(`saved (${(buf.length / 1024 / 1024).toFixed(1)} MB)`);
  return true;
}

async function main() {
  console.log(`Downloading ${modelId} into ${destBase}`);
  let count = 0;
  for (const rel of FILES_TO_FETCH) {
    const ok = await downloadFile(rel);
    if (ok) count++;
  }
  console.log(`\nDone (${count} files). Set VITE_MODEL_BASE=/models in .env to serve locally.`);
}

main().catch((err) => {
  console.error('fetch-model failed:', err);
  process.exit(1);
});
