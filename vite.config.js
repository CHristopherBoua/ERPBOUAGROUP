import { defineConfig, loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');

    return {
        plugins: [
            laravel({
                input: ['resources/js/app.tsx'],
                refresh: true,
            }),
            react(),
            tailwindcss(),
        ],
        resolve: {
            alias: {
                '@': path('./resources/js'),
                // Les écrans viennent de l'ancienne version Next.js : ces imports
                // sont redirigés vers des équivalents Inertia.
                'next/link': path('./resources/js/shims/next-link.tsx'),
                'next/navigation': path('./resources/js/shims/next-navigation.ts'),
                'next/image': path('./resources/js/shims/next-image.tsx'),
            },
        },
        define: {
            // API servie par la même application : URL vide = même origine.
            'process.env.NEXT_PUBLIC_API_URL': JSON.stringify(env.VITE_API_URL ?? ''),
            'process.env.NODE_ENV': JSON.stringify(mode === 'production' ? 'production' : 'development'),
        },
        server: {
            watch: {
                ignored: ['**/storage/framework/views/**'],
            },
        },
    };
});
