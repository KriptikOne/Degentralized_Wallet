import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const MAGIC_NUMBERS = [
  0.042069, 0.04269, 0.4269, 0.42069, 0.0420, 0.420,
  4.2069, 420.69, 420, 69, 69.420, 6.9420, 0.69420,
  0.069420, 0.069
];

export function isMagicNumber(price: number): boolean {
  return MAGIC_NUMBERS.some(num => Math.abs(price - num) < 0.00001);
}

export function formatPNL(pnl: number): { text: string; className: string } {
  const formatted = pnl.toFixed(2);
  const prefix = pnl >= 0 ? '+' : '';
  const className = pnl >= 0 ? 'text-green-500' : 'text-red-500';
  return {
    text: `${prefix}$${formatted}`,
    className,
  };
}