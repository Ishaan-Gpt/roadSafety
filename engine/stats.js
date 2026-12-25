// Small statistics kit: no dependencies, same results in Node and in the browser.

/** log Gamma (Lanczos). */
export function lgamma(x) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let s = 1.000000000190015;
  for (const c of g) s += c / ++y;
  return -t + Math.log((2.5066282746310005 * s) / x);
}

/** Regularised lower incomplete gamma P(a, x): the chance that a Gamma(a, 1) variable is below x. */
export function gammaP(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let term = 1 / a, sum = term;
    for (let n = 1; n < 500; n++) { term *= x / (a + n); sum += term; if (term < sum * 1e-12) break; }
    return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = 1 / (Math.abs(an * d + b) < 1e-300 ? 1e-300 : an * d + b);
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-12) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}

/** P(X >= k) for a Poisson count with mean mu. */
export const poissonTail = (k, mu) => (k <= 0 ? 1 : mu <= 0 ? 0 : gammaP(k, mu));

/** Gamma prior (shape a, rate b) for the crash rate of ordinary stretches, by the method of moments. */
export function gammaPrior(counts) {
  const n = counts.length;
  const mean = counts.reduce((s, x) => s + x, 0) / Math.max(1, n);
  const v = counts.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1);
  if (!(mean > 0)) return { a: 0.5, b: 1, mean: 0 };
  const extra = Math.max(v - mean, mean * 0.05); // spread beyond pure chance; floored so the prior is never infinitely sure
  return { a: (mean * mean) / extra, b: mean / extra, mean };
}

/** Empirical Bayes: what the stretch's true rate looks like after x crashes, pulled towards ordinary stretches. */
export function posterior(prior, x, exposure = 1) {
  const a = prior.a + x, b = prior.b + exposure;
  return { mean: a / b, above: (t) => 1 - gammaP(a, t * b) };
}

export const median = (list) => {
  const s = list.slice().sort((p, q) => p - q);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
