import { Check, PencilSimple, Plus, Star, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { FORMES, fr } from '../lib/outils'
import type { AdminGrandQuiz, FormatQuiz, VueAdmin } from '../lib/types'
import { Bouton, Feuille, Forme, Plaque } from '../ui/base'
import { agir } from './agir'
import { Bascule, Tri } from './Tri'

type Brouillon = { id?: string; type: FormatQuiz; texte: string; options: string[]; bonne: string; mini: string; maxi: string; unite: string; double: boolean }
const VIDE: Brouillon = { type: 'choix', texte: '', options: ['', '', '', ''], bonne: '0', mini: '1950', maxi: '2020', unite: '', double: false }
const FORMATS = [['choix', '4 réponses'], ['vraifaux', 'Vrai / Faux'], ['curseur', 'Curseur']] as const
const depuis = (q: AdminGrandQuiz): Brouillon => ({ id: q.id, type: q.type, texte: q.texte, options: q.type === 'choix' ? [...(q.options ?? []), '', '', '', ''].slice(0, 4) : ['', '', '', ''], bonne: String(q.bonne), mini: String(q.mini ?? ''), maxi: String(q.maxi ?? ''), unite: q.unite ?? '', double: q.double })

function Editeur({ b, changer, fermer }: { b: Brouillon | null; changer: (b: Brouillon) => void; fermer: () => void }) {
  const [sur, setSur] = useState(false)
  const quitter = () => { setSur(false); fermer() }
  const nb = (x: string) => (/^-?\d+$/.test(x.trim()) ? Number(x) : null)
  const enregistrer = async () => {
    if (!b) return
    // Les cases vides sautent : la bonne réponse garde son texte, pas son rang.
    const pleines = b.options.map((t, i) => ({ t: t.trim(), i })).filter((x) => x.t)
    const p = b.type === 'curseur' ? { bonne: nb(b.bonne), mini: nb(b.mini), maxi: nb(b.maxi), unite: b.unite }
      : b.type === 'vraifaux' ? { bonne: nb(b.bonne) } : { options: pleines.map((x) => x.t), bonne: pleines.findIndex((x) => x.i === Number(b.bonne)) }
    if ((await agir('gq.sauver', { id: b.id ?? null, type: b.type, texte: b.texte, double: b.double, ...p })).ok) quitter()
  }
  return (
    <Feuille ouverte={!!b} fermer={quitter} titre={b?.id ? 'Modifier' : 'Nouvelle question'}>
      {b && (
        <div className="grid gap-4">
          <div className="grid grid-cols-3 gap-2">
            {FORMATS.map(([k, n]) => <Bouton key={k} petit className="px-1! text-[13px]! normal-case!" ton={b.type === k ? 'bleu' : 'blanc'} aria-pressed={b.type === k} onClick={() => changer({ ...b, type: k, bonne: k === 'curseur' ? '' : '0' })}>{n}</Bouton>)}
          </div>
          <textarea className="champ" rows={3} maxLength={140} placeholder="Question" aria-label="Question du quiz" value={b.texte} onChange={(e) => changer({ ...b, texte: e.target.value })} />
          {b.type !== 'curseur' ? (
            <div className="grid gap-2.5" role="radiogroup" aria-label="Bonne réponse">
              {(b.type === 'vraifaux' ? ['Vrai', 'Faux'] : b.options).map((o, i) => {
                const f = FORMES[b.type === 'vraifaux' ? (i ? 1 : 3) : i]
                const bon = b.bonne === String(i)
                return (
                  <div key={i} className="flex items-center gap-2.5">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl" style={{ background: f.couleur }}><Forme i={b.type === 'vraifaux' ? (i ? 1 : 3) : i} taille={26} /></span>
                    {b.type === 'vraifaux' ? <span className="flex-1 text-lg font-black">{o}</span>
                      : <input className="champ min-w-0 flex-1" maxLength={40} placeholder={i < 2 ? `Réponse ${i + 1}` : 'Facultatif'} aria-label={`Réponse ${i + 1}`} value={o} onChange={(e) => changer({ ...b, options: b.options.map((x, k) => (k === i ? e.target.value : x)) })} />}
                    <button role="radio" aria-checked={bon} aria-label={`Bonne réponse : ${i + 1}`} onClick={() => changer({ ...b, bonne: String(i) })} className={`grid size-12 shrink-0 place-items-center rounded-full border-2 ${bon ? 'border-vert bg-vert text-white' : 'border-trait text-trait'}`}><Check size={26} weight="bold" /></button>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {([['mini', 'Minimum'], ['maxi', 'Maximum'], ['bonne', 'Bonne réponse'], ['unite', 'Unité']] as const).map(([k, n]) => (
                <label key={k} className="grid gap-1.5 text-[15px] font-extrabold text-gris">{n}<input className="champ" inputMode={k === 'unite' ? 'text' : 'numeric'} maxLength={k === 'unite' ? 12 : 7} placeholder={k === 'unite' ? 'mètres, jours...' : ''} value={b[k]} onChange={(e) => changer({ ...b, [k]: e.target.value })} /></label>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2 text-lg font-black"><Star size={26} weight="fill" className="text-or" /><span className="flex-1">Points doublés</span><Bascule v={b.double} nom="Points doublés" changer={(v) => changer({ ...b, double: v })} /></div>
          <Bouton disabled={b.texte.trim().length < 4} onClick={enregistrer}>Enregistrer</Bouton>
          {b.id && <Bouton ton={sur ? 'rouge' : 'blanc'} onClick={async () => { if (!sur) return setSur(true); if ((await agir('gq.supprimer', { id: b.id })).ok) quitter() }}><Trash weight="bold" />{sur ? 'Confirmer' : 'Supprimer'}</Bouton>}
        </div>
      )}
    </Feuille>
  )
}

/** Les bonnes réponses ne s'affichent qu'en ouvrant une question : l'hôte joue aussi. */
export function GrandQuizAdmin({ a }: { a: VueAdmin }) {
  const [b, setB] = useState<Brouillon | null>(null)
  const actives = a.quiz.filter((q) => q.actif).length
  const jouees = a.quiz.filter((q) => q.jouee).length
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-2">
        <Bouton petit onClick={() => setB(VIDE)}><Plus weight="bold" />Ajouter</Bouton>
        <Bouton petit ton="blanc" onClick={() => agir('gq.toutes', { actif: actives < a.quiz.length })}>{actives < a.quiz.length ? 'Tout activer' : 'Tout couper'}</Bouton>
      </div>
      {jouees > 0 && <Bouton petit ton="blanc" onClick={() => agir('gq.rejouer')}>{jouees > 1 ? `Remettre les ${jouees} déjà jouées` : 'Remettre celle déjà jouée'}</Bouton>}
      <Tri<AdminGrandQuiz> items={a.quiz} cle={(q) => q.id} enregistrer={(ids) => agir('gq.ordre', { ids })} rendre={(q) => (
        <>
          <button className={`min-w-0 flex-1 py-3 text-left leading-snug ${q.actif ? '' : 'text-gris'}`} onClick={() => setB(depuis(q))}>
            {fr(q.texte)}
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-gris"><PencilSimple weight="bold" />{FORMATS.find(([k]) => k === q.type)?.[1]}{q.double && <Star weight="fill" className="text-orange" size={16} />}{q.jouee && <Plaque className="text-xs!">Jouée</Plaque>}</span>
          </button>
          <div className="flex shrink-0 items-center pr-1"><Bascule v={q.actif} nom={`Activer la question ${q.id}`} changer={(v) => agir('gq.actif', { id: q.id, actif: v })} /></div>
        </>
      )} />
      <Editeur b={b} changer={setB} fermer={() => setB(null)} />
    </div>
  )
}
