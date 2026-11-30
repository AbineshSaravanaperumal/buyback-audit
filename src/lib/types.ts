export interface ParsedBlock {
  /** Event or block title */
  title: string;
  /** Start time (local) */
  start: Date;
  /** End time (local) */
  end: Date;
  /** Duration in fractional hours */
  hours: number;
}

// The block after Groq classification – includes all fields required for stats and UI editing.
export interface ClassifiedBlock extends ParsedBlock {
  category: string; // Meeting|Admin|Deep Work|Sales|Content|Family-Personal|Recharge|Travel|Reactive
  energy: "green" | "yellow" | "red";
  drip: "Delegate" | "Replace" | "Invest" | "Produce";
  right_direction: boolean;
  right_person: boolean;
  verdict: "keep" | "stop" | "delegate" | "eliminate";
}
