export const magnitudeScale = [
  { min: 5, color: "#f0605a", label: "5+" },
  { min: 4, color: "#f59e4b", label: "4 – 5" },
  { min: 3, color: "#f5d46b", label: "3 – 4" },
  { min: 2, color: "#7ee0b5", label: "2 – 3" },
  { min: -Infinity, color: "#6b7a8a", label: "< 2" },
];

export function magnitudeColor(magnitude: number) {
  return magnitudeScale.find((step) => magnitude >= step.min)!.color;
}

export function magnitudeRadius(magnitude: number) {
  return Math.max(3, 2 + magnitude * magnitude * 0.9);
}
