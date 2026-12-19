import type { Money } from "./common";

export type FlightTripType = "one-way" | "round-trip";

export type FlightCabin = "economy" | "business";

export type FlightAirlineId =
  | "airpeace"
  | "ibom"
  | "united"
  | "ba"
  | "qatar"
  | "emirates"
  | "sa";

export interface FlightSearchArgs {
  from: string;
  to: string;
  departDate: string;
  returnDate?: string | null;
  passengers: number;
  cabin: FlightCabin;
  trip: FlightTripType;
}

export interface FlightRevalidateArgs extends FlightSearchArgs {
  fareId: string;
}

export interface FlightFare {
  id: string;
  airlineId: FlightAirlineId;
  airlineName: string;
  airlineCode: string;
  flightNumber: string;
  from: string;
  to: string;
  departDate: string;
  returnDate: string | null;
  departTime: string;
  arriveTime: string;
  arriveDayOffset: number;
  durationMinutes: number;
  durationLabel: string;
  stopsLabel: string;
  cabin: FlightCabin;
  trip: FlightTripType;
  passengers: number;
  pricePerAdultNgn: Money;
  totalNgn: Money;
}

export interface FlightFareLock {
  holdId: string;
  fare: FlightFare;
  totalNgn: Money;
  expiresAt: string;
  holdSeconds: number;
}

export interface FlightPassenger {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone?: string;
  passportNumber?: string;
  nationality?: string;
  passportExpiry?: string;
}

export interface BookFlightArgs {
  holdId: string;
  fareId: string;
  passengers: FlightPassenger[];
}

export interface FlightBookingReceipt {
  id: string;
  reference: string;
  status: "CONFIRMED";
  fare: FlightFare;
  passengers: FlightPassenger[];
  totalNgn: Money;
  balanceAfterNgn: Money;
  bookedAt: string;
}

export interface FlightModificationArgs {
  bookingId: string;
  reference: string;
}

export interface FlightModificationReceipt {
  requestId: string;
  reference: string;
  status: "RECEIVED";
}
