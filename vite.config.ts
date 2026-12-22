import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base relative : l'appli marche quel que soit le nom du dépôt sur GitHub Pages.
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] })
