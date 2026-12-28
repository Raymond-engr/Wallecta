import { AppError } from '../../common/errors';
import {
  pageArgs,
  pageMeta,
  type PaginationQuery,
} from '../../common/utils/pagination';
import type { PageMeta } from '../../common/utils/response';
import { prisma } from '../../config/prisma';
import {
  Prisma,
  type BeneficiaryCategory,
} from '../../generated/prisma/client';

const MAX_PER_USER = 200;

const select = {
  id: true,
  category: true,
  label: true,
  identifier: true,
  providerCode: true,
  metadata: true,
  createdAt: true,
} satisfies Prisma.SavedBeneficiarySelect;

export type BeneficiaryView = {
  id: string;
  category: BeneficiaryCategory;
  label: string;
  identifier: string;
  providerCode: string;
  metadata: Prisma.JsonValue | null;
  createdAt: string;
};

const view = (
  row: Prisma.SavedBeneficiaryGetPayload<{ select: typeof select }>
): BeneficiaryView => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});

type Metadata = Record<string, string | number | boolean | null>;

export async function listBeneficiaries(
  userId: string,
  query: PaginationQuery & { category?: BeneficiaryCategory }
): Promise<{ items: BeneficiaryView[]; meta: PageMeta }> {
  const where: Prisma.SavedBeneficiaryWhereInput = {
    userId,
    ...(query.category && { category: query.category }),
  };
  const [rows, total] = await Promise.all([
    prisma.savedBeneficiary.findMany({
      where,
      select,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...pageArgs(query),
    }),
    prisma.savedBeneficiary.count({ where }),
  ]);
  return { items: rows.map(view), meta: pageMeta(query, total) };
}

export async function createBeneficiary(
  userId: string,
  input: {
    category: BeneficiaryCategory;
    label: string;
    identifier: string;
    providerCode: string;
    metadata?: Metadata | undefined;
  }
): Promise<BeneficiaryView> {
  if (
    (await prisma.savedBeneficiary.count({ where: { userId } })) >= MAX_PER_USER
  )
    throw new AppError(
      'LIMIT_EXCEEDED',
      `You can save up to ${MAX_PER_USER} beneficiaries`
    );
  try {
    const row = await prisma.savedBeneficiary.create({
      data: {
        userId,
        category: input.category,
        label: input.label,
        identifier: input.identifier,
        providerCode: input.providerCode,
        ...(input.metadata && { metadata: input.metadata }),
      },
      select,
    });
    return view(row);
  } catch (error) {
    // The unique key in the schema: (user, category, identifier, provider).
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    )
      throw new AppError('CONFLICT', 'This beneficiary is already saved');
    throw error;
  }
}

/** A beneficiary that is not the caller's is "not found", never "forbidden". */
async function ownedOrThrow(userId: string, id: string): Promise<void> {
  const found = await prisma.savedBeneficiary.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!found) throw new AppError('NOT_FOUND', 'Beneficiary not found');
}

export async function updateBeneficiary(
  userId: string,
  id: string,
  changes: { label?: string | undefined; metadata?: Metadata | undefined }
): Promise<BeneficiaryView> {
  await ownedOrThrow(userId, id);
  const row = await prisma.savedBeneficiary.update({
    where: { id },
    data: {
      ...(changes.label !== undefined && { label: changes.label }),
      ...(changes.metadata !== undefined && { metadata: changes.metadata }),
    },
    select,
  });
  return view(row);
}

export async function deleteBeneficiary(
  userId: string,
  id: string
): Promise<void> {
  const { count } = await prisma.savedBeneficiary.deleteMany({
    where: { id, userId },
  });
  if (count === 0) throw new AppError('NOT_FOUND', 'Beneficiary not found');
}
