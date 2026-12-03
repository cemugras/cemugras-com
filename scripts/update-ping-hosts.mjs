// Finds working Speedtest servers in each game server city and writes them to
// src/lib/ping-hosts.json. Run with: npm run update:ping-hosts
// Dubai and Seoul have no suitable servers, the page uses AWS there instead.
import { writeFile } from "node:fs/promises";

const cities = {
  "amsterdam-nl": { search: "Amsterdam", cc: "NL" },
  "frankfurt-de": { search: "Frankfurt", cc: "DE" },
  "london-gb": { search: "London", cc: "GB" },
  "paris-fr": { search: "Paris", cc: "FR" },
  "madrid-es": { search: "Madrid", cc: "ES" },
  "stockholm-se": { search: "Stockholm", cc: "SE" },
  "warsaw-pl": { search: "Warsaw", cc: "PL" },
  "vienna-at": { search: "Vienna", cc: "AT" },
  "istanbul-tr": { search: "Istanbul", cc: "TR" },
  "johannesburg-za": { search: "Johannesburg", cc: "ZA" },
  "ashburn-us": { search: "Ashburn", cc: "US" },
  "atlanta-us": { search: "Atlanta", cc: "US" },
  "chicago-us": { search: "Chicago", cc: "US" },
  "dallas-us": { search: "Dallas", cc: "US" },
  "seattle-us": { search: "Seattle", cc: "US" },
  "los-angeles-us": { search: "Los Angeles", cc: "US" },
  "san-jose-us": {
    search: ["San Jose", "Santa Clara", "Fremont", "San Francisco"],
    cc: "US",
  },
  "portland-us": { search: "Portland, OR", cc: "US" },
  "miami-us": { search: "Miami", cc: "US" },
  "mexico-city-mx": { search: "Mexico City", cc: "MX" },
  "santiago-cl": { search: "Santiago", cc: "CL" },
  "lima-pe": { search: "Lima", cc: "PE" },
  "buenos-aires-ar": { search: "Buenos Aires", cc: "AR" },
  "sao-paulo-br": { search: "São Paulo", cc: "BR" },
  "mumbai-in": { search: "Mumbai", cc: "IN" },
  "chennai-in": { search: "Chennai", cc: "IN" },
  "singapore-sg": { search: "Singapore", cc: "SG" },
  "hong-kong-hk": { search: "Hong Kong", cc: "HK" },
  "tokyo-jp": { search: "Tokyo", cc: "JP" },
  "sydney-au": { search: "Sydney", cc: "AU" },
};

const HOSTS_PER_CITY = 4;

async function works(host) {
  try {
    const res = await fetch(`https://${host}/speedtest/latency.txt`, {
      headers: { Origin: "https://cemugras.com" },
      signal: AbortSignal.timeout(4000),
    });
    // Browsers need CORS headers to read the response
    return res.ok && res.headers.has("access-control-allow-origin");
  } catch {
    return false;
  }
}

async function findHosts({ search, cc }) {
  // Nearby cities are listed after the main one, for cities with few servers
  const searches = Array.isArray(search) ? search : [search];
  const hosts = [];

  for (const term of searches) {
    const url = new URL("https://www.speedtest.net/api/js/servers");
    url.searchParams.set("engine", "js");
    url.searchParams.set("https_functional", "true");
    url.searchParams.set("limit", "100");
    url.searchParams.set("search", term);

    const servers = await (await fetch(url)).json();
    const city = term.split(",")[0].toLowerCase();
    const candidates = servers.filter(
      (s) =>
        s.cc === cc &&
        s.https_functional &&
        s.name.toLowerCase().startsWith(city),
    );

    for (const server of candidates) {
      if (hosts.length >= HOSTS_PER_CITY) return hosts;
      if (!hosts.includes(server.host) && (await works(server.host))) {
        hosts.push(server.host);
      }
    }
  }
  return hosts;
}

const result = {};
for (const [key, city] of Object.entries(cities)) {
  result[key] = await findHosts(city);
  console.log(`${key.padEnd(18)} ${result[key].length} hosts`);
  if (result[key].length === 0) process.exitCode = 1;
}

await writeFile(
  new URL("../src/lib/ping-hosts.json", import.meta.url),
  JSON.stringify(result, null, 2) + "\n",
);
