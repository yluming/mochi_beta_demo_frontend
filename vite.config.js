import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isDev = command === 'serve';

  // In development, strictly use standard local paths regardless of the `.env` settings 
  // (which are meant for the Docker Nginx production deployment)
  const basePath = isDev ? '/' : (env.VITE_BASE_PATH || './');
  const apiBasePath = isDev ? '/api/v1' : (env.VITE_API_BASE_URL || '/api/v1');
  const backendPort = env.BACKEND_PORT || '8000';

  return {
    plugins: [react()],
    base: basePath,
    define: {
      // Overrides import.meta.env for the compiled frontend code
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBasePath)
    },
    server: {
      proxy: {
        // Simple proxy for local development, since frontend natively asks for `/api/...` locally
        '/api': {
          target: `http://127.0.0.1:${backendPort}`,
          changeOrigin: true,
          // Ensure SSE streams are not buffered by the proxy
          configure: (proxy) => {
            proxy.on('proxyRes', (proxyRes) => {
              if (proxyRes.headers['content-type']?.includes('text/event-stream')) {
                proxyRes.headers['cache-control'] = 'no-cache';
                proxyRes.headers['connection'] = 'keep-alive';
              }
            });
          }
        }
      }
    }
  }
})
