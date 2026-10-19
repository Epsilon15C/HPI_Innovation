import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar .env de backend independientemente del directorio de ejecución
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || '0.0.0.0',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/hpi_db',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  // Desactivado por decisión de Bryan (19-10-2026). Ignorar cualquier clave heredada.
  geminiEnabled: false,
  geminiApiKey: ''
};
