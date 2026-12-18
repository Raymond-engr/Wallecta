import {
  flightAirportMap,
  formatFlightDateText,
  passengerFullName,
} from "@/lib/flights-catalog";
import type { FlightBookingReceipt } from "@/types/api/flights";

function pdfEscape(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export function buildFlightTicketPdf(booking: FlightBookingReceipt): string {
  const flight = booking.fare;
  const names = booking.passengers.map(passengerFullName);
  const fromCity = flightAirportMap[flight.from]?.city ?? flight.from;
  const toCity = flightAirportMap[flight.to]?.city ?? flight.to;
  const total = Number(booking.totalNgn).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const lines = [
    "WALLECTA E-TICKET",
    "",
    `Booking reference: ${booking.reference}`,
    "Status: Confirmed",
    "",
    `Passenger${names.length > 1 ? "s" : ""}: ${names.join(", ")}`,
    `Route: ${fromCity} to ${toCity}`,
    `Flight: ${flight.airlineName} ${flight.flightNumber}`,
    `Date: ${formatFlightDateText(flight)}`,
    `Departure: ${flight.departTime}`,
    `Arrival: ${flight.arriveTime}${flight.arriveDayOffset > 0 ? ` (+${flight.arriveDayOffset} day)` : ""}`,
    `Duration: ${flight.durationLabel}`,
    `Cabin: ${flight.cabin === "business" ? "Business" : "Economy"}`,
    `Total paid: NGN ${total}`,
    "",
    "Fare rules: Non-refundable. Date changes and refunds",
    "are reviewed by support as a modification request.",
    "Support is available 24/7 in the Wallecta app.",
  ];

  const stream = [
    "BT",
    "/F1 12 Tf",
    "50 790 Td",
    "20 TL",
    ...lines.map((line) => `(${pdfEscape(line)}) Tj T*`),
    "ET",
  ].join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdf;
}

export function downloadFlightTicket(booking: FlightBookingReceipt): void {
  const pdf = buildFlightTicketPdf(booking);
  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `wallecta-eticket-${booking.reference}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
