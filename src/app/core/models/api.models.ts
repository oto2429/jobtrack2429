/**
 * Id types in one place. The seed data says jobs have ids 1-5, so ids are
 * numbers here. If the API ever returns GUID strings, change these lines only.
 */
export type JobId = number;
export type UserId = number;
export type ApplicationId = number;

/** Paged response: { items, totalCount, page, pageSize } */
export interface Paged<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

/** Error body of every failed request. */
export interface ApiError {
  code: string;
  message: string;
  /** Only for VALIDATION_ERROR. Field names can be PascalCase ("FirstName", "Cv"). */
  errors?: Record<string, string[]>;
}

export interface MessageResponse {
  message: string;
}
