import type {
  FlightAirlineId,
  FlightCabin,
  FlightFare,
  FlightPassenger,
  FlightSearchArgs,
} from "@/types/api/flights";

export const FLIGHT_HOLD_MS = 10 * 60 * 1000;
export const FLIGHT_FARE_CHECK_MS = 650;
export const FLIGHT_PIN_LENGTH = 4;
export const MAX_FLIGHT_PASSENGERS = 3;

const NG_AIRPORTS = new Set(["LOS", "ABV", "PHC"]);

export interface FlightAirport {
  code: string;
  city: string;
  name: string;
  country: string;
}

export interface FlightAirlineBrand {
  id: FlightAirlineId;
  name: string;
  code: string;
  logoClass: string;
}

export const flightAirportMap: Record<string, FlightAirport> = {
  LOS: { code: "LOS", city: "Lagos", name: "Murtala Muhammed Intl", country: "Nigeria" },
  ABV: { code: "ABV", city: "Abuja", name: "Nnamdi Azikiwe Intl", country: "Nigeria" },
  PHC: { code: "PHC", city: "Port Harcourt", name: "Omagwa Intl", country: "Nigeria" },
  LHR: { code: "LHR", city: "London", name: "Heathrow", country: "United Kingdom" },
  DXB: { code: "DXB", city: "Dubai", name: "Dubai Intl", country: "United Arab Emirates" },
  JNB: { code: "JNB", city: "Johannesburg", name: "O.R. Tambo Intl", country: "South Africa" },
};

export const flightAirports = Object.values(flightAirportMap);

export const flightAirlines: Record<FlightAirlineId, FlightAirlineBrand> = {
  airpeace: {
    id: "airpeace",
    name: "Air Peace",
    code: "P4",
    logoClass: "bg-[rgba(11,122,75,0.13)] text-[#0b7a4b]",
  },
  ibom: {
    id: "ibom",
    name: "Ibom Air",
    code: "QI",
    logoClass: "bg-[rgba(225,150,10,0.16)] text-[#9a6200]",
  },
  united: {
    id: "united",
    name: "United Nigeria",
    code: "UN",
    logoClass: "bg-[rgba(28,93,179,0.13)] text-[#1c5db3]",
  },
  ba: {
    id: "ba",
    name: "British Airways",
    code: "BA",
    logoClass: "bg-[rgba(31,58,110,0.13)] text-[#1f3a6e]",
  },
  qatar: {
    id: "qatar",
    name: "Qatar Airways",
    code: "QR",
    logoClass: "bg-[rgba(92,10,46,0.13)] text-[#5c0a2e]",
  },
  emirates: {
    id: "emirates",
    name: "Emirates",
    code: "EK",
    logoClass: "bg-[rgba(200,16,46,0.13)] text-[#a50d27]",
  },
  sa: {
    id: "sa",
    name: "South African Airways",
    code: "SA",
    logoClass: "bg-[rgba(11,110,79,0.13)] text-[#0b6e4f]",
  },
};

export const flightCabinOptions: { value: FlightCabin; label: string }[] = [
  { value: "economy", label: "Economy" },
  { value: "business", label: "Business" },
];

export const flightPassengerOptions = [
  { value: 1, label: "1 adult" },
  { value: 2, label: "2 adults" },
  { value: 3, label: "3 adults" },
] as const;

export const flightNationalities = [
  "Nigerian",
  "British",
  "American",
  "Ghanaian",
  "South African",
  "Other",
] as const;

export const popularFlightRoutes = [
  { from: "LOS", to: "ABV", label: "Lagos to Abuja" },
  { from: "LOS", to: "LHR", label: "Lagos to London" },
  { from: "ABV", to: "LOS", label: "Abuja to Lagos" },
] as const;

interface RouteTemplate {
  airlineId: FlightAirlineId;
  flightNumber: string;
  departTime: string;
  minutes: number;
  price: number;
  stops?: string;
}

const routeTemplates: Record<string, RouteTemplate[]> = {
  "LOS-ABV": [
    { airlineId: "airpeace", flightNumber: "P47102", departTime: "06:30", minutes: 75, price: 98500 },
    { airlineId: "ibom", flightNumber: "QI302", departTime: "09:10", minutes: 80, price: 106500 },
    { airlineId: "united", flightNumber: "UN512", departTime: "19:20", minutes: 78, price: 124500 },
  ],
  "ABV-LOS": [
    { airlineId: "airpeace", flightNumber: "P47103", departTime: "08:00", minutes: 75, price: 99000 },
    { airlineId: "ibom", flightNumber: "QI304", departTime: "13:20", minutes: 80, price: 108000 },
    { airlineId: "united", flightNumber: "UN514", departTime: "17:45", minutes: 78, price: 121000 },
  ],
  "LOS-PHC": [
    { airlineId: "airpeace", flightNumber: "P47310", departTime: "07:20", minutes: 65, price: 92500 },
    { airlineId: "ibom", flightNumber: "QI410", departTime: "11:30", minutes: 65, price: 97000 },
    { airlineId: "united", flightNumber: "UN610", departTime: "16:10", minutes: 65, price: 104500 },
  ],
  "PHC-LOS": [
    { airlineId: "airpeace", flightNumber: "P47311", departTime: "08:35", minutes: 65, price: 93500 },
    { airlineId: "ibom", flightNumber: "QI412", departTime: "14:05", minutes: 65, price: 97500 },
    { airlineId: "united", flightNumber: "UN612", departTime: "18:20", minutes: 65, price: 103000 },
  ],
  "LOS-LHR": [
    { airlineId: "airpeace", flightNumber: "P47570", departTime: "22:55", minutes: 375, price: 1245000 },
    { airlineId: "ba", flightNumber: "BA74", departTime: "23:10", minutes: 380, price: 1480000 },
    { airlineId: "qatar", flightNumber: "QR1422", departTime: "18:40", minutes: 675, price: 1190000, stops: "1 stop" },
  ],
  "LHR-LOS": [
    { airlineId: "airpeace", flightNumber: "P47571", departTime: "10:35", minutes: 385, price: 1260000 },
    { airlineId: "ba", flightNumber: "BA75", departTime: "21:45", minutes: 390, price: 1495000 },
    { airlineId: "qatar", flightNumber: "QR1423", departTime: "15:20", minutes: 690, price: 1185000, stops: "1 stop" },
  ],
  "LOS-DXB": [
    { airlineId: "emirates", flightNumber: "EK78", departTime: "18:35", minutes: 465, price: 1390000 },
    { airlineId: "qatar", flightNumber: "QR1401", departTime: "14:30", minutes: 525, price: 1120000, stops: "1 stop" },
    { airlineId: "airpeace", flightNumber: "P47620", departTime: "20:10", minutes: 455, price: 1310000 },
  ],
  "DXB-LOS": [
    { airlineId: "emirates", flightNumber: "EK79", departTime: "09:45", minutes: 470, price: 1375000 },
    { airlineId: "qatar", flightNumber: "QR1402", departTime: "12:10", minutes: 535, price: 1135000, stops: "1 stop" },
    { airlineId: "airpeace", flightNumber: "P47621", departTime: "07:25", minutes: 460, price: 1320000 },
  ],
  "LOS-JNB": [
    { airlineId: "sa", flightNumber: "SA61", departTime: "20:15", minutes: 370, price: 1090000 },
    { airlineId: "airpeace", flightNumber: "P47590", departTime: "19:40", minutes: 370, price: 1150000 },
    { airlineId: "qatar", flightNumber: "QR1407", departTime: "13:25", minutes: 770, price: 980000, stops: "1 stop" },
  ],
  "JNB-LOS": [
    { airlineId: "sa", flightNumber: "SA60", departTime: "09:35", minutes: 375, price: 1110000 },
    { airlineId: "airpeace", flightNumber: "P47591", departTime: "10:20", minutes: 375, price: 1160000 },
    { airlineId: "qatar", flightNumber: "QR1408", departTime: "15:40", minutes: 780, price: 995000, stops: "1 stop" },
  ],
};

const CABIN_MULTIPLIER: Record<FlightCabin, number> = { economy: 1, business: 2.45 };
const FALLBACK_DEPARTURES = ["06:30", "12:15", "19:40"];
const FALLBACK_BASE: Record<string, number> = {
  ABV: 98500,
  PHC: 92500,
  LHR: 1245000,
  DXB: 1190000,
  JNB: 1050000,
  LOS: 98500,
};

const weekdayDateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const pad2 = (value: number) => String(value).padStart(2, "0");

export const roundFlightNaira = (value: number) => Math.round(value / 500) * 500;

export const formatFlightMoney = (value: string | number) =>
  `₦${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(Number(value))}`;

export function dateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseFlightDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== parts[0] ||
    date.getMonth() !== parts[1] - 1 ||
    date.getDate() !== parts[2]
  ) {
    return null;
  }
  return date;
}

export function startOfFlightDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addFlightDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addFlightYears(date: Date, years: number): Date {
  const next = new Date(date);
  next.setFullYear(next.getFullYear() + years);
  return next;
}

export function addDaysToInput(value: string, days: number): string {
  const date = parseFlightDate(value);
  return date ? dateInputValue(addFlightDays(date, days)) : "";
}

export function defaultFlightDates() {
  const today = startOfFlightDay(new Date());
  return {
    today: dateInputValue(today),
    departDate: dateInputValue(addFlightDays(today, 21)),
    returnDate: dateInputValue(addFlightDays(today, 28)),
  };
}

export function maxAdultDobInput(): string {
  return dateInputValue(addFlightYears(startOfFlightDay(new Date()), -18));
}

export function minPassportExpiryInput(departDate: string): string {
  const date = parseFlightDate(departDate);
  return date ? dateInputValue(addFlightDays(date, 1)) : "";
}

export function formatWeekdayFlightDate(value: string | Date): string {
  const date = typeof value === "string" ? parseFlightDate(value) : value;
  return date ? weekdayDateFormatter.format(date) : "";
}

export function formatShortFlightDate(value: string | Date): string {
  const date = typeof value === "string" ? parseFlightDate(value) : value;
  return date ? shortDateFormatter.format(date) : "";
}

export function formatFlightDateText(fare: FlightFare): string {
  const departText = formatShortFlightDate(fare.departDate);
  if (fare.trip === "round-trip" && fare.returnDate) {
    return `${departText} · return ${formatShortFlightDate(fare.returnDate)}`;
  }
  return departText;
}

export function formatFlightClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

export function isInternationalFlightRoute(from: string, to: string): boolean {
  return !(NG_AIRPORTS.has(from) && NG_AIRPORTS.has(to));
}

export function flightRouteLabel(from: string, to: string): string {
  const fromAirport = flightAirportMap[from];
  const toAirport = flightAirportMap[to];
  if (!fromAirport || !toAirport) return `${from} → ${to}`;
  return `${fromAirport.city} → ${toAirport.city}`;
}

function addMinutes(time: string, minutes: number): { time: string; day: number } {
  const [hour, minute] = time.split(":").map(Number);
  const total = hour * 60 + minute + minutes;
  const day = Math.floor(total / 1440);
  const remainder = ((total % 1440) + 1440) % 1440;
  return {
    time: `${pad2(Math.floor(remainder / 60))}:${pad2(remainder % 60)}`,
    day,
  };
}

export function formatFlightDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${pad2(minutes % 60)}m`;
}

function makeFallbackFlights(from: string, to: string): RouteTemplate[] {
  const international = isInternationalFlightRoute(from, to);
  const keys: FlightAirlineId[] = international
    ? to === "LHR"
      ? ["airpeace", "ba", "qatar"]
      : to === "DXB"
        ? ["emirates", "qatar", "ba"]
        : to === "JNB"
          ? ["sa", "airpeace", "qatar"]
          : ["airpeace", "ba", "emirates"]
    : ["airpeace", "ibom", "united"];
  const base = FALLBACK_BASE[to] ?? (international ? 1150000 : 98000);
  const baseMinutes = international
    ? to === "LHR"
      ? 375
      : to === "DXB"
        ? 465
        : to === "JNB"
          ? 370
          : 450
    : to === "PHC"
      ? 65
      : 75;

  return keys.map((airlineId, index) => {
    const airline = flightAirlines[airlineId];
    const stops = airline.code === "QR";
    return {
      airlineId,
      flightNumber: `${airline.code}${100 + ((from.charCodeAt(0) + to.charCodeAt(0) + index * 37) % 800)}`,
      departTime: FALLBACK_DEPARTURES[index],
      minutes: baseMinutes + (stops ? 210 : index * 5),
      price: roundFlightNaira(base * (1 + index * 0.09)),
      stops: stops ? "1 stop" : "Non-stop",
    };
  });
}

export function buildFlightFares(args: FlightSearchArgs): FlightFare[] {
  const multiplier = CABIN_MULTIPLIER[args.cabin] ?? 1;
  const templates = routeTemplates[`${args.from}-${args.to}`] ?? makeFallbackFlights(args.from, args.to);
  const tripFactor = args.trip === "round-trip" ? 2 : 1;
  const returnDate = args.trip === "round-trip" ? (args.returnDate ?? null) : null;

  return templates.map((template, index) => {
    const airline = flightAirlines[template.airlineId];
    const arrival = addMinutes(template.departTime, template.minutes);
    const pricePerAdult = roundFlightNaira(template.price * multiplier) * tripFactor;
    const total = pricePerAdult * args.passengers;
    return {
      id: `${args.from}-${args.to}-${index}-${template.flightNumber}-${args.cabin}`,
      airlineId: airline.id,
      airlineName: airline.name,
      airlineCode: airline.code,
      flightNumber: template.flightNumber,
      from: args.from,
      to: args.to,
      departDate: args.departDate,
      returnDate,
      departTime: template.departTime,
      arriveTime: arrival.time,
      arriveDayOffset: arrival.day,
      durationMinutes: template.minutes,
      durationLabel: formatFlightDuration(template.minutes),
      stopsLabel: template.stops ?? "Non-stop",
      cabin: args.cabin,
      trip: args.trip,
      passengers: args.passengers,
      pricePerAdultNgn: `${pricePerAdult.toFixed(2)}`,
      totalNgn: `${total.toFixed(2)}`,
    };
  });
}

export type FlightSearchField =
  | "from"
  | "to"
  | "departDate"
  | "returnDate"
  | "passengers"
  | "cabin"
  | "trip";

export type FlightSearchValidation =
  | { valid: true }
  | { valid: false; field: FlightSearchField; message: string };

export function validateFlightSearch(
  args: FlightSearchArgs,
  now: Date = new Date(),
): FlightSearchValidation {
  if (!flightAirportMap[args.from] || !flightAirportMap[args.to] || args.from === args.to) {
    return { valid: false, field: "to", message: "Choose two different airports." };
  }
  const depart = parseFlightDate(args.departDate);
  if (!depart) {
    return { valid: false, field: "departDate", message: "Choose a departure date." };
  }
  if (depart < startOfFlightDay(now)) {
    return { valid: false, field: "departDate", message: "The departure date cannot be in the past." };
  }
  if (args.trip !== "one-way" && args.trip !== "round-trip") {
    return { valid: false, field: "trip", message: "Choose a trip type." };
  }
  if (args.trip === "round-trip") {
    const returning = parseFlightDate(args.returnDate);
    if (!returning) {
      return { valid: false, field: "returnDate", message: "Choose a return date." };
    }
    if (returning <= depart) {
      return {
        valid: false,
        field: "returnDate",
        message: "The return date must be after the departure date.",
      };
    }
  }
  if (
    !Number.isInteger(args.passengers) ||
    args.passengers < 1 ||
    args.passengers > MAX_FLIGHT_PASSENGERS
  ) {
    return { valid: false, field: "passengers", message: "Choose between 1 and 3 adults." };
  }
  if (args.cabin !== "economy" && args.cabin !== "business") {
    return { valid: false, field: "cabin", message: "Choose a cabin." };
  }
  return { valid: true };
}

export type FlightPassengerField =
  | "firstName"
  | "lastName"
  | "dateOfBirth"
  | "phone"
  | "passportNumber"
  | "nationality"
  | "passportExpiry";

export interface FlightPassengerIssue {
  index: number;
  field: FlightPassengerField;
  message: string;
}

export interface FlightPassengerValidation {
  valid: boolean;
  passengers: FlightPassenger[];
  issues: FlightPassengerIssue[];
}

function passengerAge(dob: Date, today: Date): number {
  let age = today.getFullYear() - dob.getFullYear();
  const month = today.getMonth() - dob.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age;
}

export function passengerFullName(passenger: FlightPassenger): string {
  return `${passenger.firstName} ${passenger.lastName}`.trim();
}

export function flightPassengerSummary(passengers: FlightPassenger[]): string {
  if (passengers.length === 0) return "";
  const first = passengerFullName(passengers[0]);
  return passengers.length > 1 ? `${first} +${passengers.length - 1}` : first;
}

export function validateFlightPassengers({
  passengers,
  passengerCount,
  international,
  departDate,
  now = new Date(),
}: {
  passengers: FlightPassenger[];
  passengerCount: number;
  international: boolean;
  departDate: string;
  now?: Date;
}): FlightPassengerValidation {
  const issues: FlightPassengerIssue[] = [];
  const normalized: FlightPassenger[] = [];
  if (passengers.length !== passengerCount) {
    return {
      valid: false,
      passengers: [],
      issues: [
        {
          index: 0,
          field: "firstName",
          message: `Enter passenger details for ${passengerCount} adult${passengerCount === 1 ? "" : "s"}.`,
        },
      ],
    };
  }

  const today = startOfFlightDay(now);
  const departure = parseFlightDate(departDate);
  const namePattern = /^[A-Za-z][A-Za-z' -]{1,}$/;

  passengers.forEach((passenger, index) => {
    const adult = `Adult ${index + 1}`;
    const firstName = (passenger.firstName ?? "").trim();
    const lastName = (passenger.lastName ?? "").trim();
    const dateOfBirth = (passenger.dateOfBirth ?? "").trim();
    const phone = (passenger.phone ?? "").trim();
    const passportNumber = (passenger.passportNumber ?? "").trim().toUpperCase();
    const nationality = (passenger.nationality ?? "").trim();
    const passportExpiry = (passenger.passportExpiry ?? "").trim();

    if (!namePattern.test(firstName)) {
      issues.push({ index, field: "firstName", message: `Enter a valid first name for ${adult}.` });
    }
    if (!namePattern.test(lastName)) {
      issues.push({ index, field: "lastName", message: `Enter a valid last name for ${adult}.` });
    }
    const dob = parseFlightDate(dateOfBirth);
    if (!dob || dob > today || passengerAge(dob, today) < 18) {
      issues.push({
        index,
        field: "dateOfBirth",
        message: `${adult} must be 18 or older with a valid date of birth.`,
      });
    }
    if (index === 0 && phone.replace(/\D/g, "").length < 7) {
      issues.push({
        index,
        field: "phone",
        message: "Enter a valid contact phone number for the lead passenger.",
      });
    }
    if (international) {
      if (!/^[A-Za-z0-9]{6,12}$/.test(passportNumber)) {
        issues.push({
          index,
          field: "passportNumber",
          message: `Enter a valid passport number for ${adult}.`,
        });
      }
      if (!nationality) {
        issues.push({
          index,
          field: "nationality",
          message: `Choose a nationality for ${adult}.`,
        });
      }
      const expiry = parseFlightDate(passportExpiry);
      if (!expiry || !departure || expiry <= departure) {
        issues.push({
          index,
          field: "passportExpiry",
          message: `Passport expiry for ${adult} must be after departure.`,
        });
      }
    }

    normalized.push({
      firstName,
      lastName,
      dateOfBirth,
      ...(index === 0 ? { phone } : {}),
      ...(international
        ? { passportNumber, nationality, passportExpiry }
        : {}),
    });
  });

  return { valid: issues.length === 0, passengers: normalized, issues };
}
