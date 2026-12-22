import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { configure } from './lib/etat'
import { Pepin } from './ui/Pepin'
import './style.css'

const Tv = lazy(() => import('./tv/Tv'))
const Play = lazy(() => import('./play/Play'))
const Admin = lazy(() => import('./admin/Admin'))

const lire = () => location.hash.replace(/^#\/?/, '').split(/[?/]/)[0]

function Appli() {
  const [route, setRoute] = useState(lire)
  useEffect(() => {
    // Chaque écran a sa propre synchronisation : changer de route recharge proprement.
    const f = () => { if (lire() !== route) location.reload(); setRoute(lire()) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [route])
  if (!configure)
    return (
      <main className="grid min-h-dvh place-items-center text-center">
        <div className="grid justify-items-center gap-4"><Pepin humeur="dort" /><h1 className="text-3xl font-black">Les jeux de Noël</h1><p className="text-gris">Bientôt prêt.</p></div>
      </main>
    )
  return <Suspense fallback={<div className="min-h-dvh bg-white" />}>{route === 'tv' ? <Tv /> : route === 'admin' ? <Admin /> : <Play />}</Suspense>
}

createRoot(document.getElementById('root')!).render(<Appli />)
