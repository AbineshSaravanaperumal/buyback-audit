import { ClassifiedBlock } from "./types";

export interface AuditStats {
  totalHours: number;
  leakHours: number;
  buybackRate: number;
  leakCost: number;
  energy: Record<string, number>;
  drip: Record<string, number>;
}

export function computeStats(
  blocks: ClassifiedBlock[],
  income: number = 0
): AuditStats {
  const totalHours = blocks.reduce((sum, b) => sum + (Number(b.hours) || 0), 0);
  const leakHours = blocks
    .filter(
      (b) =>
        b.energy === "red" ||
        b.drip === "Delegate" ||
        b.drip === "Replace" ||
        b.verdict === "stop" ||
        b.verdict === "delegate" ||
        b.verdict === "eliminate"
    )
    .reduce((sum, b) => sum + (Number(b.hours) || 0), 0);

  const annualizedHours = 2000;
  const buybackRate = income > 0 ? income / annualizedHours / 4 : 0;
  const leakCost = leakHours * buybackRate;

  const energy: Record<string, number> = { green: 0, yellow: 0, red: 0 };
  const drip: Record<string, number> = {
    Delegate: 0,
    Replace: 0,
    Invest: 0,
    Produce: 0,
  };

  for (const b of blocks) {
    const hrs = Number(b.hours) || 0;
    if (b.energy) {
      energy[b.energy] = (energy[b.energy] ?? 0) + hrs;
    }
    if (b.drip) {
      drip[b.drip] = (drip[b.drip] ?? 0) + hrs;
    }
  }

  return {
    totalHours,
    leakHours,
    buybackRate,
    leakCost,
    energy,
    drip,
  };
}
