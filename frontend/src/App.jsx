import { Link, Route, Routes } from 'react-router-dom';

function SetupHome() {
  return (
    <main className="setup-shell">
      <Link className="wordmark" to="/" aria-label="SILVATIX home">SILVA<span>TIX</span><b>.</b></Link>
      <p className="eyebrow">Discover. Book. Experience.</p>
      <h1>Your next<br /><span>live moment</span><br />starts here.</h1>
      <p className="intro">SILVATIX is getting ready for the world stage. The React and Express foundation is in place; event discovery is the next build phase.</p>
      <div className="status-card"><span className="status-dot" /><div><strong>Project setup is ready</strong><small>React · Vite · Express · Supabase foundation</small></div><code>Phase 2</code></div>
      <footer>Worldwide live events, in one place. <span>SILVATIX © {new Date().getFullYear()}</span></footer>
    </main>
  );
}

function NotFound() {
  return <main className="setup-shell"><Link className="wordmark" to="/">SILVA<span>TIX</span><b>.</b></Link><p className="eyebrow">Page not found</p><h1>That page<br /><span>isn’t here.</span></h1><Link className="back-link" to="/">Back to SILVATIX home ↗</Link></main>;
}

export default function App() {
  return <Routes><Route path="/" element={<SetupHome />} /><Route path="*" element={<NotFound />} /></Routes>;
}
