import creerMagasin from './magasin';
import { evenementsParDefaut } from './evenements';

const magasin = creerMagasin('iceberg:evenements', evenementsParDefaut);

export const getEvenements = magasin.get;
export const setEvenements = magasin.set;
export const subscribe = magasin.subscribe;
export const reinitialiser = magasin.reinitialiser;
export const getBase = magasin.getBase;
export const apresPublication = magasin.apresPublication;
export const aDesModificationsLocales = magasin.aDesModificationsLocales;
export const useEvenements = magasin.useValeur;

export function findEvenement(id) {
  return magasin.get().find((evenement) => evenement.id === id) || null;
}
