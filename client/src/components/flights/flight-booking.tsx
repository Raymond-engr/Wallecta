"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  FileText,
  Headset,
  Loader2,
  LockKeyhole,
  Plane,
  ReceiptText,
  Search,
  ShieldCheck,
} from "lucide-react";
import { PinPad } from "@/components/app/pin-pad";
import { Sheet } from "@/components/app/sheet";
import { DetailList } from "@/components/bills/detail-list";
import { PurchaseHelpCard } from "@/components/bills/help-card";
import { normaliseApiError } from "@/lib/api-error";
import { downloadFlightTicket } from "@/lib/flight-ticket";
import {
  addDaysToInput,
  buildFlightFares,
  dateInputValue,
  defaultFlightDates,
  flightAirlines,
  flightAirportMap,
  flightAirports,
  flightCabinOptions,
  flightNationalities,
  flightPassengerOptions,
  flightPassengerSummary,
  flightRouteLabel,
  FLIGHT_FARE_CHECK_MS,
  FLIGHT_HOLD_MS,
  FLIGHT_PIN_LENGTH,
  formatFlightClock,
  formatFlightDateText,
  formatShortFlightDate,
  formatWeekdayFlightDate,
  isInternationalFlightRoute,
  maxAdultDobInput,
  minPassportExpiryInput,
  parseFlightDate,
  passengerFullName,
  popularFlightRoutes,
  startOfFlightDay,
  validateFlightPassengers,
  validateFlightSearch,
  type FlightPassengerField,
} from "@/lib/flights-catalog";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { isInvalidPinError, usePinLockout } from "@/lib/pin-lockout";
import { withPin } from "@/lib/pin-vault";
import { card as cardSurface, control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/store/hooks";
import {
  useBookFlightMutation,
  useRequestFlightModificationMutation,
  useRevalidateFlightFareMutation,
  useSearchFlightsMutation,
} from "@/store/api/servicesApi";
import { useGetWalletQuery, walletApi } from "@/store/api/walletApi";
import type {
  FlightBookingReceipt,
  FlightCabin,
  FlightFare,
  FlightFareLock,
  FlightPassenger,
  FlightSearchArgs,
  FlightTripType,
} from "@/types/api/flights";

type SheetStep = "closed" | "fare" | "pay" | "pin";
type View = "search" | "passenger" | "success";
type Feedback = { tone: "success" | "error"; message: string };

const FLOW_STEPS = ["Search", "Fare", "Passenger", "Payment"] as const;

const round2 = (value: number) => Math.round(value * 100) / 100;

const getNow = () => Date.now();
const INITIAL_DATES = defaultFlightDates();
const INITIAL_SEARCH: FlightSearchArgs = {
  from: "LOS",
  to: "ABV",
  departDate: INITIAL_DATES.departDate,
  returnDate: null,
  passengers: 1,
  cabin: "economy",
  trip: "one-way",
};

function passengerFieldId(index: number, field: FlightPassengerField): string {
  const suffix = field.charAt(0).toUpperCase() + field.slice(1);
  return `p${index}${suffix}`;
}

export function FlightBooking() {
  const dispatch = useAppDispatch();
  const { data: walletRes } = useGetWalletQuery();
  const [searchFlights, { isLoading: isSearching }] = useSearchFlightsMutation();
  const [revalidateFare] = useRevalidateFlightFareMutation();
  const [bookFlight, { isLoading: isBooking }] = useBookFlightMutation();
  const [requestModification, { isLoading: isRequestingModification }] =
    useRequestFlightModificationMutation();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const [trip, setTrip] = useState<FlightTripType>("one-way");
  const [from, setFrom] = useState("LOS");
  const [to, setTo] = useState("ABV");
  const [departDate, setDepartDate] = useState(INITIAL_DATES.departDate);
  const [returnDate, setReturnDate] = useState(INITIAL_DATES.returnDate);
  const [passengersCount, setPassengersCount] = useState(1);
  const [cabin, setCabin] = useState<FlightCabin>("economy");
  const [search, setSearch] = useState<FlightSearchArgs | null>(INITIAL_SEARCH);
  const [fares, setFares] = useState<FlightFare[]>(() => buildFlightFares(INITIAL_SEARCH));
  const [searchError, setSearchError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [view, setView] = useState<View>("search");
  const [flowStep, setFlowStep] = useState(0);
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [selectedFare, setSelectedFare] = useState<FlightFare | null>(null);
  const [fareLock, setFareLock] = useState<FlightFareLock | null>(null);
  const [fareChecking, setFareChecking] = useState(false);
  const [fareError, setFareError] = useState("");
  const [now, setNow] = useState(() => getNow());

  const [passengers, setPassengers] = useState<FlightPassenger[]>([]);
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [passengerError, setPassengerError] = useState("");
  const [payError, setPayError] = useState("");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");

  const [booking, setBooking] = useState<FlightBookingReceipt | null>(null);
  const [flightSpend, setFlightSpend] = useState(0);
  const [ticketFeedback, setTicketFeedback] = useState("");
  const [modificationStatus, setModificationStatus] = useState("");
  const [modificationError, setModificationError] = useState("");

  const fareCheckSeq = useRef(0);
  const bookingInFlight = useRef(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const scrollResultsRef = useRef(false);
  const focusPassengerRef = useRef(false);

  const activeFare = fareLock?.fare ?? selectedFare;
  const holdRemainingMs = fareLock ? Math.max(0, Date.parse(fareLock.expiresAt) - now) : 0;
  const holdExpired = Boolean(fareLock) && holdRemainingMs <= 0;
  const holdLabel = formatFlightClock(fareLock ? holdRemainingMs : FLIGHT_HOLD_MS);

  const walletBalance = walletRes?.data.availableBalance ?? "204678.33";
  const walletNumber = Number(walletBalance);
  const walletLabel = formatNaira(walletBalance);
  const bonusLabel = formatNaira(walletRes?.data.bonusBalance ?? "1250.00");
  const flightSpendLabel = formatNaira(flightSpend.toFixed(2));
  const totalFareNumber = Number(activeFare?.totalNgn ?? 0);
  const insufficient = Boolean(activeFare) && totalFareNumber > walletNumber + 0.005;
  const shortfall = Math.max(0, totalFareNumber - walletNumber);

  const today = dateInputValue(startOfFlightDay(new Date()));
  const minReturn = addDaysToInput(departDate, 1);
  const adultDobMax = maxAdultDobInput();
  const activeInternational = activeFare
    ? isInternationalFlightRoute(activeFare.from, activeFare.to)
    : false;
  const minPassportExpiry = activeFare ? minPassportExpiryInput(activeFare.departDate) : "";

  const cabinLabel =
    flightCabinOptions.find((option) => option.value === (activeFare?.cabin ?? cabin))?.label ??
    "Economy";
  const passengersLabel = `${passengers.length} passenger${passengers.length === 1 ? "" : "s"}`;
  const passengerNames = passengers.map(passengerFullName).join(", ");

  useEffect(() => {
    if (!fareLock) return;
    const timer = window.setInterval(() => setNow(getNow()), 1000);
    return () => window.clearInterval(timer);
  }, [fareLock]);

  useEffect(() => {
    if (!search || !scrollResultsRef.current) return;
    scrollResultsRef.current = false;
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [search, fares]);

  useEffect(() => {
    if (view !== "success") return;
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [view]);

  useEffect(() => {
    if (view !== "passenger" || !focusPassengerRef.current) return;
    focusPassengerRef.current = false;
    document.getElementById("p0FirstName")?.focus({ preventScroll: true });
  }, [view]);

  useEffect(
    () => () => {
      fareCheckSeq.current += 1;
    },
    [],
  );

  function resetHoldAndSelection() {
    fareCheckSeq.current += 1;
    setFareChecking(false);
    setFareError("");
    setFareLock(null);
    setSelectedFare(null);
    setPassengers([]);
    setInvalidFields(new Set());
    setPassengerError("");
    setPayError("");
    setPin("");
    setPinError("");
    setNow(getNow());
  }

  function closeSheet() {
    if (sheetStep === "fare") {
      resetHoldAndSelection();
      setSheetStep("closed");
      setFlowStep(0);
      return;
    }
    if (sheetStep === "pay" || sheetStep === "pin") {
      setPin("");
      setPinError("");
      setSheetStep("closed");
      setFlowStep(view === "passenger" ? 2 : 0);
    }
  }

  function backFromPin() {
    setPin("");
    setPinError("");
    setSheetStep("pay");
    setFlowStep(3);
  }

  function backToResults() {
    resetHoldAndSelection();
    setSheetStep("closed");
    setView("search");
    setFlowStep(0);
    setFeedback(null);
  }

  function returnToResultsWithFeedback(message: string) {
    resetHoldAndSelection();
    setSheetStep("closed");
    setView("search");
    setFlowStep(0);
    setFeedback({ tone: "error", message });
  }

  async function performSearch(overrides: Partial<FlightSearchArgs> = {}) {
    const nextTrip = overrides.trip ?? trip;
    const next: FlightSearchArgs = {
      from: overrides.from ?? from,
      to: overrides.to ?? to,
      departDate: overrides.departDate ?? departDate,
      returnDate:
        nextTrip === "round-trip" ? (overrides.returnDate ?? returnDate) : null,
      passengers: overrides.passengers ?? passengersCount,
      cabin: overrides.cabin ?? cabin,
      trip: nextTrip,
    };
    const validation = validateFlightSearch(next);
    if (!validation.valid) {
      setSearchError(validation.message);
      return;
    }
    setSearchError("");
    setFeedback(null);
    try {
      const result = await searchFlights(next).unwrap();
      resetHoldAndSelection();
      setBooking(null);
      setSearch(next);
      setFares(result.data);
      setView("search");
      setFlowStep(0);
      setSheetStep("closed");
      setTicketFeedback("");
      setModificationStatus("");
      setModificationError("");
      scrollResultsRef.current = true;
    } catch (error) {
      setSearchError(
        normaliseApiError(error, "We couldn't search flights. Please try again.").message,
      );
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void performSearch();
  }

  function handleTripChange(nextTrip: FlightTripType) {
    if (nextTrip === trip) return;
    setTrip(nextTrip);
    setSearchError("");
    let nextReturn = returnDate;
    if (nextTrip === "round-trip") {
      const depart = parseFlightDate(departDate);
      const returning = parseFlightDate(returnDate);
      if (!returning || (depart && returning <= depart)) {
        nextReturn = addDaysToInput(departDate, 7);
        setReturnDate(nextReturn);
      }
    }
    if (search) {
      void performSearch({
        trip: nextTrip,
        returnDate: nextTrip === "round-trip" ? nextReturn : null,
      });
    }
  }

  function handleDepartDateChange(value: string) {
    setDepartDate(value);
    setSearchError("");
    if (trip === "round-trip") {
      const nextMin = addDaysToInput(value, 1);
      const depart = parseFlightDate(value);
      const returning = parseFlightDate(returnDate);
      if (nextMin && (!returning || (depart && returning <= depart))) {
        setReturnDate(addDaysToInput(value, 7));
      }
    }
  }

  function swapAirports() {
    setFrom(to);
    setTo(from);
    setSearchError("");
  }

  function selectPopularRoute(routeFrom: string, routeTo: string) {
    setTrip("one-way");
    setFrom(routeFrom);
    setTo(routeTo);
    setSearchError("");
    void performSearch({
      trip: "one-way",
      from: routeFrom,
      to: routeTo,
      returnDate: null,
    });
  }

  function openFare(flight: FlightFare) {
    if (!search) return;
    const seq = fareCheckSeq.current + 1;
    fareCheckSeq.current = seq;
    setSelectedFare(flight);
    setFareLock(null);
    setFareChecking(true);
    setFareError("");
    setPayError("");
    setPin("");
    setPinError("");
    setFeedback(null);
    setSheetStep("fare");
    setFlowStep(1);

    void (async () => {
      try {
        const [result] = await Promise.all([
          revalidateFare({ ...search, fareId: flight.id }).unwrap(),
          new Promise((resolve) => window.setTimeout(resolve, FLIGHT_FARE_CHECK_MS)),
        ]);
        if (fareCheckSeq.current !== seq) return;
        setFareLock(result.data);
        setSelectedFare(result.data.fare);
        setFareChecking(false);
        setNow(getNow());
      } catch (error) {
        if (fareCheckSeq.current !== seq) return;
        setFareChecking(false);
        setFareError(
          normaliseApiError(error, "We couldn't re-check this fare. Please try again.").message,
        );
      }
    })();
  }

  function retryFareCheck() {
    if (selectedFare) openFare(selectedFare);
  }

  function openPassengerDetails() {
    if (!fareLock) return;
    if (holdExpired) {
      returnToResultsWithFeedback("The fare hold expired. Search again.");
      return;
    }
    setPassengers(
      Array.from({ length: fareLock.fare.passengers }, () => ({
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        phone: "",
        passportNumber: "",
        nationality: "Nigerian",
        passportExpiry: "",
      })),
    );
    setInvalidFields(new Set());
    setPassengerError("");
    setPayError("");
    setPin("");
    setPinError("");
    setSheetStep("closed");
    setView("passenger");
    setFlowStep(2);
    focusPassengerRef.current = true;
  }

  function updatePassenger(index: number, field: FlightPassengerField, value: string) {
    setPassengers((previous) =>
      previous.map((passenger, itemIndex) =>
        itemIndex === index ? { ...passenger, [field]: value } : passenger,
      ),
    );
    const id = passengerFieldId(index, field);
    setInvalidFields((previous) => {
      if (!previous.has(id)) return previous;
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
    setPassengerError("");
  }

  function handlePassengerSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!fareLock || !activeFare) return;
    if (holdExpired) {
      returnToResultsWithFeedback("The fare hold expired. Search again.");
      return;
    }
    const validation = validateFlightPassengers({
      passengers,
      passengerCount: activeFare.passengers,
      international: isInternationalFlightRoute(activeFare.from, activeFare.to),
      departDate: activeFare.departDate,
    });
    if (!validation.valid) {
      setInvalidFields(
        new Set(validation.issues.map((issue) => passengerFieldId(issue.index, issue.field))),
      );
      const firstIssue = validation.issues[0];
      setPassengerError(firstIssue?.message ?? "Check the passenger details and try again.");
      if (firstIssue) {
        window.setTimeout(
          () => document.getElementById(passengerFieldId(firstIssue.index, firstIssue.field))?.focus(),
          0,
        );
      }
      return;
    }
    setInvalidFields(new Set());
    setPassengerError("");
    setPassengers(validation.passengers);
    setPayError("");
    setPinError("");
    setFlowStep(3);
    setSheetStep("pay");
  }

  function proceedToPin() {
    if (!activeFare || !fareLock) return;
    if (holdExpired) {
      returnToResultsWithFeedback("The fare hold expired. Search again.");
      return;
    }
    if (insufficient) return;
    setPin("");
    setPinError("");
    setFlowStep(3);
    setSheetStep("pin");
  }

  function handleInvalidPin(normalised: ReturnType<typeof normaliseApiError>) {
    const result = lockout.recordFailure();
    setPin("");
    if (!result.locked) {
      setPinError(
        `Incorrect PIN. ${result.attemptsLeft} ${
          result.attemptsLeft === 1 ? "attempt" : "attempts"
        } remaining.`,
      );
    } else {
      setPinError("");
    }
    return normalised;
  }

  async function submitPin() {
    if (bookingInFlight.current || isBooking || lockout.isLocked) return;
    if (!activeFare || !fareLock) return;
    if (holdExpired) {
      returnToResultsWithFeedback("The fare hold expired. Search again.");
      return;
    }
    if (pin.length !== FLIGHT_PIN_LENGTH) {
      setPinError(`Enter your ${FLIGHT_PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    bookingInFlight.current = true;
    try {
      const result = await withPin(pin, () =>
        bookFlight({
          holdId: fareLock.holdId,
          fareId: activeFare.id,
          passengers,
          idempotencyKey: idempotencyKey.get(),
        }).unwrap(),
      );
      const receipt = result.data;
      lockout.reset();
      idempotencyKey.renew();
      dispatch(
        walletApi.util.updateQueryData("getWallet", undefined, (draft) => {
          draft.data.availableBalance = receipt.balanceAfterNgn;
        }),
      );
      setFlightSpend((previous) => round2(previous + Number(receipt.totalNgn)));
      setBooking(receipt);
      setPin("");
      setPinError("");
      setPayError("");
      setFareLock(null);
      setSelectedFare(null);
      setPassengers([]);
      setSheetStep("closed");
      setView("success");
      setFlowStep(4);
      setTicketFeedback("");
      setModificationStatus("");
      setModificationError("");
      setNow(getNow());
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't complete this booking. Check your transactions before trying again.",
      );
      if (isInvalidPinError(normalised)) {
        handleInvalidPin(normalised);
      } else if (normalised.code === "INSUFFICIENT_FUNDS") {
        setPin("");
        setPinError("");
        setPayError(normalised.message);
        setSheetStep("pay");
        setFlowStep(3);
      } else if (normalised.code === "FARE_HOLD_EXPIRED" || normalised.code === "FARE_CHANGED") {
        returnToResultsWithFeedback(normalised.message);
      } else {
        setPinError(normalised.message);
      }
    } finally {
      bookingInFlight.current = false;
    }
  }

  function downloadTicket() {
    if (!booking) return;
    try {
      downloadFlightTicket(booking);
      setTicketFeedback("E-ticket PDF downloaded.");
    } catch {
      setTicketFeedback("We couldn't download the ticket. Please try again.");
    }
  }

  async function requestFlightChange() {
    if (!booking || isRequestingModification || modificationStatus) return;
    setModificationError("");
    try {
      const result = await requestModification({
        bookingId: booking.id,
        reference: booking.reference,
        idempotencyKey: idempotencyKey.get(),
      }).unwrap();
      idempotencyKey.renew();
      setModificationStatus(result.message);
    } catch (error) {
      setModificationError(
        normaliseApiError(error, "We couldn't open a modification request. Please try again.")
          .message,
      );
    }
  }

  function bookAnother() {
    resetHoldAndSelection();
    setBooking(null);
    setSheetStep("closed");
    setView("search");
    setFlowStep(0);
    setTicketFeedback("");
    setModificationStatus("");
    setModificationError("");
    setFeedback(null);
    window.setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  const sheetTitle =
    sheetStep === "fare"
      ? "Fare re-check"
      : sheetStep === "pay"
        ? "Review payment"
        : sheetStep === "pin"
          ? "Enter transaction PIN"
          : "";

  const searchSummary = search
    ? `${
        search.trip === "round-trip" && search.returnDate
          ? `${formatShortFlightDate(search.departDate)} – ${formatShortFlightDate(search.returnDate)}`
          : formatWeekdayFlightDate(search.departDate)
      } · ${search.passengers} adult${search.passengers === 1 ? "" : "s"} · ${
        flightCabinOptions.find((option) => option.value === search.cabin)?.label ?? "Economy"
      }`
    : "";

  return (
    <div>
      <h1 className="sr-only">Flights</h1>

      {feedback && (
        <p
          role={feedback.tone === "error" ? "alert" : "status"}
          className={cn(
            "mb-4 rounded-xl border px-3 py-2.5 text-sm leading-6 text-navy",
            feedback.tone === "error"
              ? "border-danger/25 bg-danger/10"
              : "border-success/30 bg-success/[0.08]",
          )}
        >
          {feedback.message}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section
            ref={panelRef}
            aria-labelledby="flight-title"
            className={cn(cardSurface, "scroll-mt-24 p-4 sm:p-5")}
          >
            <div className="border-b border-navy/10 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="flight-title" className="text-base font-bold text-navy sm:text-lg">
                    Book a flight
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-navy/70">
                    Search fares, lock the live price, then add passenger details.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand/[0.08] px-2.5 py-1 text-xs font-semibold text-brand">
                  <ShieldCheck className="size-3.5" aria-hidden="true" /> Sample fares
                </span>
              </div>
            </div>

            <ol
              aria-label="Booking progress"
              className="my-3.5 grid grid-cols-4 gap-1"
            >
              {FLOW_STEPS.map((label, index) => {
                const active = index === flowStep;
                const done = index < flowStep;
                return (
                  <li
                    key={label}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex min-w-0 items-center gap-1 whitespace-nowrap text-[10px] font-bold sm:gap-1.5 sm:text-xs",
                      active
                        ? "text-navy"
                        : done
                          ? "text-success-strong"
                          : "text-navy/50",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-[18px] shrink-0 place-items-center rounded-full border text-[8px] font-extrabold sm:size-5 sm:text-[10px]",
                        active
                          ? "border-brand bg-brand text-white"
                          : done
                            ? "border-success/30 bg-success/15 text-success-strong"
                            : "border-navy/15",
                      )}
                    >
                      {index + 1}
                    </span>
                    {label}
                  </li>
                );
              })}
            </ol>

            {view === "search" && (
              <>
                <form onSubmit={handleSearchSubmit} noValidate>
                  <div
                    role="group"
                    aria-label="Trip type"
                    className="inline-flex gap-1 rounded-xl border border-navy/15 bg-surface p-1"
                  >
                    {(
                      [
                        { value: "one-way", label: "One-way" },
                        { value: "round-trip", label: "Round trip" },
                      ] as const
                    ).map((option) => {
                      const active = trip === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleTripChange(option.value)}
                          className={cn(
                            "min-h-11 rounded-lg px-3 font-menu text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                            active
                              ? "bg-white text-navy shadow-[0_1px_3px_rgba(6,6,74,0.12)]"
                              : "text-navy/70 hover:text-navy",
                          )}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 grid grid-cols-1 items-end gap-2 min-[560px]:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)]">
                    <div className="min-w-0">
                      <label
                        htmlFor="fromAirport"
                        className="mb-1 block text-xs font-semibold text-navy"
                      >
                        From
                      </label>
                      <select
                        id="fromAirport"
                        value={from}
                        onChange={(event) => {
                          setFrom(event.target.value);
                          setSearchError("");
                        }}
                        className={cn(control, "w-full min-w-0 px-3 font-menu font-semibold")}
                      >
                        {flightAirports.map((airport) => (
                          <option key={airport.code} value={airport.code}>
                            {airport.city} ({airport.code}) — {airport.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={swapAirports}
                      aria-label="Swap departure and destination airports"
                      className="grid size-11 rotate-90 place-items-center justify-self-center rounded-control border border-navy/15 bg-white text-brand transition-colors hover:border-brand/30 hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand min-[560px]:rotate-0"
                    >
                      <ArrowLeftRight className="size-4" aria-hidden="true" />
                    </button>
                    <div className="min-w-0">
                      <label
                        htmlFor="toAirport"
                        className="mb-1 block text-xs font-semibold text-navy"
                      >
                        To
                      </label>
                      <select
                        id="toAirport"
                        value={to}
                        onChange={(event) => {
                          setTo(event.target.value);
                          setSearchError("");
                        }}
                        className={cn(control, "w-full min-w-0 px-3 font-menu font-semibold")}
                      >
                        {flightAirports.map((airport) => (
                          <option key={airport.code} value={airport.code}>
                            {airport.city} ({airport.code}) — {airport.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "mt-2.5 grid grid-cols-2 gap-2.5",
                      trip === "round-trip" ? "sm:grid-cols-4" : "sm:grid-cols-3",
                    )}
                  >
                    <div className="min-w-0">
                      <label
                        htmlFor="departDate"
                        className="mb-1 block text-xs font-semibold text-navy"
                      >
                        Depart
                      </label>
                      <input
                        id="departDate"
                        type="date"
                        min={today}
                        value={departDate}
                        onChange={(event) => handleDepartDateChange(event.target.value)}
                        className={cn(control, "w-full min-w-0 px-3 font-menu font-semibold")}
                      />
                    </div>
                    {trip === "round-trip" && (
                      <div className="min-w-0">
                        <label
                          htmlFor="returnDate"
                          className="mb-1 block text-xs font-semibold text-navy"
                        >
                          Return
                        </label>
                        <input
                          id="returnDate"
                          type="date"
                          min={minReturn || today}
                          value={returnDate}
                          onChange={(event) => {
                            setReturnDate(event.target.value);
                            setSearchError("");
                          }}
                          className={cn(control, "w-full min-w-0 px-3 font-menu font-semibold")}
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <label
                        htmlFor="passengers"
                        className="mb-1 block text-xs font-semibold text-navy"
                      >
                        Passengers
                      </label>
                      <select
                        id="passengers"
                        value={passengersCount}
                        onChange={(event) => {
                          setPassengersCount(Number(event.target.value));
                          setSearchError("");
                        }}
                        className={cn(control, "w-full min-w-0 px-3 font-menu font-semibold")}
                      >
                        {flightPassengerOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="cabin" className="mb-1 block text-xs font-semibold text-navy">
                        Cabin
                      </label>
                      <select
                        id="cabin"
                        value={cabin}
                        onChange={(event) => {
                          setCabin(event.target.value as FlightCabin);
                          setSearchError("");
                        }}
                        className={cn(control, "w-full min-w-0 px-3 font-menu font-semibold")}
                      >
                        {flightCabinOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {searchError && (
                    <p
                      role="alert"
                      className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs font-semibold leading-5 text-danger-strong"
                    >
                      {searchError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSearching ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="size-4" aria-hidden="true" />
                    )}
                    {isSearching ? "Searching flights…" : "Search flights"}
                  </button>
                </form>

                {search && (
                  <div
                    ref={resultsRef}
                    aria-live="polite"
                    className="mt-4 scroll-mt-24 border-t border-navy/10 pt-4"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold leading-tight text-navy">
                          {flightRouteLabel(search.from, search.to)}
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-navy/70">{searchSummary}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-brand/[0.08] px-2.5 py-1 text-xs font-semibold text-brand">
                        {fares.length} fare{fares.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    <div className="mt-3 grid gap-2.5">
                      {fares.map((flight) => {
                        const airline = flightAirlines[flight.airlineId];
                        const priceLabel = formatNaira(flight.pricePerAdultNgn, { decimals: 0 });
                        const cabinName =
                          flightCabinOptions.find((option) => option.value === flight.cabin)
                            ?.label ?? "Economy";
                        return (
                          <article
                            key={flight.id}
                            className="grid grid-cols-1 items-center gap-3 rounded-[14px] border border-navy/10 bg-white p-3.5 transition-colors hover:border-brand/30 min-[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] min-[760px]:gap-3.5"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={cn(
                                  "grid size-9 shrink-0 place-items-center rounded-[10px] font-amount text-xs font-extrabold",
                                  airline.logoClass,
                                )}
                                aria-hidden="true"
                              >
                                {flight.airlineCode}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold leading-4 text-navy sm:text-sm">
                                  {flight.airlineName}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] leading-4 text-navy/70 sm:text-xs">
                                  {flight.flightNumber} · {cabinName}
                                </p>
                              </div>
                            </div>

                            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(70px,1.15fr)_minmax(0,1fr)] items-center gap-1.5">
                              <div>
                                <p className="font-amount text-base font-bold leading-tight tabular-nums text-navy">
                                  {flight.departTime}
                                </p>
                                <p className="mt-0.5 text-xs font-bold tracking-[0.04em] text-navy/70">
                                  {flight.from}
                                </p>
                              </div>
                              <div className="min-w-0 text-center">
                                <p className="text-[11px] font-semibold text-navy/70 sm:text-xs">
                                  {flight.durationLabel}
                                </p>
                                <div className="relative my-1 h-px w-full bg-navy/10">
                                  <span className="absolute left-0 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-navy/20" />
                                  <span className="absolute right-0 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-navy/20" />
                                  <span className="absolute left-1/2 top-1/2 grid size-4 -translate-x-1/2 -translate-y-1/2 place-items-center bg-white text-brand">
                                    <Plane className="size-3.5" aria-hidden="true" />
                                  </span>
                                </div>
                                <p className="truncate text-[11px] font-bold text-navy/70 sm:text-xs">
                                  {flight.stopsLabel}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-amount text-base font-bold leading-tight tabular-nums text-navy">
                                  {flight.arriveTime}
                                  {flight.arriveDayOffset > 0 && (
                                    <span className="ml-1 inline-block rounded bg-brand/10 px-1 py-0.5 align-[2px] text-[10px] font-extrabold text-brand">
                                      +{flight.arriveDayOffset}
                                    </span>
                                  )}
                                </p>
                                <p className="mt-0.5 text-xs font-bold tracking-[0.04em] text-navy/70">
                                  {flight.to}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2.5 border-t border-navy/10 pt-3 text-left min-[760px]:block min-[760px]:border-t-0 min-[760px]:pt-0 min-[760px]:text-right">
                              <div>
                                <p className="text-[11px] font-semibold text-navy/70 sm:text-xs">
                                  {flight.trip === "round-trip"
                                    ? "per adult return"
                                    : "per adult"}
                                </p>
                                <p className="mt-0.5 whitespace-nowrap font-amount text-base font-bold leading-tight tabular-nums text-navy">
                                  {priceLabel}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => openFare(flight)}
                                aria-label={`Select ${flight.airlineName} ${flight.flightNumber} for ${priceLabel}`}
                                className="inline-flex min-h-11 items-center justify-center rounded-control bg-brand px-4 text-xs font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand min-[760px]:mt-1.5"
                              >
                                Select
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                    <p className="mt-3 text-xs leading-5 text-navy/70">
                      Sample provider totals in NGN. The live price is re-checked and locked before
                      booking.
                    </p>
                  </div>
                )}
              </>
            )}

            {view === "passenger" && activeFare && (
              <div>
                <div className="mt-4 flex flex-col gap-2.5 rounded-[12px] border border-navy/10 bg-surface px-3 py-3 min-[560px]:flex-row min-[560px]:items-center min-[560px]:justify-between">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-navy/70">
                      Selected flight
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-navy">
                      {activeFare.airlineName} · {activeFare.flightNumber}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-navy/70">
                      {flightRouteLabel(activeFare.from, activeFare.to)} ·{" "}
                      {formatShortFlightDate(activeFare.departDate)} · {activeFare.departTime}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={backToResults}
                    className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-control border border-brand/30 bg-white px-4 text-xs font-semibold text-brand transition-colors hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand min-[560px]:w-auto"
                  >
                    Change flight
                  </button>
                </div>

                <p
                  role="status"
                  aria-live="polite"
                  className={cn(
                    "mt-3 flex items-start gap-2 rounded-[10px] px-3 py-2.5 text-xs font-semibold leading-5",
                    holdExpired
                      ? "bg-danger/10 text-danger-strong"
                      : "bg-[rgba(210,138,24,0.14)] text-[#7a4a00]",
                  )}
                >
                  <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {holdExpired ? (
                      "Fare hold expired. Go back and search again."
                    ) : (
                      <>
                        Fare held for{" "}
                        <strong className="font-amount tabular-nums">{holdLabel}</strong>.
                        Complete passenger details before it expires.
                      </>
                    )}
                  </span>
                </p>

                <form onSubmit={handlePassengerSubmit} noValidate>
                  <div className="mt-4">
                    {passengers.map((passenger, index) => {
                      const lead = index === 0;
                      const field = (name: FlightPassengerField) =>
                        passengerFieldId(index, name);
                      const invalid = (name: FlightPassengerField) =>
                        invalidFields.has(field(name));
                      const inputClass = (name: FlightPassengerField) =>
                        cn(
                          control,
                          "w-full min-w-0 px-3 font-menu font-semibold",
                          invalid(name) && "border-danger/60 ring-2 ring-danger/10",
                        );
                      return (
                        <section
                          key={index}
                          className={cn(
                            "border-t border-navy/10 pt-4",
                            index === 0 && "border-t-0 pt-0",
                          )}
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-navy">Adult {index + 1}</p>
                            {lead && (
                              <span className="text-[11px] font-medium text-navy/70">
                                Lead passenger
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 min-[560px]:grid-cols-2">
                            <div className="min-w-0">
                              <label
                                htmlFor={field("firstName")}
                                className="mb-1 block text-xs font-semibold text-navy"
                              >
                                First name
                              </label>
                              <input
                                id={field("firstName")}
                                type="text"
                                autoComplete="given-name"
                                placeholder="Vivian"
                                value={passenger.firstName}
                                onChange={(event) =>
                                  updatePassenger(index, "firstName", event.target.value)
                                }
                                aria-invalid={invalid("firstName")}
                                aria-describedby={
                                  invalid("firstName") ? "flight-passenger-error" : undefined
                                }
                                className={inputClass("firstName")}
                              />
                            </div>
                            <div className="min-w-0">
                              <label
                                htmlFor={field("lastName")}
                                className="mb-1 block text-xs font-semibold text-navy"
                              >
                                Last name
                              </label>
                              <input
                                id={field("lastName")}
                                type="text"
                                autoComplete="family-name"
                                placeholder="Verem"
                                value={passenger.lastName}
                                onChange={(event) =>
                                  updatePassenger(index, "lastName", event.target.value)
                                }
                                aria-invalid={invalid("lastName")}
                                aria-describedby={
                                  invalid("lastName") ? "flight-passenger-error" : undefined
                                }
                                className={inputClass("lastName")}
                              />
                            </div>
                            <div className="min-w-0">
                              <label
                                htmlFor={field("dateOfBirth")}
                                className="mb-1 block text-xs font-semibold text-navy"
                              >
                                Date of birth
                              </label>
                              <input
                                id={field("dateOfBirth")}
                                type="date"
                                max={adultDobMax}
                                value={passenger.dateOfBirth}
                                onChange={(event) =>
                                  updatePassenger(index, "dateOfBirth", event.target.value)
                                }
                                aria-invalid={invalid("dateOfBirth")}
                                aria-describedby={
                                  invalid("dateOfBirth") ? "flight-passenger-error" : undefined
                                }
                                className={inputClass("dateOfBirth")}
                              />
                            </div>
                            {lead && (
                              <div className="min-w-0">
                                <label
                                  htmlFor={field("phone")}
                                  className="mb-1 block text-xs font-semibold text-navy"
                                >
                                  Phone number
                                </label>
                                <input
                                  id={field("phone")}
                                  type="tel"
                                  inputMode="tel"
                                  autoComplete="tel"
                                  placeholder="0803 555 0124"
                                  value={passenger.phone ?? ""}
                                  onChange={(event) =>
                                    updatePassenger(index, "phone", event.target.value)
                                  }
                                  aria-invalid={invalid("phone")}
                                  aria-describedby={
                                    invalid("phone") ? "flight-passenger-error" : undefined
                                  }
                                  className={inputClass("phone")}
                                />
                              </div>
                            )}
                          </div>

                          {activeInternational && (
                            <div className="mt-3 border-t border-dashed border-navy/15 pt-3">
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
                                <p className="text-xs font-bold text-navy">Passport details</p>
                                <span className="text-[11px] font-medium text-navy/70">
                                  Required for international travel
                                </span>
                              </div>
                              <div className="grid grid-cols-1 gap-2.5 min-[560px]:grid-cols-2">
                                <div className="min-w-0">
                                  <label
                                    htmlFor={field("passportNumber")}
                                    className="mb-1 block text-xs font-semibold text-navy"
                                  >
                                    Passport number
                                  </label>
                                  <input
                                    id={field("passportNumber")}
                                    type="text"
                                    autoComplete="off"
                                    placeholder="A1234567"
                                    value={passenger.passportNumber ?? ""}
                                    onChange={(event) =>
                                      updatePassenger(index, "passportNumber", event.target.value)
                                    }
                                    aria-invalid={invalid("passportNumber")}
                                    aria-describedby={
                                      invalid("passportNumber")
                                        ? "flight-passenger-error"
                                        : undefined
                                    }
                                    className={cn(inputClass("passportNumber"), "uppercase")}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <label
                                    htmlFor={field("nationality")}
                                    className="mb-1 block text-xs font-semibold text-navy"
                                  >
                                    Nationality
                                  </label>
                                  <select
                                    id={field("nationality")}
                                    value={passenger.nationality ?? "Nigerian"}
                                    onChange={(event) =>
                                      updatePassenger(index, "nationality", event.target.value)
                                    }
                                    aria-invalid={invalid("nationality")}
                                    aria-describedby={
                                      invalid("nationality")
                                        ? "flight-passenger-error"
                                        : undefined
                                    }
                                    className={inputClass("nationality")}
                                  >
                                    {flightNationalities.map((nationality) => (
                                      <option key={nationality} value={nationality}>
                                        {nationality}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="min-w-0">
                                  <label
                                    htmlFor={field("passportExpiry")}
                                    className="mb-1 block text-xs font-semibold text-navy"
                                  >
                                    Passport expiry
                                  </label>
                                  <input
                                    id={field("passportExpiry")}
                                    type="date"
                                    min={minPassportExpiry}
                                    value={passenger.passportExpiry ?? ""}
                                    onChange={(event) =>
                                      updatePassenger(index, "passportExpiry", event.target.value)
                                    }
                                    aria-invalid={invalid("passportExpiry")}
                                    aria-describedby={
                                      invalid("passportExpiry")
                                        ? "flight-passenger-error"
                                        : undefined
                                    }
                                    className={inputClass("passportExpiry")}
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>

                  {passengerError && (
                    <p
                      id="flight-passenger-error"
                      role="alert"
                      className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs font-semibold leading-5 text-danger-strong"
                    >
                      {passengerError}
                    </p>
                  )}

                  <p className="mt-3 text-xs leading-5 text-navy/70">
                    Passenger names must match the travel document. Your e-ticket is issued after
                    payment.
                  </p>

                  <div className="mt-3.5 flex flex-col-reverse gap-2 min-[560px]:flex-row min-[560px]:justify-end">
                    <button
                      type="button"
                      onClick={backToResults}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-control border border-brand/30 bg-white px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand min-[560px]:w-auto"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={holdExpired}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60 min-[560px]:w-auto"
                    >
                      {holdExpired ? "Fare hold expired" : "Review payment"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {view === "success" && booking && (
              <div aria-live="polite">
                <div className="pb-4 pt-4 text-center">
                  <span className="mx-auto grid size-12 place-items-center rounded-full bg-success/15 text-success-strong">
                    <Check className="size-6" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <h3 className="mt-2.5 text-lg font-bold tracking-[-0.01em] text-navy">
                    Booking confirmed
                  </h3>
                  <p className="mx-auto mt-1 max-w-[320px] text-sm leading-6 text-navy/70">
                    Your e-ticket is ready. Download it and keep it with your travel documents.
                  </p>
                </div>

                <div className="overflow-hidden rounded-[15px] border border-navy/10 bg-gradient-to-b from-white to-[#fbfbff]">
                  <div className="flex items-start justify-between gap-2.5 border-b border-dashed border-navy/15 px-3.5 py-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-navy/70">
                        Booking reference
                      </p>
                      <p className="mt-0.5 font-amount text-base font-bold tracking-[0.05em] text-navy">
                        {booking.reference}
                      </p>
                    </div>
                    <span className="rounded-full bg-success/20 px-2.5 py-1 text-xs font-semibold text-success-strong">
                      Confirmed
                    </span>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 border-b border-dashed border-navy/15 px-3.5 py-4 text-center">
                    <div>
                      <span className="block font-amount text-2xl font-bold leading-none tracking-[0.02em] text-navy sm:text-3xl">
                        {booking.fare.from}
                      </span>
                      <span className="mt-1 block text-xs text-navy/70">
                        {flightAirportMap[booking.fare.from]?.city ?? booking.fare.from}
                      </span>
                    </div>
                    <div className="flex min-w-[56px] flex-col items-center gap-1 text-brand">
                      <div className="flex w-full items-center">
                        <span className="h-px flex-1 bg-[repeating-linear-gradient(90deg,rgba(6,6,74,0.15)_0_4px,transparent_4px_8px)]" />
                        <Plane className="mx-1 size-4 shrink-0" aria-hidden="true" />
                        <span className="h-px flex-1 bg-[repeating-linear-gradient(90deg,rgba(6,6,74,0.15)_0_4px,transparent_4px_8px)]" />
                      </div>
                      <span className="text-[11px] font-semibold text-navy/70">
                        {booking.fare.durationLabel}
                      </span>
                    </div>
                    <div>
                      <span className="block font-amount text-2xl font-bold leading-none tracking-[0.02em] text-navy sm:text-3xl">
                        {booking.fare.to}
                      </span>
                      <span className="mt-1 block text-xs text-navy/70">
                        {flightAirportMap[booking.fare.to]?.city ?? booking.fare.to}
                      </span>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-2.5 px-3.5 py-3">
                    <div>
                      <dt className="text-[11px] font-medium text-navy/70">Flight</dt>
                      <dd className="mt-0.5 text-xs font-bold leading-5 text-navy">
                        {booking.fare.airlineName} · {booking.fare.flightNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-navy/70">Date</dt>
                      <dd className="mt-0.5 text-xs font-bold leading-5 text-navy">
                        {formatFlightDateText(booking.fare)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-navy/70">Passenger</dt>
                      <dd className="mt-0.5 text-xs font-bold leading-5 text-navy">
                        {flightPassengerSummary(booking.passengers)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-navy/70">Total paid</dt>
                      <dd className="mt-0.5 font-amount text-xs font-bold tabular-nums leading-5 text-navy">
                        {formatNaira(booking.totalNgn, { decimals: 0 })}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-3.5 grid gap-2">
                  <button
                    type="button"
                    onClick={downloadTicket}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    Download e-ticket (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => void requestFlightChange()}
                    disabled={isRequestingModification || Boolean(modificationStatus)}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-brand/30 bg-white px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRequestingModification ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <FileText className="size-4" aria-hidden="true" />
                    )}
                    {isRequestingModification
                      ? "Sending request…"
                      : modificationStatus
                        ? "Request sent"
                        : "Request date change or refund"}
                  </button>
                </div>

                {ticketFeedback && (
                  <p role="status" className="mt-2 text-xs font-semibold text-success-strong">
                    {ticketFeedback}
                  </p>
                )}
                {modificationStatus && (
                  <p
                    role="status"
                    className="mt-2 rounded-xl border border-success/30 bg-success/[0.08] px-3 py-2.5 text-xs leading-5 text-navy"
                  >
                    {modificationStatus}
                  </p>
                )}
                {modificationError && (
                  <p
                    role="alert"
                    className="mt-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-xs leading-5 text-navy"
                  >
                    {modificationError}
                  </p>
                )}

                <p className="mt-2.5 text-xs leading-5 text-navy/70">
                  This fare is non-refundable. Date changes and refunds are reviewed by support as
                  a modification request.
                </p>
                <button
                  type="button"
                  onClick={bookAnother}
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-control border border-brand/30 bg-white px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Book another flight
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section
            aria-labelledby="flight-wallet-title"
            className={cn(cardSurface, "relative overflow-hidden bg-surface px-5 pb-[66px] pt-4")}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 id="flight-wallet-title" className="text-sm font-bold text-navy">
                  NGN Wallet
                </h2>
                <span className="size-4 rounded-full bg-brand/15" aria-hidden="true" />
              </div>
              <Link
                href="/wallet"
                className="inline-flex min-h-11 items-center gap-0.5 rounded-full bg-white px-2.5 text-xs font-semibold text-brand shadow-[0_1px_2px_rgba(6,6,74,0.08)] transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Fund <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-1.5">
              <Link
                href="/wallet"
                aria-label={`View NGN wallet, available balance ${walletLabel}`}
                className="inline-flex min-h-11 items-center font-amount text-2xl font-bold leading-tight tabular-nums text-navy hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {walletLabel}
              </Link>
            </div>

            <dl className="relative z-10 grid grid-cols-2 border-t border-navy/10 pt-3">
              <div className="min-w-0 pr-2.5">
                <dt className="text-[11px] font-semibold leading-4 text-navy/70">
                  7d flight spend
                </dt>
                <dd className="mt-0.5 truncate font-amount text-xs font-bold tabular-nums text-navy sm:text-sm">
                  {flightSpendLabel}
                </dd>
              </div>
              <div className="min-w-0 border-l border-navy/10 pl-3">
                <dt className="text-[11px] font-semibold leading-4 text-navy/70">
                  Bonus Balance
                </dt>
                <dd className="mt-0.5 truncate font-amount text-xs font-bold tabular-nums text-brand sm:text-sm">
                  {bonusLabel}
                </dd>
              </div>
            </dl>

            <Image
              src="/images/crypto/portfolio-wave.svg"
              alt=""
              width={808}
              height={76}
              className="pointer-events-none absolute bottom-0 left-[-45%] h-16 w-[190%] max-w-none opacity-90"
            />
          </section>

          <section aria-labelledby="flight-rules-title" className={cn(cardSurface, "p-4")}>
            <div className="flex items-center justify-between gap-2">
              <h2 id="flight-rules-title" className="text-sm font-bold text-navy">
                Fare rules
              </h2>
              <span className="rounded-full bg-brand/[0.08] px-2.5 py-1 text-xs font-semibold text-brand">
                Sample
              </span>
            </div>
            <ul className="mt-2.5 flex flex-col gap-2">
              {[
                { icon: Clock, label: "Live fare re-check before booking" },
                { icon: ReceiptText, label: "Provider total shown in NGN" },
                { icon: ShieldCheck, label: "Non-refundable fares" },
                { icon: Headset, label: "Changes and refunds go to support" },
              ].map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 text-xs font-medium text-navy/75">
                  <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="flight-routes-title" className={cn(cardSurface, "p-4")}>
            <h2 id="flight-routes-title" className="text-sm font-bold text-navy">
              Popular routes
            </h2>
            <div className="mt-2.5 grid gap-2">
              {popularFlightRoutes.map((route) => {
                const fromCity = flightAirportMap[route.from]?.city ?? route.from;
                const toCity = flightAirportMap[route.to]?.city ?? route.to;
                return (
                  <button
                    key={`${route.from}-${route.to}`}
                    type="button"
                    onClick={() => selectPopularRoute(route.from, route.to)}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-[10px] border border-navy/10 bg-surface px-3 py-2 text-left font-menu text-xs text-navy transition-colors hover:border-brand/25 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <span className="min-w-0 truncate">
                      <strong className="font-bold">{fromCity}</strong> to {toCity}
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>

          <PurchaseHelpCard
            subtitle="Support is available 24/7."
            items={[
              { icon: Plane, label: "Domestic and international routes" },
              { icon: FileText, label: "E-ticket downloads as PDF" },
              { icon: LockKeyhole, label: "Confirmed with your transaction PIN" },
            ]}
          />
        </div>
      </div>

      <Sheet
        open={sheetStep !== "closed"}
        onClose={closeSheet}
        title={sheetTitle}
        onBack={sheetStep === "pin" ? backFromPin : undefined}
        backLabel="Back to payment details"
        preventClose={isBooking}
      >
        {sheetStep === "fare" && (
          <div>
            {fareChecking ? (
              <div
                aria-live="polite"
                className="flex min-h-[190px] flex-col items-center justify-center gap-3 text-center"
              >
                <Loader2 className="size-8 animate-spin text-brand" aria-hidden="true" />
                <p className="text-sm leading-6 text-navy/70">
                  Checking the live fare with the airline…
                </p>
              </div>
            ) : fareError ? (
              <div>
                <p
                  role="alert"
                  className="rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-sm leading-6 text-navy"
                >
                  {fareError}
                </p>
                <button
                  type="button"
                  onClick={retryFareCheck}
                  className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={closeSheet}
                  className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-control border border-brand/30 bg-white px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Choose another flight
                </button>
              </div>
            ) : fareLock ? (
              <div>
                <div className="mt-1 flex items-center gap-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success/15 text-success-strong">
                    <Check className="size-5" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-navy">Fare locked</p>
                    <span className="mt-0.5 inline-block rounded-full bg-success/20 px-2 py-0.5 text-xs font-semibold text-success-strong">
                      Live price held
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-navy/70">
                  We re-checked the fare and locked the provider total while you add passenger
                  details.
                </p>
                <div className="mt-3">
                  <DetailList
                    rows={[
                      {
                        label: "Flight",
                        value: `${fareLock.fare.airlineName} · ${fareLock.fare.flightNumber}`,
                      },
                      {
                        label: "Route",
                        value: flightRouteLabel(fareLock.fare.from, fareLock.fare.to),
                      },
                      {
                        label: "Departure",
                        value: `${formatShortFlightDate(fareLock.fare.departDate)} · ${
                          fareLock.fare.departTime
                        }`,
                      },
                      {
                        label: "Total fare",
                        value: formatNaira(fareLock.totalNgn, { decimals: 0 }),
                      },
                    ]}
                  />
                </div>
                <div className="mt-3 flex items-center gap-1.5 rounded-[9px] bg-surface px-3 py-2.5 text-xs font-semibold text-navy/75">
                  <Clock className="size-4 text-brand" aria-hidden="true" />
                  Held for <strong className="font-amount tabular-nums">{holdLabel}</strong>
                </div>
                {holdExpired && (
                  <p
                    role="alert"
                    className="mt-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-sm leading-6 text-navy"
                  >
                    The fare hold expired. Go back and search again.
                  </p>
                )}
                <button
                  type="button"
                  onClick={openPassengerDetails}
                  disabled={holdExpired}
                  className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {holdExpired ? "Fare hold expired" : "Add passenger details"}
                </button>
                <p className="mt-2.5 text-xs leading-5 text-navy/70">
                  Fare and seat availability can change if the hold expires.
                </p>
              </div>
            ) : null}
          </div>
        )}

        {sheetStep === "pay" && activeFare && (
          <div>
            <p className="text-sm leading-6 text-navy">
              Pay for{" "}
              <strong>
                {activeFare.airlineName} · {activeFare.flightNumber}
              </strong>{" "}
              from your NGN wallet.
            </p>
            <div className="mt-3">
              <DetailList
                rows={[
                  { label: "Route", value: flightRouteLabel(activeFare.from, activeFare.to) },
                  { label: "Passenger", value: passengerNames || "—" },
                  {
                    label: "Provider total",
                    value: formatNaira(activeFare.totalNgn, { decimals: 0 }),
                  },
                  { label: "Payment method", value: `NGN Wallet · ${walletLabel}` },
                ]}
              />
            </div>

            {insufficient && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl bg-[rgba(200,16,46,0.1)] px-3 py-2.5 text-xs leading-5 text-danger-strong"
              >
                <CreditCard className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  Insufficient wallet balance — add{" "}
                  <strong>{formatNaira(shortfall.toFixed(2))}</strong> or choose another fare.{" "}
                  <Link
                    href="/wallet"
                    className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Fund wallet
                  </Link>
                </span>
              </div>
            )}

            {holdExpired && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-xs leading-5 text-navy"
              >
                The fare hold expired. Go back and search again.
              </p>
            )}
            {payError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-xs leading-5 text-navy"
              >
                {payError}
              </p>
            )}

            <button
              type="button"
              onClick={proceedToPin}
              disabled={insufficient || holdExpired}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
            >
              {holdExpired
                ? "Fare hold expired"
                : insufficient
                  ? "Insufficient balance"
                  : "Continue to PIN"}
            </button>
            <p className="mt-2.5 text-xs leading-5 text-navy/70">
              The total is shown exactly as returned by the provider.
            </p>
          </div>
        )}

        {sheetStep === "pin" && activeFare && (
          <div>
            <p className="text-sm leading-6 text-navy">
              Pay{" "}
              <strong className="font-amount">
                {formatNaira(activeFare.totalNgn, { decimals: 0 })}
              </strong>{" "}
              from your NGN wallet for{" "}
              <strong>
                {activeFare.airlineName} {activeFare.flightNumber}
              </strong>
              .
              <br />
              {passengersLabel} · {cabinLabel}.
            </p>
            <div className="mt-4">
              <PinPad
                value={pin}
                onChange={(next) => {
                  setPin(next);
                  if (pinError) setPinError("");
                }}
                onSubmit={() => void submitPin()}
                isSubmitting={isBooking}
                disabled={holdExpired}
                error={
                  pinError ||
                  (holdExpired ? "The fare hold expired. Go back and search again." : "")
                }
                locked={lockout.isLocked}
                lockRemainingLabel={lockout.remainingLabel}
                length={FLIGHT_PIN_LENGTH}
                submitLabel={`Pay ${formatNaira(activeFare.totalNgn, { decimals: 0 })}`}
                submittingLabel="Booking flight…"
              />
            </div>
            <p className="mt-3 text-center text-xs leading-5 text-navy/70">
              Your booking is confirmed immediately after PIN approval.
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
