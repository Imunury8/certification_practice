const structures = new Map([
  ["C₆H₅–NH₂", "amino"],
  ["C₆H₅–OH", "hydroxy"],
  ["C₆H₅–NO₂", "nitro"],
  ["C₆H₅–Cl", "chloro"],
  ["C₆H₅–CH₃", "methyl"],
]);

export function choiceDiagrams(label: string) {
  const structure = structures.get(label);
  return structure ? [`/moducbt/structures/${structure}.svg`] : [];
}
