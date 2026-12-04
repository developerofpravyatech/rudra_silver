import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
<<<<<<< HEAD
        target: 'http://localhost/rudra_silver_update/backend',
=======
        target: 'http://localhost/Rudra-silver/backend',
>>>>>>> eac122bc8e0043209ff16a92f5fc149d9b9fce1d
        changeOrigin: true
      }
    }
  }
});
