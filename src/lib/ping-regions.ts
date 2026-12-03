import pingHosts from "@/lib/ping-hosts.json";

type City = keyof typeof pingHosts;

type Probe = { aws: string } | { city: City };

type TargetDef = {
  name: string;
  detail: string;
  country: string;
  group: string;
  probe: Probe;
};

export type PingTarget = {
  id: string;
  name: string;
  detail: string;
  country: string;
  group: string;
  /** Endpoints to try in order, the first one that responds is measured */
  urls: string[];
};

export type Game = {
  id: string;
  name: string;
  note: string;
  targets: PingTarget[];
};

const aws = (
  group: string,
  region: string,
  city: string,
  country: string,
  detail = region,
): TargetDef => ({
  name: city,
  detail,
  country,
  group,
  probe: { aws: region },
});

const city = (
  group: string,
  key: City,
  name: string,
  country: string,
  detail = "",
): TargetDef => ({ name, detail, country, group, probe: { city: key } });

function resolve(defs: TargetDef[]): PingTarget[] {
  return defs.map((def) => {
    const urls =
      "aws" in def.probe
        ? [`https://dynamodb.${def.probe.aws}.amazonaws.com/ping`]
        : pingHosts[def.probe.city].map(
            (host) => `https://${host}/speedtest/latency.txt`,
          );
    const key = "aws" in def.probe ? def.probe.aws : def.probe.city;
    return {
      id: `${def.group}-${def.name}-${key}`,
      name: def.name,
      detail: def.detail,
      country: def.country,
      group: def.group,
      urls,
    };
  });
}

const EU = "Europe";
const MEA = "Middle East & Africa";
const NA = "North America";
const SA = "South America";
const AP = "Asia Pacific";

const general = [
  aws(EU, "eu-central-1", "Frankfurt", "DE"),
  aws(EU, "eu-west-1", "Dublin", "IE"),
  aws(EU, "eu-west-2", "London", "GB"),
  aws(EU, "eu-west-3", "Paris", "FR"),
  aws(EU, "eu-north-1", "Stockholm", "SE"),
  aws(EU, "eu-south-1", "Milan", "IT"),
  aws(EU, "eu-south-2", "Spain", "ES"),
  aws(EU, "eu-central-2", "Zurich", "CH"),
  aws(MEA, "il-central-1", "Tel Aviv", "IL"),
  aws(MEA, "me-central-1", "UAE", "AE"),
  aws(MEA, "af-south-1", "Cape Town", "ZA"),
  aws(NA, "us-east-1", "N. Virginia", "US"),
  aws(NA, "us-east-2", "Ohio", "US"),
  aws(NA, "us-west-1", "N. California", "US"),
  aws(NA, "us-west-2", "Oregon", "US"),
  aws(NA, "ca-central-1", "Montreal", "CA"),
  aws(SA, "sa-east-1", "São Paulo", "BR"),
  aws(AP, "ap-south-1", "Mumbai", "IN"),
  aws(AP, "ap-southeast-1", "Singapore", "SG"),
  aws(AP, "ap-east-1", "Hong Kong", "HK"),
  aws(AP, "ap-northeast-1", "Tokyo", "JP"),
  aws(AP, "ap-northeast-2", "Seoul", "KR"),
  aws(AP, "ap-southeast-2", "Sydney", "AU"),
];

// Valve's official relay list (Steam Datagram Relay), excluding China
const cs2 = [
  city(EU, "amsterdam-nl", "Amsterdam", "NL"),
  city(EU, "frankfurt-de", "Frankfurt", "DE"),
  city(EU, "london-gb", "London", "GB"),
  city(EU, "madrid-es", "Madrid", "ES"),
  city(EU, "paris-fr", "Paris", "FR"),
  city(EU, "stockholm-se", "Stockholm", "SE"),
  city(EU, "vienna-at", "Vienna", "AT"),
  city(EU, "warsaw-pl", "Warsaw", "PL"),
  // No suitable speed test servers in Dubai and Seoul, AWS has data centers there
  aws(MEA, "me-central-1", "Dubai", "AE", ""),
  city(MEA, "johannesburg-za", "Johannesburg", "ZA"),
  city(NA, "ashburn-us", "Sterling", "US", "Virginia"),
  city(NA, "atlanta-us", "Atlanta", "US"),
  city(NA, "chicago-us", "Chicago", "US"),
  city(NA, "dallas-us", "Dallas", "US"),
  city(NA, "los-angeles-us", "Los Angeles", "US"),
  city(NA, "seattle-us", "Seattle", "US"),
  city(SA, "buenos-aires-ar", "Buenos Aires", "AR"),
  city(SA, "lima-pe", "Lima", "PE"),
  city(SA, "santiago-cl", "Santiago", "CL"),
  city(SA, "sao-paulo-br", "São Paulo", "BR"),
  city(AP, "mumbai-in", "Mumbai", "IN"),
  city(AP, "chennai-in", "Chennai", "IN"),
  city(AP, "singapore-sg", "Singapore", "SG"),
  city(AP, "hong-kong-hk", "Hong Kong", "HK"),
  city(AP, "tokyo-jp", "Tokyo", "JP"),
  aws(AP, "ap-northeast-2", "Seoul", "KR", ""),
  city(AP, "sydney-au", "Sydney", "AU"),
];

const valorant = [
  city("EU", "frankfurt-de", "Frankfurt", "DE"),
  city("EU", "london-gb", "London", "GB"),
  city("EU", "paris-fr", "Paris", "FR"),
  city("EU", "madrid-es", "Madrid", "ES"),
  city("EU", "stockholm-se", "Stockholm", "SE"),
  city("EU", "warsaw-pl", "Warsaw", "PL"),
  city("EU", "istanbul-tr", "Istanbul", "TR"),
  city("NA", "ashburn-us", "Ashburn", "US", "Virginia"),
  city("NA", "atlanta-us", "Atlanta", "US"),
  city("NA", "chicago-us", "Chicago", "US"),
  city("NA", "dallas-us", "Dallas", "US"),
  city("NA", "portland-us", "Portland", "US", "Oregon"),
  city("NA", "san-jose-us", "San Jose", "US", "California"),
  city("LATAM", "mexico-city-mx", "Mexico City", "MX"),
  city("LATAM", "miami-us", "Miami", "US"),
  city("LATAM", "santiago-cl", "Santiago", "CL"),
  city("BR", "sao-paulo-br", "São Paulo", "BR"),
  city("AP", "hong-kong-hk", "Hong Kong", "HK"),
  city("AP", "mumbai-in", "Mumbai", "IN"),
  city("AP", "singapore-sg", "Singapore", "SG"),
  city("AP", "sydney-au", "Sydney", "AU"),
  city("AP", "tokyo-jp", "Tokyo", "JP"),
  aws("KR", "ap-northeast-2", "Seoul", "KR", ""),
];

const lol = [
  city(EU, "amsterdam-nl", "EUW", "NL", "Amsterdam"),
  city(EU, "frankfurt-de", "EUNE", "DE", "Frankfurt"),
  city(EU, "istanbul-tr", "TR", "TR", "Istanbul"),
  city(NA, "chicago-us", "NA", "US", "Chicago"),
  city(NA, "miami-us", "LAN", "US", "Miami"),
  city(SA, "sao-paulo-br", "BR", "BR", "São Paulo"),
  city(SA, "santiago-cl", "LAS", "CL", "Santiago"),
  city(AP, "tokyo-jp", "JP", "JP", "Tokyo"),
  aws(AP, "ap-northeast-2", "KR", "KR", "Seoul"),
  city(AP, "sydney-au", "OCE", "AU", "Sydney"),
];

// PUBG runs on AWS, each game region is measured to its AWS data center
const pubg = [
  aws("EU", "eu-central-1", "Frankfurt", "DE"),
  aws("NA", "us-east-1", "N. Virginia", "US"),
  aws("NA", "us-west-2", "Oregon", "US"),
  aws("SA", "sa-east-1", "São Paulo", "BR"),
  aws("AS · KR/JP", "ap-northeast-2", "Seoul", "KR"),
  aws("AS · KR/JP", "ap-northeast-1", "Tokyo", "JP"),
  aws("SEA", "ap-southeast-1", "Singapore", "SG"),
  aws("OC", "ap-southeast-2", "Sydney", "AU"),
];

export const games: Game[] = [
  {
    id: "general",
    name: "General",
    note: "Amazon Web Services data centers, where many online games run their servers.",
    targets: resolve(general),
  },
  {
    id: "cs2",
    name: "CS2",
    note: "Cities from Valve's official relay network list, which Counter-Strike 2 matchmaking uses. Each city is measured through a speed test server in the same city.",
    targets: resolve(cs2),
  },
  {
    id: "valorant",
    name: "Valorant",
    note: "Commonly reported VALORANT server cities. Riot doesn't publish an official list, so locations may change. Each city is measured through a speed test server in the same city.",
    targets: resolve(valorant),
  },
  {
    id: "lol",
    name: "LoL",
    note: "Commonly reported League of Legends server locations. Riot doesn't publish an official list, so locations may change. Each city is measured through a speed test server in the same city.",
    targets: resolve(lol),
  },
  {
    id: "pubg",
    name: "PUBG",
    note: "PUBG: Battlegrounds runs on Amazon Web Services. Each game region is measured to the AWS data center commonly used for it.",
    targets: resolve(pubg),
  },
];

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
