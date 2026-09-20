export type BrandRow = {
  id: string;
  color: string;
  name: string;
  trackedName: string;
  domains: string[];
  mentions: number;
  isCurrent?: boolean;
};

export const brandRows: BrandRow[] = [
  {
    id: "bewinch",
    color: "#4bb62f",
    name: "Bewinch",
    trackedName: "Bewinch",
    domains: ["bewinch.com"],
    mentions: 42,
    isCurrent: true,
  },
  {
    id: "coway",
    color: "#2769d8",
    name: "Coway",
    trackedName: "Coway",
    domains: ["coway.com.my", "coway.com.sg"],
    mentions: 59,
  },
  {
    id: "novita",
    color: "#d9822b",
    name: "Novita",
    trackedName: "Novita",
    domains: ["novita.com.sg"],
    mentions: 33,
  },
  {
    id: "sterra",
    color: "#884fe6",
    name: "Sterra",
    trackedName: "Sterra",
    domains: ["sterra.sg"],
    mentions: 29,
  },
];
