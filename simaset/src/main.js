import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/tokens.css'
import './style.css'
import './assets/simaset.css'

// Bersihkan sesi login lama setiap kali aplikasi/server baru dimuat ulang
sessionStorage.removeItem('simaset_user')

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')