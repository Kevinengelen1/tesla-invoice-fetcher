import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import fs from 'fs';
const rootPackageJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf-8'));
export default defineConfig(({ mode }) => {
    const rootDir = path.resolve(__dirname, '../../');
    const env = loadEnv(mode, rootDir, '');
    const proxyTarget = env.VITE_API_PROXY_TARGET || env.BASE_URL || `http://localhost:${env.PORT || '3001'}`;
    return {
        plugins: [react(), tailwindcss()],
        define: {
            __APP_VERSION__: JSON.stringify(rootPackageJson.version ?? '0.0.0'),
        },
        resolve: {
            alias: {
                '@': path.resolve(__dirname, './src'),
            },
        },
        server: {
            port: 5173,
            proxy: {
                '/api': {
                    target: proxyTarget,
                    changeOrigin: true,
                },
            },
        },
        build: {
            outDir: 'dist',
            sourcemap: true,
        },
    };
});
