import {defineConfig} from 'vite'
import {offlineBuild} from './scripts/offline.mjs'
export default defineConfig({base:'./',build:{target:'es2022'},plugins:[offlineBuild()]})
