export type PingRegion = {
  id: string;
  city: string;
  country: string;
  group: RegionGroup;
};

export type RegionGroup =
  | "Europe"
  | "Middle East & Africa"
  | "North America"
  | "South America"
  | "Asia Pacific";

export const regionGroups: RegionGroup[] = [
  "Europe",
  "Middle East & Africa",
  "North America",
  "South America",
  "Asia Pacific",
];

/** AWS regions, which host servers for many online games. */
export const pingRegions: PingRegion[] = [
  { id: "eu-central-1", city: "Frankfurt", country: "DE", group: "Europe" },
  { id: "eu-west-1", city: "Dublin", country: "IE", group: "Europe" },
  { id: "eu-west-2", city: "London", country: "GB", group: "Europe" },
  { id: "eu-west-3", city: "Paris", country: "FR", group: "Europe" },
  { id: "eu-north-1", city: "Stockholm", country: "SE", group: "Europe" },
  { id: "eu-south-1", city: "Milan", country: "IT", group: "Europe" },
  { id: "eu-south-2", city: "Spain", country: "ES", group: "Europe" },
  { id: "eu-central-2", city: "Zurich", country: "CH", group: "Europe" },
  { id: "il-central-1", city: "Tel Aviv", country: "IL", group: "Middle East & Africa" },
  { id: "me-central-1", city: "UAE", country: "AE", group: "Middle East & Africa" },
  { id: "af-south-1", city: "Cape Town", country: "ZA", group: "Middle East & Africa" },
  { id: "us-east-1", city: "N. Virginia", country: "US", group: "North America" },
  { id: "us-east-2", city: "Ohio", country: "US", group: "North America" },
  { id: "us-west-1", city: "N. California", country: "US", group: "North America" },
  { id: "us-west-2", city: "Oregon", country: "US", group: "North America" },
  { id: "ca-central-1", city: "Montreal", country: "CA", group: "North America" },
  { id: "sa-east-1", city: "São Paulo", country: "BR", group: "South America" },
  { id: "ap-south-1", city: "Mumbai", country: "IN", group: "Asia Pacific" },
  { id: "ap-southeast-1", city: "Singapore", country: "SG", group: "Asia Pacific" },
  { id: "ap-east-1", city: "Hong Kong", country: "HK", group: "Asia Pacific" },
  { id: "ap-northeast-1", city: "Tokyo", country: "JP", group: "Asia Pacific" },
  { id: "ap-northeast-2", city: "Seoul", country: "KR", group: "Asia Pacific" },
  { id: "ap-southeast-2", city: "Sydney", country: "AU", group: "Asia Pacific" },
];

export function pingUrl(regionId: string) {
  return `https://dynamodb.${regionId}.amazonaws.com/ping`;
}

export const pingQuality = [
  { max: 50, label: "Excellent", color: "#7ee0b5" },
  { max: 100, label: "Good", color: "#b5e07e" },
  { max: 150, label: "Playable", color: "#f5d46b" },
  { max: 250, label: "High", color: "#f59e4b" },
  { max: Infinity, label: "Very high", color: "#f0605a" },
];

export function qualityOf(ms: number) {
  return pingQuality.find((q) => ms < q.max)!;
}
