import { Link } from 'react-router-dom';

function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-bold tracking-tight text-rose-600">
          Sweety
        </Link>
        <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">
          Phase 1 Setup
        </span>
      </nav>
    </header>
  );
}

export default Navbar;
