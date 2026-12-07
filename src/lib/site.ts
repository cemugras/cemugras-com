export const site = {
  name: "Cem Ugras",
  url: "https://cemugras.com",
  title: "Cem Ugras · Software Engineer",
  description:
    "Software engineer building free, open source tools for the web and mobile.",
  roles: ["Software Engineer", "Gamer", "Full Time Learner"],
};

export type SocialLink = {
  label: string;
  href: string;
  icon: "github" | "linkedin" | "coffee";
};

export const socials: SocialLink[] = [
  { label: "GitHub", href: "https://github.com/cemugras", icon: "github" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/cemugras/",
    icon: "linkedin",
  },
  {
    label: "Buy me a coffee",
    href: "https://www.buymeacoffee.com/cemugras",
    icon: "coffee",
  },
];

export type Tool = {
  slug: string;
  title: string;
  description: string;
  status: "live" | "soon";
};

export const tools: Tool[] = [
  {
    slug: "my-ip",
    title: "What is my IP",
    description: "Your public IP address, ISP and approximate location on a map.",
    status: "live",
  },
  {
    slug: "earthquakes",
    title: "Earthquakes",
    description: "Latest earthquakes in Turkey on a live map and list.",
    status: "live",
  },
  {
    slug: "game-ping",
    title: "Game Server Ping",
    description: "Test your ping to CS2, Valorant, LoL and PUBG servers.",
    status: "live",
  },
  {
    slug: "where-am-i",
    title: "Where Am I?",
    description: "Guess where a random street is, solo or with up to 5 friends.",
    status: "live",
  },
];
