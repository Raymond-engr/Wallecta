import type { z } from "zod";
import type { ErrorCode } from "./common";

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export interface HeaderSpec {
  name: string;
  required: boolean;
  description: string;
}

/**
 * One backend endpoint. This object is the contract: the path, who may call it, the exact
 * request and response shapes (as Zod schemas, so forms and stubs use the same rules the
 * server uses), the error codes it can answer with, and a realistic example response.
 */
export interface Endpoint<
  Body extends z.ZodType | undefined = undefined,
  Query extends z.ZodType | undefined = undefined,
  Data extends z.ZodType = z.ZodType,
> {
  id: string;
  method: HttpMethod;
  /** Relative to `/api/v1`. `:id` marks a path parameter. */
  path: string;
  auth: "none" | "access-token";
  summary: string;
  headers?: readonly HeaderSpec[];
  body?: Body;
  query?: Query;
  successStatus: 200 | 201 | 202;
  /** Schema of `data` in the success envelope. */
  data: Data;
  /** True when the success envelope also carries `meta` (a paginated list). */
  paginated?: boolean;
  errors: readonly ErrorCode[];
  notes?: readonly string[];
  example: {
    body?: Body extends z.ZodType ? z.input<Body> : never;
    data: z.output<Data>;
    message: string;
  };
}

export function defineEndpoint<
  Body extends z.ZodType | undefined = undefined,
  Query extends z.ZodType | undefined = undefined,
  Data extends z.ZodType = z.ZodType,
>(endpoint: Endpoint<Body, Query, Data>): Endpoint<Body, Query, Data> {
  return endpoint;
}

/** What a caller sends in the body (before the schema's transforms). */
export type BodyOf<E> = E extends { body: infer B extends z.ZodType } ? z.input<B> : never;
/** What a caller sends in the query string. */
export type QueryOf<E> = E extends { query: infer Q extends z.ZodType } ? z.input<Q> : never;
/** The `data` field of the success response. */
export type DataOf<E> = E extends { data: infer D extends z.ZodType } ? z.output<D> : never;
