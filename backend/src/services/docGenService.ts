import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { EvaluationPayload } from '../types/backend.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Directorio raíz del proyecto
const ROOT_DIR = path.resolve(__dirname, '../../../');
const TEMPLATE_PATH = path.join(ROOT_DIR, 'HPI-OP-F004_plantilla_oficial.docx');
const SCRIPT_PATH = path.join(ROOT_DIR, 'document_generator', 'generate_report.py');

export interface DocGenResult {
  filePath: string;
  fileName: string;
  buffer: Buffer;
}

export async function generateDocxReport(
  evaluationId: string,
  payload: EvaluationPayload
): Promise<DocGenResult> {
  const tempDir = path.join(ROOT_DIR, 'document_generator', 'output');
  await fs.mkdir(tempDir, { recursive: true });

  const tempJsonPath = path.join(tempDir, `payload_${evaluationId}_${Date.now()}.json`);
  const safeEv = (payload.ot || 'HPI').replace(/[^a-zA-Z0-9_-]/g, '_');
  const outputFileName = `Informe_${safeEv}_R01.docx`;
  const outputDocxPath = path.join(tempDir, outputFileName);

  // 1. Guardar payload temporal
  await fs.writeFile(tempJsonPath, JSON.stringify(payload, null, 2), 'utf-8');

  // 2. Invocar el script de Python de forma asíncrona
  return new Promise((resolve, reject) => {
    const pythonProc = spawn('python', [
      SCRIPT_PATH,
      '--template', TEMPLATE_PATH,
      '--payload', tempJsonPath,
      '--output', outputDocxPath
    ]);

    let stderr = '';
    let stdout = '';

    pythonProc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    pythonProc.on('close', async (code) => {
      // Limpiar archivo JSON temporal
      try {
        await fs.unlink(tempJsonPath);
      } catch {}

      if (code !== 0) {
        console.error('[DocGenService] Error en script Python:', stderr);
        return reject(new Error(`El generador falló con código ${code}: ${stderr}`));
      }

      try {
        const fileBuffer = await fs.readFile(outputDocxPath);
        resolve({
          filePath: outputDocxPath,
          fileName: outputFileName,
          buffer: fileBuffer
        });
      } catch (readErr) {
        reject(readErr);
      }
    });

    pythonProc.on('error', (err) => {
      reject(new Error(`No se pudo ejecutar el intérprete de Python: ${err.message}`));
    });
  });
}
