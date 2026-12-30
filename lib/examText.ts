const symbols = new Map(Object.entries({
  times: "×", div: "÷", cdot: "·", pm: "±", circ: "°", degree: "°",
  le: "≤", leq: "≤", ge: "≥", geq: "≥", neq: "≠", approx: "≈",
  rightarrow: "→", longrightarrow: "→", to: "→", leftarrow: "←",
  leftrightarrow: "↔", rightleftharpoons: "⇌", Delta: "Δ", delta: "δ",
  alpha: "α", beta: "β", gamma: "γ", theta: "θ", pi: "π", mu: "μ",
  rho: "ρ", sigma: "σ", lambda: "λ", Omega: "Ω", ell: "ℓ",
  quad: " ", qquad: " ", space: " ", left: "", right: "",
}));

// Format at display time so old browser records keep their original text and scores.
export function examText(input: string): string {
  const value = input.replace(/(?:해설이\s*도움이\s*(?:됐|되었)나요\s*[?？]?|오류\s*제보)\\?/g, "").trimEnd();
  if (!/[\\^_{}]/.test(value)) return value;
  let text = value
    .replace(/\\(?:rm|bf|it|displaystyle|textstyle)\b[ \t]*/g, "")
    .replace(/\\(?:[ ,;:]|!)/g, token => token === "\\!" ? "" : " ")
    .replace(/\\([%#&])/g, "$1")
    .replace(/\\([a-zA-Z]+)/g, (token, name) => symbols.get(name) ?? token)
    .replace(/\{\s*\}(?=\s*[_^])/g, "")
    .replace(/\^\s*(?:\{\s*°\s*\}|°)/g, "°");

  // Resolve inner groups before outer fractions and formatting commands.
  for (let depth = 0; depth < 12; depth++) {
    const before = text;
    text = text
      .replace(/\\(?:mathrm|mathbf|mathit|text|textrm|operatorname|ce|unit)\s*\{([^{}]*)\}/g, "$1")
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, "√($1)")
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "($1)/($2)")
      .replace(/([_^])(?:\{([0-9+\-=()−]+)\}|([0-9]+))/g, (_, mark, group, digits) => {
        const chars = mark === "^" ? "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾⁻" : "₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎₋";
        return Array.from(String(group ?? digits), ch => chars["0123456789+-=()−".indexOf(ch)]).join("");
      });
    if (text === before) break;
  }
  return text.replace(/([A-Za-z0-9°₀-₉⁰¹²³⁴-⁹])[ \t]+(?=(?:에(?:서)?[는도]?|[은는이가을를도와과])(?:\s|$))/g, "$1")
    .replace(/[ \t]+/g, " ").trim();
}
