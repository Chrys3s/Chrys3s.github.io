import { createBrowserRouter } from 'react-router';
import Site from './Site';
import NotFound from './pages/NotFound';

export const router = createBrowserRouter([
  ...['/', '/home', '/about', '/skills', '/projects', '/contact'].map((path) => ({
    path,
    Component: Site,
  })),
  {
    path: '/lab/:demo',
    // The demos and their monospaced font load only when someone opens one.
    lazy: async () => ({ Component: (await import('./pages/Lab')).default }),
  },
  { path: '*', Component: NotFound },
]);
