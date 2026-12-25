/** Un long calcul coupé en petits morceaux, pour que l'écran puisse se redessiner entre deux. Il dit où il en est, de 0 à 1. */
export type Work<T> = Generator<number, T>;

/** Fait tout d'un coup. */
export function finish<T>(work: Work<T>): T {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** Fait un calcul à l'intérieur d'un autre, dont il occupe la part `from`–`to`. */
export function* within<T>(work: Work<T>, from: number, to: number): Work<T> {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    yield from + (to - from) * step.value;
  }
}
