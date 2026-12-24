// La photo de famille : une affaire d'écran, la base n'en sait rien. La télé de l'hôte l'ouvre et la ferme.
import { useSyncExternalStore } from 'react'

let ouverte = false
const abonnes = new Set<() => void>()
export const photo = (o: boolean) => { if (o !== ouverte) { ouverte = o; abonnes.forEach((f) => f()) } }
export const usePhoto = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => ouverte)
