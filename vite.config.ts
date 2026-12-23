import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import generatePlanHandler from './api/generate-plan';
import askCoachHandler from './api/ask-coach';
import coachCheckinHandler from './api/coach-checkin';

function localVercelApiPlugin(mode: string): Plugin {
  return {
    name: 'local-vercel-api-middleware',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '');
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (env.VITE_GEMINI_API_KEY && !process.env.VITE_GEMINI_API_KEY) {
        process.env.VITE_GEMINI_API_KEY = env.VITE_GEMINI_API_KEY;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bindJsonEndpoint = (route: string, handler: (req: any, res: any) => Promise<void>) => {
        server.middlewares.use(route, (req, res) => {
          let rawBody = '';
          req.on('data', (chunk) => {
            rawBody += chunk;
          });
          req.on('end', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (req as any).body = rawBody ? JSON.parse(rawBody) : {};
            void handler(req, res);
          });
        });
      };

      bindJsonEndpoint('/api/generate-plan', generatePlanHandler);
      bindJsonEndpoint('/api/ask-coach', askCoachHandler);
      bindJsonEndpoint('/api/coach-checkin', coachCheckinHandler);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localVercelApiPlugin(mode)],
}));
