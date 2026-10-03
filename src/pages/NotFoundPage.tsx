import { Link } from 'react-router-dom';
import { Home, SearchX } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <div className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mb-6">
        <SearchX className="w-8 h-8 text-purple-600 dark:text-purple-400" />
      </div>

      <p className="text-5xl font-bold text-gray-900 dark:text-white mb-2">404</p>
      <h1 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
        No encontramos esta página
      </h1>
      <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-sm">
        Puede que el enlace esté mal escrito o que la página ya no exista.
      </p>

      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors"
      >
        <Home className="w-4 h-4" />
        Volver al inicio
      </Link>
    </div>
  );
}