import { HelmetProvider } from 'react-helmet-async';
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import store from './app/store.js'
import App from './App.jsx'
import './assets/style.css';
import './assets/brandprotection.css';
import './assets/alerts.css';

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </Provider>
)