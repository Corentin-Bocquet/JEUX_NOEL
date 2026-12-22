import { ArrowLeft } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { appeler } from '../lib/etat'
import { Bouton, Entree, Neige } from '../ui/base'
import { hasard } from '../ui/Avatar'
import { Pepin } from '../ui/Pepin'
import { EditeurAvatar } from './EditeurAvatar'

export function Code({ v, changer, n = 4, valider, erreur }: { v: string; changer: (v: string) => void; n?: number; valider?: () => void; erreur?: boolean }) {
  const r = useRef<HTMLInputElement>(null)
  return (
    <div className="relative mx-auto w-fit" onClick={() => r.current?.focus()}>
      <div className="flex gap-3" aria-hidden>
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className={`grid place-items-center rounded-2xl border-[3px] font-black ${n > 4 ? 'h-14 w-11 text-2xl' : 'h-18 w-15 text-4xl'} ${erreur ? 'border-rouge bg-rouge-c' : v.length === i ? 'border-bleu bg-bleu-c' : 'border-trait bg-fond'}`}>{v[i] ?? ''}</span>
        ))}
      </div>
      <input ref={r} aria-label="Code" className="absolute inset-0 opacity-0" inputMode="numeric" autoComplete="off" autoFocus maxLength={n} value={v}
        onChange={(e) => changer(e.target.value.replace(/\D/g, '').slice(0, n))} onKeyDown={(e) => e.key === 'Enter' && valider?.()} />
    </div>
  )
}

export function Inscription() {
  const [etape, setEtape] = useState<'prenom' | 'avatar' | 'code' | 'retrouver'>('prenom')
  const [prenom, setPrenom] = useState('')
  const [avatar, setAvatar] = useState(hasard)
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [attente, setAttente] = useState(false)
  const aller = (x: typeof etape) => { setErreur(''); setCode(''); setEtape(x) }

  const envoyer = async () => {
    if (attente || code.length !== 4) return
    setAttente(true)
    setErreur('')
    const r = etape === 'retrouver'
      ? await appeler('jn_retrouver', { p_prenom: prenom, p_code: code })
      : await appeler('jn_rejoindre', { p_prenom: prenom, p_avatar: avatar, p_code: code })
    setAttente(false)
    if (r.ok) return
    if (r.erreur === 'deja_pris') {
      aller('retrouver')
      setErreur('Ce prénom est déjà dans la partie.')
    } else {
      setCode('')
      setErreur(r.erreur ?? 'Réessaie.')
    }
  }

  const rang = { prenom: 1, avatar: 2, code: 3, retrouver: 0 }[etape]
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-white px-5" style={{ paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))', paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}>
      {etape === 'prenom' && <Neige n={14} />}
      <div className="relative flex h-11 items-center gap-3">
        {etape !== 'prenom' && <button aria-label="Retour" className="-ml-2 grid size-11 place-items-center text-gris" onClick={() => aller(etape === 'code' ? 'avatar' : 'prenom')}><ArrowLeft size={26} weight="bold" /></button>}
        {rang > 0 && <div className="h-4 flex-1 overflow-hidden rounded-full bg-trait"><div className="h-full w-full rounded-full bg-vert transition-transform duration-500 ease-sortie" style={{ transform: `translateX(${(rang / 3 - 1) * 100}%)` }} /></div>}
      </div>
      <Entree key={etape} className="relative flex flex-1 flex-col">
        {etape === 'prenom' && (
          <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (prenom.trim()) aller('avatar') }}>
            <div className="grid flex-1 content-center justify-items-center gap-6">
              <Pepin humeur="fete" taille={180} />
              <h1 className="text-center text-4xl font-black">Les jeux de Noël</h1>
              <input className="champ text-center text-2xl!" placeholder="Ton prénom" aria-label="Ton prénom" value={prenom} maxLength={14} autoComplete="given-name" enterKeyHint="next" onChange={(e) => setPrenom(e.target.value)} />
            </div>
            <div className="mt-6 grid gap-2">
              <Bouton type="submit" disabled={!prenom.trim()}>Jouer</Bouton>
              <Bouton type="button" ton="blanc" onClick={() => aller('retrouver')}>Retrouver mon profil</Bouton>
            </div>
          </form>
        )}
        {etape === 'avatar' && (
          <>
            <h1 className="my-4 text-center text-3xl font-black">{prenom.trim()}</h1>
            <div className="flex-1"><EditeurAvatar a={avatar} changer={setAvatar} /></div>
            <Bouton className="mt-5" onClick={() => aller('code')}>Continuer</Bouton>
          </>
        )}
        {(etape === 'code' || etape === 'retrouver') && (
          <>
            <div className="grid flex-1 content-center justify-items-center gap-7">
              <Pepin humeur={erreur ? 'surpris' : 'malin'} taille={150} />
              <h1 className="text-center text-3xl font-black">{etape === 'code' ? 'Choisis ton code secret' : 'Retrouver mon profil'}</h1>
              {etape === 'retrouver' && <input className="champ text-center text-xl!" placeholder="Ton prénom" aria-label="Ton prénom" value={prenom} maxLength={14} onChange={(e) => setPrenom(e.target.value)} />}
              <Code v={code} changer={(v) => { setErreur(''); setCode(v) }} valider={envoyer} erreur={!!erreur && etape === 'retrouver' && !code} />
              <p role="alert" className="min-h-6 text-center font-extrabold text-rouge-t">{erreur}</p>
            </div>
            <Bouton disabled={code.length !== 4 || !prenom.trim() || attente} onClick={envoyer}>{attente ? 'Un instant' : etape === 'code' ? 'C\'est parti' : 'Me revoilà'}</Bouton>
          </>
        )}
      </Entree>
    </div>
  )
}
