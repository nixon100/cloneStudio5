import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App.tsx';
import './index.css';

// Security: Disable right-click, inspect, and attempt to stop screenshots
// document.addEventListener('contextmenu', (e) => e.preventDefault());

// document.addEventListener('keydown', (e) => {
//   // Prevent F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U
//   if (
//     e.key === 'F12' ||
//     (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C' || e.key === 'i' || e.key === 'j' || e.key === 'c')) ||
//     (e.ctrlKey && (e.key === 'U' || e.key === 'u')) ||
//     (e.metaKey && e.altKey && (e.key === 'I' || e.key === 'J' || e.key === 'C' || e.key === 'i' || e.key === 'j' || e.key === 'c')) ||
//     (e.metaKey && (e.key === 'U' || e.key === 'u'))
//   ) {
//     e.preventDefault();
//   }

//   // Attempt to prevent PrintScreen
//   if (e.key === 'PrintScreen') {
//     navigator.clipboard.writeText('');
//     e.preventDefault();
//   }
// });

// For PrintScreen on some systems (fires keyup)
document.addEventListener('keyup', (e) => {
  if (e.key === 'PrintScreen') {
    navigator.clipboard.writeText('');
    e.preventDefault();
  }
});

const router = createBrowserRouter([
  {
    path: "*",
    Component: App
  }
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
