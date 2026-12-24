import { PencilSimple, Play, Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import type { AdminQuestion, Etat, VueAdmin } from '../lib/types'
import { Bouton, Feuille, Plaque } from '../ui/base'
import { JEUX } from '../lib/outils'
import { agir } from './agir'
import { GrandQuizAdmin } from './GrandQuiz'
import { Missions } from './Missions'
import { Bascule, Tri } from './Tri'

type Brouillon = { id?: string; type: 'prefere' | 'capable'; texte: string; a: string; b: string }
const VIDE: Brouillon = { type: 'prefere', texte: '', a: '', b: '' }

function Editeur({ b, changer, fermer }: { b: Brouillon | null; changer: (b: Brouillon) => void; fermer: () => void }) {
  const [sur, setSur] = useState(false)
  return (
    <Feuille ouverte={!!b} fermer={() => { setSur(false); fermer() }} titre={b?.id ? 'Modifier' : 'Nouvelle question'}>
      {b && (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            {([['prefere', 'Tu préfères'], ['capable', 'Qui est le plus']] as const).map(([k, n]) => <Bouton key={k} petit type="button" ton={b.type === k ? 'bleu' : 'blanc'} aria-pressed={b.type === k} onClick={() => changer({ ...b, type: k, texte: k === 'capable' && !b.texte.startsWith('Qui') ? 'Qui est le plus susceptible de ' : b.texte })}>{n}</Bouton>)}
          </div>
          {b.type === 'prefere' ? <>
            <textarea className="champ" rows={2} maxLength={120} placeholder="Choix A" aria-label="Choix A" value={b.a} onChange={(e) => changer({ ...b, a: e.target.value })} />
            <textarea className="champ" rows={2} maxLength={120} placeholder="Choix B" aria-label="Choix B" value={b.b} onChange={(e) => changer({ ...b, b: e.target.value })} />
          </> : <textarea className="champ" rows={3} maxLength={160} aria-label="Question" value={b.texte} onChange={(e) => changer({ ...b, texte: e.target.value })} />}
          <Bouton onClick={async () => { if ((await agir('question.sauver', b)).ok) fermer() }}>Enregistrer</Bouton>
          {b.id && <Bouton ton={sur ? 'rouge' : 'blanc'} onClick={async () => { if (!sur) return setSur(true); setSur(false); if ((await agir('question.supprimer', { id: b.id })).ok) fermer() }}><Trash weight="bold" />{sur ? 'Confirmer' : 'Supprimer'}</Bouton>}
        </div>
      )}
    </Feuille>
  )
}

export function Questions({ e, a }: { e: Etat; a: VueAdmin }) {
  const [jeu, setJeu] = useState<'quiz' | 'croustille' | 'killer'>(location.hash.endsWith('/missions') || e.jeu === 'killer' ? 'killer' : e.jeu === 'croustille' ? 'croustille' : 'quiz')
  const l: { actif: boolean }[] = jeu === 'quiz' ? a.quiz : jeu === 'killer' ? a.missions ?? [] : a.questions
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-2"><h1 className="flex-1 text-3xl font-black">Questions</h1><Plaque clair="#D7FFB8" couleur="#2F6B02">{l.filter((q) => q.actif).length} / {l.length}</Plaque></div>
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F0F0F0] p-1.5" role="tablist">
        {(['quiz', 'croustille', 'killer'] as const).map((k) => <button key={k} role="tab" aria-selected={jeu === k} onClick={() => setJeu(k)} className={`min-h-12 rounded-xl text-[17px] font-black ${jeu === k ? 'text-white' : 'text-gris'}`} style={{ background: jeu === k ? JEUX[k].couleur : 'transparent' }}>{k === 'quiz' ? 'Grand quiz' : JEUX[k].nom}</button>)}
      </div>
      {jeu === 'quiz' ? <GrandQuizAdmin a={a} /> : jeu === 'killer' ? <Missions a={a} enCours={e.killer?.statut === 'en_cours'} /> : <Croustilles e={e} a={a} />}
    </div>
  )
}

function Croustilles({ e, a }: { e: Etat; a: VueAdmin }) {
  // Pendant un autre jeu, on ne peut pas lancer une question par erreur.
  const libre = e.jeu === 'lobby' || e.jeu === 'croustille'
  const [b, setB] = useState<Brouillon | null>(null)
  const actives = a.questions.filter((q) => q.actif).length
  const jouees = a.questions.filter((q) => q.jouee).length
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-2">
        <Bouton petit onClick={() => setB(VIDE)}><Plus weight="bold" />Ajouter</Bouton>
        <Bouton petit ton="blanc" onClick={() => agir('question.toutes', { actif: actives < a.questions.length })}>{actives < a.questions.length ? 'Tout activer' : 'Tout couper'}</Bouton>
      </div>
      {jouees > 0 && <Bouton petit ton="blanc" onClick={() => agir('question.rejouer')}>{jouees > 1 ? `Remettre les ${jouees} déjà jouées` : 'Remettre celle déjà jouée'}</Bouton>}
      <Tri<AdminQuestion> items={a.questions} cle={(q) => q.id} enregistrer={(ids) => agir('question.ordre', { ids })} rendre={(q) => (
        <>
          <button className={`min-w-0 flex-1 py-3 text-left leading-snug ${q.actif ? '' : 'text-gris'}`} onClick={() => setB({ id: q.id, type: q.type, texte: q.texte, a: q.a ?? '', b: q.b ?? '' })}>
            {q.type === 'prefere' ? <>{q.a} <b className="font-black text-[#A85500]">ou</b> {q.b}</> : q.texte}
            <span className="mt-1 flex items-center gap-1.5 text-xs text-gris"><PencilSimple weight="bold" />{q.type === 'prefere' ? 'Tu préfères' : 'Qui est le plus'}{q.jouee && <Plaque className="text-xs!">Jouée</Plaque>}</span>
          </button>
          <div className="flex shrink-0 flex-col items-center justify-center py-1 pr-1">
            <Bascule v={q.actif} nom={`Activer la question ${q.id}`} changer={(v) => agir('question.actif', { id: q.id, actif: v })} />
            <button aria-label="Jouer maintenant" disabled={!libre} className="grid size-11 place-items-center text-bleu-t disabled:opacity-25" onClick={() => agir('croustille.question', { id: q.id })}><Play size={24} weight="fill" /></button>
          </div>
        </>
      )} />
      <Editeur b={b} changer={setB} fermer={() => setB(null)} />
    </div>
  )
}
