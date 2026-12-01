import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginModuleFederation } from '@module-federation/rsbuild-plugin';
import { fileURLToPath } from 'node:url';
import { createRemotesMiddleware } from './server/remotes';

// Docs: https://rsbuild.rs/config/
export default defineConfig({
  server: {
    port: 3000,
    strictPort: true,
    setup({ server }) {
      const configPath = process.env.REMOTE_CONFIG_PATH ?? fileURLToPath(
        new URL('./public/remotes.json', import.meta.url),
      );
      server.middlewares.use(createRemotesMiddleware(configPath));
    },
  },
  plugins: [
    pluginReact(),
    pluginModuleFederation({
      name: 'host',
      dts: false,
      shareStrategy: 'loaded-first',  // loaded-first懒加载，让 Host 在进入对应路由时再访问 Remote
      shared: {
        react: { singleton: true },
        'react-dom': { singleton: true },
      },
    }),
  ],
});
