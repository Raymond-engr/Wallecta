// Sample values from the design; replace with API data.
const logo = (name: string) => `/images/gift-cards/brands/${name}.png`;

export const brands = [
  { name: "Amazon", logo: logo("amazon"), range: "$5 - $500", kind: "Digital & Physical", rate: "$1,020.00", change: "2.5%", tile: "bg-black" },
  { name: "Apple", logo: logo("apple"), range: "$10 - $500", kind: "Digital", rate: "$980.00", change: "1.8%", tile: "bg-[#d9d9d9]" },
  { name: "Google Play", logo: logo("google-play"), range: "$10 - $200", kind: "Digital", rate: "$960.00", change: "2.1%", tile: "" },
  { name: "Steam", logo: logo("steam"), range: "$10 - $100", kind: "Digital", rate: "$920.00", change: "1.4%", tile: "" },
  { name: "eBay", logo: logo("ebay"), range: "$10 - $500", kind: "Digital", tile: "" },
  { name: "Walmart", logo: logo("walmart"), range: "$10 - $500", kind: "Digital", rate: "$870.00", change: "1.2%", tile: "" },
];
