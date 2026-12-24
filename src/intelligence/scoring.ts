export const riskCeiling = 140;
export function riskScale(raw: number) {
  return Math.round(
    (Math.max(0, Math.min(riskCeiling, raw)) * 100) / riskCeiling,
  );
}

export function riskSeverity(score: number) {
  return score >= 75
    ? "Critical"
    : score >= 50
      ? "High"
      : score >= 25
        ? "Watch"
        : "Info";
}
