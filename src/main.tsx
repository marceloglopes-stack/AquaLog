import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {initThemeOnBoot} from './hooks/useTheme';
import './index.css';

initThemeOnBoot();
registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(<App />);
