import { notImplemented } from '../../common/utils/not-implemented';

// CONTRACTS section 9. Typed stub: the receipts agent replaces the body and keeps the signature.

export type Receipt = { reference: string; url: string };

export const getReceipt: (
  userId: string,
  reference: string
) => Promise<Receipt> = () => notImplemented('receipts.getReceipt');

/** The receipt as a PDF for the owner of `reference`. */
export const renderReceiptPdf: (
  userId: string,
  reference: string
) => Promise<Buffer> = () => notImplemented('receipts.renderReceiptPdf');
