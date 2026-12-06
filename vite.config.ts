import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { siteBase } from './site-base'

export default defineConfig({
  base: siteBase,
  plugins: [vue()],
})
