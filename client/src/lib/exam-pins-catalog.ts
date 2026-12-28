import type { ExamBoard } from "@/types/api/bills";

export const MAX_EXAM_PINS = 5;

export const examBoards: ExamBoard[] = [
  {
    id: "waec",
    name: "WAEC Result Checker",
    shortName: "WAEC",
    description: "West African Examinations Council",
    priceNgn: "3500.00",
    turnaround: "Instant",
    mark: "WA",
    gradientClass: "bg-gradient-to-br from-[#1f6feb] to-[#0b3a9e]",
  },
  {
    id: "neco",
    name: "NECO Result Checker",
    shortName: "NECO",
    description: "National Examinations Council",
    priceNgn: "1500.00",
    turnaround: "Instant",
    mark: "NE",
    gradientClass: "bg-gradient-to-br from-[#16a34a] to-[#0b6b35]",
  },
  {
    id: "nabteb",
    name: "NABTEB Result Checker",
    shortName: "NABTEB",
    description: "National Business and Technical Examinations Board",
    priceNgn: "1500.00",
    turnaround: "Instant",
    mark: "NA",
    gradientClass: "bg-gradient-to-br from-[#f97316] to-[#b93a06]",
  },
  {
    id: "nbais",
    name: "NBAIS Result Checker",
    shortName: "NBAIS",
    description: "National Board for Arabic and Islamic Studies",
    priceNgn: "1200.00",
    turnaround: "Instant",
    mark: "NB",
    gradientClass: "bg-gradient-to-br from-[#0ea5a4] to-[#0f5f66]",
  },
];

export function examBoardById(id: string | undefined): ExamBoard {
  return examBoards.find((board) => board.id === id) ?? examBoards[0];
}
