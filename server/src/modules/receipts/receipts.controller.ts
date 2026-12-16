import type { Request, Response } from 'express';
import { getValidated } from '../../common/middleware';
import { sendSuccess } from '../../common/utils/response';
import { receiptParamsSchema } from './receipts.schema';
import { getReceipt, renderReceiptPdf } from './receipts.service';

export async function show(req: Request, res: Response) {
  const { params } = getValidated(req, receiptParamsSchema);
  const receipt = await getReceipt(req.auth!.userId, params.reference);
  sendSuccess(res, { message: 'Receipt', data: receipt });
}

/** The one binary response in the API, so it is not wrapped in the JSON envelope. */
export async function pdf(req: Request, res: Response) {
  const { params } = getValidated(req, receiptParamsSchema);
  const reference = params.reference.toUpperCase();
  const file = await renderReceiptPdf(req.auth!.userId, reference);
  res
    .status(200)
    .set({
      'Content-Type': 'application/pdf',
      'Content-Length': String(file.length),
      'Content-Disposition': `attachment; filename="wallecta-receipt-${reference}.pdf"`,
      'Cache-Control': 'private, no-store',
    })
    .send(file);
}
