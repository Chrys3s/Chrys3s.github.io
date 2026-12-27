import { createBrowserRouter } from 'react-router';
import Site from './Site';
import NotFound from './pages/NotFound';

export const router = createBrowserRouter([
  ...['/', '/home', '/about', '/skills', '/projects', '/contact'].map((path) => ({
    path,
    Component: Site,
  })),
  { path: '*', Component: NotFound },
]);
