/// <reference types="vite/client" />
import {Lab} from './components/tuTien/Lab'
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/thuyMac.css';
import App from './App';
import './styles/journey.css';
import './styles/typography.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {(import.meta.env.DEV || import.meta.env.VITE_ENABLE_LAB === 'true') && <Lab />}
  </StrictMode>,
);
