import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.jsx';
import './index.css';

registerSW({
  immediate: true,
  onOfflineReady() {
    (window as any).__bkOfflineReady = true;
    window.dispatchEvent(new Event('bk-offline-ready'));
  },
});
createRoot(document.getElementById('root')!).render(<App />);
