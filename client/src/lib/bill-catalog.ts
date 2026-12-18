import type {
  BettingPlatform,
  CableProvider,
  ElectricityDisco,
  SavedBettingAccount,
  SavedCableAccount,
  SavedMeter,
} from "@/types/api/bills";

export const cableProviders: CableProvider[] = [
  {
    id: "dstv",
    name: "DStv",
    short: "DStv",
    mark: "D",
    tag: "Satellite",
    identifierLabel: "Smartcard / IUC number",
    placeholder: "7029 384 756",
    help: "Your DStv smartcard number is 10 digits and is printed on the decoder.",
    plans: [
      { id: "padi", name: "Padi", meta: "65+ channels", priceNgn: "4400.00" },
      { id: "yanga", name: "Yanga", meta: "75+ channels", priceNgn: "6000.00" },
      { id: "confam", name: "Confam", meta: "90+ channels", priceNgn: "11000.00" },
      { id: "compact", name: "Compact", meta: "115+ channels", priceNgn: "19000.00", popular: true },
      { id: "compact-plus", name: "Compact Plus", meta: "135+ channels", priceNgn: "30000.00" },
      { id: "premium", name: "Premium", meta: "165+ channels", priceNgn: "44500.00" },
    ],
  },
  {
    id: "gotv",
    name: "GOtv",
    short: "GOtv",
    mark: "G",
    tag: "Digital",
    identifierLabel: "Smartcard / IUC number",
    placeholder: "7030 112 458",
    help: "Your GOtv IUC number is 10 digits and is printed on the decoder.",
    plans: [
      { id: "smallie", name: "Smallie", meta: "48+ channels", priceNgn: "1900.00" },
      { id: "jinja", name: "Jinja", meta: "68+ channels", priceNgn: "3900.00" },
      { id: "jolli", name: "Jolli", meta: "85+ channels", priceNgn: "5700.00", popular: true },
      { id: "max", name: "Max", meta: "105+ channels", priceNgn: "8500.00" },
      { id: "supa", name: "Supa", meta: "125+ channels", priceNgn: "11400.00" },
      { id: "supa-plus", name: "Supa Plus", meta: "145+ channels", priceNgn: "15700.00" },
    ],
  },
  {
    id: "startimes",
    name: "StarTimes",
    short: "StarTimes",
    mark: "ST",
    tag: "Digital",
    identifierLabel: "Smartcard number",
    placeholder: "9033 847 561",
    help: "Your StarTimes smartcard number is 10 digits and is printed on the decoder.",
    plans: [
      { id: "nova", name: "Nova", meta: "35+ channels", priceNgn: "1900.00" },
      { id: "basic", name: "Basic", meta: "60+ channels", priceNgn: "3700.00" },
      { id: "smart", name: "Smart", meta: "80+ channels", priceNgn: "4900.00" },
      { id: "classic", name: "Classic", meta: "95+ channels", priceNgn: "5500.00", popular: true },
      { id: "super", name: "Super", meta: "110+ channels", priceNgn: "9000.00" },
    ],
  },
  {
    id: "showmax",
    name: "Showmax",
    short: "Showmax",
    mark: "m",
    tag: "Streaming",
    identifierLabel: "Showmax account number",
    placeholder: "5520 884 190",
    help: "Find your account number under Account settings in the Showmax app.",
    plans: [
      {
        id: "entertainment",
        name: "Entertainment",
        meta: "Series & movies · 1 device",
        priceNgn: "3200.00",
        popular: true,
      },
      {
        id: "premier-league",
        name: "Premier League",
        meta: "All football · Mobile",
        priceNgn: "4500.00",
      },
      { id: "full", name: "Full", meta: "Everything · 4 devices", priceNgn: "6500.00" },
    ],
  },
];

export const savedCableAccounts: SavedCableAccount[] = [
  {
    id: "saved-dstv-home",
    providerId: "dstv",
    label: "DStv · Home",
    customerId: "7029384756",
  },
  {
    id: "saved-gotv-lagos",
    providerId: "gotv",
    label: "GOtv · Lagos duplex",
    customerId: "7030112458",
  },
  {
    id: "saved-startimes-shop",
    providerId: "startimes",
    label: "StarTimes · Shop",
    customerId: "9033847561",
  },
];

export function cableProviderById(id: string) {
  return cableProviders.find((provider) => provider.id === id) ?? cableProviders[0];
}

export function cablePlanById(providerId: string, planId: string) {
  const provider = cableProviderById(providerId);
  return provider.plans.find((plan) => plan.id === planId) ?? provider.plans[0];
}

export const electricityDiscos: ElectricityDisco[] = [
  {
    id: "ekedc",
    name: "Eko (EKEDC)",
    short: "EKEDC",
    mark: "EK",
    tag: "Lagos Island / Lekki",
    placeholder: "0412 334 5671",
    address: "12B Admiralty Way, Lekki",
    band: "Band A",
    rateNgnPerKwh: 225,
    popular: true,
  },
  {
    id: "ikedc",
    name: "Ikeja Electric",
    short: "IKEDC",
    mark: "IE",
    tag: "Lagos Mainland",
    placeholder: "0523 117 8902",
    address: "5 Allen Avenue, Ikeja",
    band: "Band A",
    rateNgnPerKwh: 225,
    popular: true,
  },
  {
    id: "aedc",
    name: "Abuja (AEDC)",
    short: "AEDC",
    mark: "AE",
    tag: "Abuja",
    placeholder: "0341 889 0213",
    address: "Plot 24 Gwarinpa Estate",
    band: "Band A",
    rateNgnPerKwh: 225,
    popular: true,
  },
  {
    id: "phed",
    name: "Port Harcourt (PHED)",
    short: "PHED",
    mark: "PH",
    tag: "Rivers",
    placeholder: "0712 556 0918",
    address: "18 Woji Road, GRA",
    band: "Band B",
    rateNgnPerKwh: 200,
    popular: true,
  },
  {
    id: "ibedc",
    name: "Ibadan (IBEDC)",
    short: "IBEDC",
    mark: "IB",
    tag: "Oyo / Ogun / Osun",
    placeholder: "0612 448 9031",
    address: "Ring Road, Ibadan",
    band: "Band B",
    rateNgnPerKwh: 200,
  },
  {
    id: "kedco",
    name: "Kano (KEDCO)",
    short: "KEDCO",
    mark: "KD",
    tag: "Kano / Jigawa",
    placeholder: "0812 774 2260",
    address: "11 Ahmadu Bello Way, Kano",
    band: "Band B",
    rateNgnPerKwh: 200,
  },
  {
    id: "eedc",
    name: "Enugu (EEDC)",
    short: "EEDC",
    mark: "EN",
    tag: "Enugu / Anambra",
    placeholder: "0912 330 7745",
    address: "2 Okpara Avenue, Enugu",
    band: "Band B",
    rateNgnPerKwh: 200,
  },
  {
    id: "bedc",
    name: "Benin (BEDC)",
    short: "BEDC",
    mark: "BN",
    tag: "Edo / Delta",
    placeholder: "0221 556 8930",
    address: "5 Akpakpava Street, Benin",
    band: "Band B",
    rateNgnPerKwh: 200,
  },
  {
    id: "jed",
    name: "Jos (JED)",
    short: "JED",
    mark: "JS",
    tag: "Plateau",
    placeholder: "0731 442 9018",
    address: "8 Rukuba Road, Jos",
    band: "Band B",
    rateNgnPerKwh: 200,
  },
  {
    id: "kaedco",
    name: "Kaduna (KAEDCO)",
    short: "KAEDCO",
    mark: "KA",
    tag: "Kaduna",
    placeholder: "0621 337 5580",
    address: "3 Junction Road, Kaduna",
    band: "Band B",
    rateNgnPerKwh: 200,
  },
  {
    id: "yedc",
    name: "Yola (YEDC)",
    short: "YEDC",
    mark: "YL",
    tag: "Adamawa",
    placeholder: "0741 225 6684",
    address: "10 Galadima Aminu Way, Yola",
    band: "Band B",
    rateNgnPerKwh: 200,
  },
];

export const savedMeters: SavedMeter[] = [
  {
    id: "saved-ekedc-home",
    discoId: "ekedc",
    label: "EKEDC · Home",
    meterNumber: "04123345671",
    meterType: "prepaid",
  },
  {
    id: "saved-ikedc-shop",
    discoId: "ikedc",
    label: "Ikeja Electric · Shop",
    meterNumber: "05231178902",
    meterType: "prepaid",
  },
];

export function electricityDiscoById(id: string) {
  return electricityDiscos.find((disco) => disco.id === id) ?? electricityDiscos[0];
}

export const popularElectricityDiscos = electricityDiscos.filter((disco) => disco.popular);

export const bettingPlatforms: BettingPlatform[] = [
  {
    id: "bet9ja",
    name: "Bet9ja",
    short: "Bet9ja",
    mark: "B9",
    tag: "Sportsbook",
    identifierLabel: "Bet9ja user ID",
    placeholder: "e.g. 8094 221 330",
    help: "Your Bet9ja user ID is 10 digits and is found on your profile.",
  },
  {
    id: "sportybet",
    name: "SportyBet",
    short: "SportyBet",
    mark: "SB",
    tag: "Sportsbook",
    identifierLabel: "SportyBet account number",
    placeholder: "e.g. 9012 445 780",
    help: "Your SportyBet account number is 10 digits and is found in the app profile.",
  },
  {
    id: "1xbet",
    name: "1xBet",
    short: "1xBet",
    mark: "1X",
    tag: "Sports + Casino",
    identifierLabel: "1xBet client ID",
    placeholder: "e.g. 7742 118 903",
    help: "Your 1xBet client ID is 10 digits and is shown under My Account.",
  },
  {
    id: "betway",
    name: "Betway",
    short: "Betway",
    mark: "BW",
    tag: "Sportsbook",
    identifierLabel: "Betway account number",
    placeholder: "e.g. 6620 559 114",
    help: "Your Betway account number is 10 digits and is shown on your profile.",
  },
];

export const savedBettingAccounts: SavedBettingAccount[] = [
  {
    id: "saved-bet9ja-main",
    platformId: "bet9ja",
    label: "Bet9ja · Main",
    customerId: "8094221330",
  },
  {
    id: "saved-sportybet-main",
    platformId: "sportybet",
    label: "SportyBet · Main",
    customerId: "9012445780",
  },
];

export function bettingPlatformById(id: string) {
  return bettingPlatforms.find((platform) => platform.id === id) ?? bettingPlatforms[0];
}
