import HomePage from '@/pages/HomePage';

function App() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 antialiased">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <div id="main-content">
        <HomePage />
      </div>
    </div>
  );
}

export default App;
