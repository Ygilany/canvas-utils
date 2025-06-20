// Jest setup file for environment variables (TypeScript)
import 'dotenv/config';

if (!process.env.CANVAS_API_KEY) {
  process.env.CANVAS_API_KEY = 'test-api-key';
} 