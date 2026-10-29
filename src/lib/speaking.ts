import data from "@/data/speaking.json";

export interface Part1Topic { id: string; topic: string; questions: string[]; source: string; guide: string | null }
export interface Part2Card { id: string; title: string; points: string[]; part3: string[]; source: string; guide: string | null }
export interface Part3Topic { id: string; topic: string; questions: string[]; source: string; guide: string | null }

export const SPEAKING = data as unknown as { part1: Part1Topic[]; part2: Part2Card[]; part3: Part3Topic[] };

export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
