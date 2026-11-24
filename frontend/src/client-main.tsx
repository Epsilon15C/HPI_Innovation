import { createRoot } from 'react-dom/client';
import { ClientPortal } from './client/ClientPortal';
const root = document.getElementById('root');

if (root) createRoot(root).render(<ClientPortal />);
