import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 백엔드 CORS가 http://localhost:5173만 허용하므로, 포트가 바뀌어 조용히 막히지 않게 고정한다.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
})
