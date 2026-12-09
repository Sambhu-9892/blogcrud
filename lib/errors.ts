export class ValidationError extends Error {
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ValidationError";
    this.fieldErrors = fieldErrors;
  }
}

export class SlugConflictError extends Error {
  constructor(message = "A post with that slug already exists.") {
    super(message);
    this.name = "SlugConflictError";
  }
}

export class TaxonomyConflictError extends Error {
  constructor(message = "A category or tag with that name or slug already exists.") {
    super(message);
    this.name = "TaxonomyConflictError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "Not found.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends Error {
  constructor(message = "Authentication required.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}
