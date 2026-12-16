export function parseRestSeconds(rest: string | undefined): number | null {
  if (!rest) return null;
  const match = /(\d+)(?:\s*[–-]\s*(\d+))?\s*([″′"'])/.exec(rest);
  if (!match) return null;
  const value = Number(match[2] ?? match[1]);
  const isMinutes = match[3] === '′' || match[3] === "'";
  return isMinutes ? value * 60 : value;
}
