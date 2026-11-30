// Shared selection state, so a head and its window always show the same thing (choose in the head, the
// window follows; act in the window, the head's display follows).

import { CATS, SHOWS, firstCategory, productsIn, type Category, type Product } from "./data";

type L = () => void;

function emitter() {
  const ls = new Set<L>();
  return {
    on(fn: L) {
      ls.add(fn);
      return () => void ls.delete(fn);
    },
    emit() {
      ls.forEach((f) => f());
    },
  };
}

// ------------------------------------------------------------------ merch

const mE = emitter();
export const merch = {
  cat: firstCategory() as Category,
  i: 0,
  size: null as string | null,
  on: mE.on,
  list(): Product[] {
    return productsIn(merch.cat);
  },
  product(): Product | null {
    const l = merch.list();
    return l.length ? l[((merch.i % l.length) + l.length) % l.length] : null;
  },
  setCat(c: Category) {
    if (merch.cat !== c) {
      merch.cat = c;
      merch.i = 0;
      merch.size = null;
    }
    mE.emit();
  },
  stepCat(d: number) {
    const k = CATS.indexOf(merch.cat);
    merch.setCat(CATS[(k + d + CATS.length) % CATS.length]);
  },
  step(d: number) {
    const n = merch.list().length;
    if (!n) return;
    merch.i = (merch.i + d + n) % n;
    merch.size = null;
    mE.emit();
  },
  set(i: number) {
    merch.i = i;
    merch.size = null;
    mE.emit();
  },
  setSize(s: string | null) {
    merch.size = s;
    mE.emit();
  },
};

// ------------------------------------------------------------------ tour

const tE = emitter();
export const tour = {
  row: 0,
  on: tE.on,
  set(i: number) {
    tour.row = ((i % SHOWS.length) + SHOWS.length) % SHOWS.length;
    tE.emit();
  },
  step(d: number) {
    tour.set(tour.row + d);
  },
};
