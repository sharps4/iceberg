import creerMagasin from './magasin';
import { icebergParDefaut } from './iceberg';

const magasin = creerMagasin('iceberg:principal', icebergParDefaut);

export const getIceberg = magasin.get;
export const setIceberg = magasin.set;
export const reinitialiser = magasin.reinitialiser;
export const getBase = magasin.getBase;
export const apresPublication = magasin.apresPublication;
export const aDesModificationsLocales = magasin.aDesModificationsLocales;
export const useIceberg = magasin.useValeur;
