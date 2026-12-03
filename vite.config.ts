import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { fileURLToPath } from 'url'
import {
  defineConfig,
  loadEnv,
  normalizePath,
  searchForWorkspaceRoot,
  withFilter,
} from 'vite'
import svgr from 'vite-plugin-svgr'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd())

  const serverOrigin = env.VITE_SERVER_URL
  const apiPath = '/api'
  const isDirectApiBuild = command === 'build' && process.env.CF_PAGES !== '1'

  const apiBaseUrl =
    isDirectApiBuild && serverOrigin ? `${serverOrigin}${apiPath}` : apiPath

  const proxy =
    mode === 'development'
      ? {
          [apiPath]: {
            target: serverOrigin,
            changeOrigin: true,
            secure: false,
          },
        }
      : undefined

  return {
    define: {
      __API_BASE_URL__: JSON.stringify(apiBaseUrl),
      __SKIP_NGROK_BROWSER_WARNING__: /\.ngrok-free\.(app|dev)$/i.test(
        serverOrigin ?? '',
      ),
    },
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      withFilter(svgr(), { load: { id: /\.svg\?react$/ } }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy,
      fs: {
        allow: [searchForWorkspaceRoot(process.cwd())],
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem,key,p12,pfx,cer,der}',
          '.npmrc',
          '.yarnrc.yml',
          '**/.git/**',
          `${normalizePath(fileURLToPath(new URL('./tmp/', import.meta.url)))}**`,
        ],
      },
    },
    build: {
      rollupOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
                priority: 100,
              },
              {
                name: 'router-vendor',
                test: /node_modules[\\/]react-router[\\/]/,
                priority: 90,
              },
              {
                name: 'redux-vendor',
                test: /node_modules[\\/](?:@reduxjs|react-redux|redux)[\\/]/,
                priority: 80,
              },
              {
                name: 'form-vendor',
                test: /node_modules[\\/](?:formik|yup)[\\/]/,
                priority: 70,
              },
              {
                name: 'stripe-vendor',
                test: /node_modules[\\/](?:@stripe|stripe)[\\/]/,
                priority: 60,
              },
              {
                name: 'swiper-vendor',
                test: /node_modules[\\/]swiper[\\/]/,
                priority: 50,
              },
              {
                name: 'lottie-vendor',
                test: /node_modules[\\/](?:lottie-react|lottie-web)[\\/]/,
                priority: 40,
              },
              {
                name: 'styled-vendor',
                test: /node_modules[\\/]styled-components[\\/]/,
                priority: 30,
              },
              {
                name: 'chat-vendor',
                includeDependenciesRecursively: false,
                test: /node_modules[\\/](?:@assistant-ui|assistant-stream|@radix-ui|radix-ui|@floating-ui)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor',
                entriesAware: true,
                test: /node_modules[\\/]/,
                priority: 0,
              },
            ],
          },
        },
      },
    },
    test: {
      clearMocks: true,
      restoreMocks: true,
      globals: true,
      environment: 'jsdom',
      pool: 'vmThreads',
      include: ['src/**/*.test.{js,ts,jsx,tsx}'],
      exclude: ['node_modules', 'dist'],
      setupFiles: './src/setupTests.tsx',
      reporters: 'dot',
      env: {
        VITE_BASE_URL: 'http://localhost:5173',
        VITE_STRIPE_PUBLIC_KEY: 'pk_test_mock_stripe_key',
        VITE_LOCIZE_PROJECT_ID: '',
      },
      coverage: {
        provider: 'istanbul',
        reportsDirectory: 'coverage',
        reporter: ['html', 'text-summary'],
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'node_modules',
          'dist',
          'src/main.tsx',
          'src/setupTests.tsx',
          'src/testUtils.tsx',
          'src/**/*.test.{ts,tsx}',
          'src/**/*.styles.{ts,tsx}',
          'src/constants',
        ],
      },
      isolate: true,
      silent: false,
      watch: true,
    },
  }
})
