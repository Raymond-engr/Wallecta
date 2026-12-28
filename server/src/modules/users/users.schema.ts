import { z } from 'zod';
import { paginationSchema } from '../../common/utils/pagination';
import { phoneSchema } from '../../common/utils/phone';
import { BeneficiaryCategory } from '../../generated/prisma/client';
import { emailSchema, nameSchema } from '../auth';

const trimmed = (max: number) => z.string().trim().min(1, 'Required').max(max);

// Email and username cannot change in phase 1, so the strict object refuses them by name.
export const updateProfileSchemas = {
  body: z
    .strictObject({
      firstName: z.lazy(() => nameSchema).optional(),
      lastName: z.lazy(() => nameSchema).optional(),
      phone: phoneSchema.optional(),
      dateOfBirth: z.iso
        .date()
        .refine((value) => value >= '1900-01-01', 'Enter a real date')
        .refine(
          (value) => value <= new Date().toISOString().slice(0, 10),
          'The date cannot be in the future'
        )
        .optional(),
    })
    .refine((body) => Object.keys(body).length > 0, 'Send at least one field'),
};

export const lookupSchemas = {
  query: z.object({ query: z.string().trim().min(3).max(254) }),
};

export const pushTokenSchemas = {
  body: z.object({
    token: z.string().trim().min(10).max(512),
    platform: z.enum(['IOS', 'ANDROID', 'WEB']),
  }),
};

export const removePushTokenSchemas = {
  body: z.object({ token: z.string().trim().min(10).max(512) }),
};

const metadataSchema = z
  .record(
    z.string().max(40),
    z.union([z.string().max(200), z.number(), z.boolean(), z.null()])
  )
  .refine((value) => Object.keys(value).length <= 20, 'Use at most 20 keys');

export const createBeneficiarySchemas = {
  body: z
    .object({
      category: z.enum(BeneficiaryCategory),
      label: trimmed(60),
      identifier: trimmed(64),
      providerCode: z.string().trim().max(32).default(''),
      metadata: metadataSchema.optional(),
    })
    .superRefine((value, ctx) => {
      if (value.category === 'BANK') {
        if (!/^\d{10}$/.test(value.identifier))
          ctx.addIssue({
            code: 'custom',
            path: ['identifier'],
            message: 'An account number has 10 digits',
          });
        if (value.providerCode === '')
          ctx.addIssue({
            code: 'custom',
            path: ['providerCode'],
            message: 'Send the bank code',
          });
      }
      if (
        value.category === 'WALLECTA_TAG' &&
        !/^@?[a-zA-Z0-9]{3,20}$/.test(value.identifier)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['identifier'],
          message: 'Enter a username',
        });
    })
    .transform((value) =>
      value.category === 'WALLECTA_TAG'
        ? {
            ...value,
            identifier: value.identifier.replace(/^@/, '').toLowerCase(),
          }
        : value
    ),
};

export const beneficiaryParams = { params: z.object({ id: z.uuid() }) };

export const updateBeneficiarySchemas = {
  ...beneficiaryParams,
  body: z
    .strictObject({
      label: trimmed(60).optional(),
      metadata: metadataSchema.optional(),
    })
    .refine((body) => Object.keys(body).length > 0, 'Send at least one field'),
};

export const listBeneficiariesSchemas = {
  query: paginationSchema.extend({
    category: z.enum(BeneficiaryCategory).optional(),
  }),
};

export const deleteAccountSchemas = {
  body: z.object({
    confirmation: z.literal('DELETE', { error: 'Type DELETE to confirm' }),
  }),
};

export const deletionRequestSchemas = {
  body: z.object({ email: z.lazy(() => emailSchema) }),
};

export const deletionConfirmSchemas = {
  body: z.object({
    token: z.string().min(20).max(200),
    password: z.string().min(1).max(256),
  }),
};
