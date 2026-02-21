import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/my-study-app/', // 이 부분을 님의 저장소 이름으로 꼭 바꿔주세요!
})