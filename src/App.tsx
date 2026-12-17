import { HashRouter, NavLink, Route, Routes } from 'react-router-dom';
import Toc from './pages/Toc';
import Step from './pages/Step';
import Progress from './pages/Progress';
import Cards from './pages/Cards';
import Tally from './pages/Tally';
import { doneCount, useProgress } from './store/progress';
import { TOTAL_STEPS } from './content/loader';

// GitHub Pages ではサーバー側の書き換えができないため、ハッシュ方式のルーティングを使う（#/step/011）
export default function App() {
  const p = useProgress();
  return (
    <HashRouter>
      <a className="skip-link" href="#main">本文へ移動</a>
      <header className="site-header no-print">
        <NavLink to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">G</span>
          <span>読み合いの108ステップ</span>
        </NavLink>
        <nav className="site-nav" aria-label="サイト">
          <NavLink to="/" end>目次</NavLink>
          <NavLink to="/progress">進捗 {doneCount(p)}/{TOTAL_STEPS}</NavLink>
          <NavLink to="/cards">鉄則カード</NavLink>
        </nav>
      </header>
      <main id="main">
        <Routes>
          <Route path="/" element={<Toc />} />
          <Route path="/step/:id" element={<Step />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/cards" element={<Cards />} />
          <Route path="/tally" element={<Tally />} />
          <Route path="/tally/:id" element={<Tally />} />
          <Route path="*" element={<Toc />} />
        </Routes>
      </main>
      <footer className="site-footer no-print">
        <p>著者：安藤至大（日本大学経済学部）・ 本文は CC BY 4.0、コードは MIT ライセンス</p>
        <p>
          <NavLink to="/tally">教員用：★ステップの集計を入力する</NavLink>
        </p>
      </footer>
    </HashRouter>
  );
}
