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
    status: "soon",
  },
  {
    slug: "earthquakes",
    title: "Earthquakes",
    description: "Latest earthquakes in Turkey as a live table and map.",
    status: "soon",
  },
  {
    slug: "game-ping",
    title: "Game Server Ping",
    description: "Measure your latency to popular game server regions.",
    status: "soon",
  },
];
