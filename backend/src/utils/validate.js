import { AppError } from './errors.js';

const USERNAME_RE = /^[a-z0-9_]{3,30}$/;
const ALLOWED_REGISTER_ROLES = ['reader', 'journalist'];
const AFFILIATION_ID_RE = /^[A-Za-z0-9 ./_-]{2,50}$/;

/**
 * Parses a positive integer route parameter; throws 404 NOT_FOUND for non-numeric or invalid IDs.
 */
export function parsePositiveIntId(raw) {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }
  return value;
}

/**
 * Validates registration payload and returns normalized { username, full_name, password, role, organisation_name, affiliation_id }.
 */
export function validateRegisterBody(body) {
  const data = body && typeof body === 'object' ? body : {};
  const fields = {};

  const rawUsername = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
  if (!USERNAME_RE.test(rawUsername)) {
    fields.username = 'Username must be 3 to 30 characters (letters, digits, underscore)';
  }

  const rawFullName = typeof data.full_name === 'string' ? data.full_name.trim() : '';
  if (rawFullName.length < 2 || rawFullName.length > 80) {
    fields.full_name = 'Full name must be 2 to 80 characters';
  }

  const rawPassword = typeof data.password === 'string' ? data.password : '';
  if (rawPassword.length < 8 || rawPassword.length > 72) {
    fields.password = 'Password must be 8 to 72 characters';
  }

  const role = data.role === undefined ? 'reader' : data.role;
  if (typeof role !== 'string' || !ALLOWED_REGISTER_ROLES.includes(role)) {
    fields.role = 'Role must be reader or journalist';
  }

  let organisationName = null;
  let affiliationId = null;
  if (role === 'journalist') {
    const rawOrg = typeof data.organisation_name === 'string' ? data.organisation_name.trim() : '';
    if (rawOrg.length < 2 || rawOrg.length > 150) {
      fields.organisation_name = 'Organisation name must be 2 to 150 characters';
    } else {
      organisationName = rawOrg;
    }

    const rawAff = typeof data.affiliation_id === 'string' ? data.affiliation_id.trim() : '';
    if (!AFFILIATION_ID_RE.test(rawAff)) {
      fields.affiliation_id =
        'Affiliation ID must be 2 to 50 characters (letters, digits, spaces, ., /, _, -)';
    } else {
      affiliationId = rawAff;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  return {
    username: rawUsername,
    full_name: rawFullName,
    password: rawPassword,
    role,
    organisation_name: organisationName,
    affiliation_id: affiliationId,
  };
}

/**
 * Validates login payload and returns normalized { username, password }.
 */
export function validateLoginBody(body) {
  const data = body && typeof body === 'object' ? body : {};
  const fields = {};

  const rawUsername = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
  if (!rawUsername) {
    fields.username = 'Username is required';
  }

  const rawPassword = typeof data.password === 'string' ? data.password : '';
  if (!rawPassword) {
    fields.password = 'Password is required';
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  return {
    username: rawUsername,
    password: rawPassword,
  };
}

/**
 * Validates Google sign-in payload and returns { credential }.
 */
export function validateGoogleBody(body) {
  const data = body && typeof body === 'object' ? body : {};
  const credential = typeof data.credential === 'string' ? data.credential.trim() : '';
  if (!credential) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', {
      credential: 'Google credential is required',
    });
  }
  return { credential };
}

const VALID_JOURNALIST_STATUSES = new Set([
  'draft',
  'pending',
  'published',
  'rejected',
  'modification_required',
]);

/**
 * Parses and validates pagination query params (page, limit).
 */
export function parsePagination(query = {}, fields = {}) {
  let page = 1;
  if (query.page !== undefined && query.page !== '') {
    const rawPage = String(query.page);
    const parsed = Number(rawPage);
    if (!/^\d+$/.test(rawPage) || !Number.isSafeInteger(parsed) || parsed < 1) {
      fields.page = 'Page must be a positive integer';
    } else {
      page = parsed;
    }
  }

  let limit = 10;
  if (query.limit !== undefined && query.limit !== '') {
    const rawLimit = String(query.limit);
    const parsed = Number(rawLimit);
    if (!/^\d+$/.test(rawLimit) || !Number.isSafeInteger(parsed) || parsed < 1 || parsed > 50) {
      fields.limit = 'Limit must be an integer between 1 and 50';
    } else {
      limit = parsed;
    }
  }

  return { page, limit };
}

/**
 * Validates pagination query params and throws 400 VALIDATION_ERROR if invalid.
 */
export function validatePaginationQuery(query) {
  const fields = {};
  const { page, limit } = parsePagination(query, fields);
  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }
  return { page, limit };
}

/**
 * Validates journalist article list query params (status, page, limit).
 */
export function validateJournalistListQuery(query = {}) {
  const fields = {};
  const { page, limit } = parsePagination(query, fields);

  let status = null;
  if (query.status !== undefined && query.status !== '') {
    const rawStatus = String(query.status);
    if (!VALID_JOURNALIST_STATUSES.has(rawStatus)) {
      fields.status = 'Invalid status filter';
    } else {
      status = rawStatus;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  return { status, page, limit };
}

/**
 * Validates article create/update payload (J1, J4).
 */
export function validateArticleBody(body, { categoryExists } = {}) {
  const data = body && typeof body === 'object' ? body : {};
  const fields = {};

  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (title.length < 5 || title.length > 200) {
    fields.title = 'Title must be 5 to 200 characters';
  }

  const content = typeof data.content === 'string' ? data.content : '';
  if (content.length < 50 || content.length > 20000 || content.trim().length === 0) {
    fields.content = 'Content must be 50 to 20,000 characters';
  }

  const categoryId = Number(data.category_id);
  if (
    data.category_id === undefined ||
    data.category_id === null ||
    data.category_id === '' ||
    !Number.isInteger(categoryId) ||
    categoryId <= 0
  ) {
    fields.category_id = 'Category is required';
  } else if (categoryExists && !categoryExists(categoryId)) {
    fields.category_id = 'Selected category does not exist';
  }

  let tags = [];
  if (data.tags !== undefined && data.tags !== null) {
    if (!Array.isArray(data.tags)) {
      fields.tags = 'Tags must be an array';
    } else {
      const seen = new Set();
      let invalidTag = false;
      for (const item of data.tags) {
        if (typeof item !== 'string') {
          invalidTag = true;
          break;
        }
        const normalized = item.trim().toLowerCase();
        if (normalized.length < 2 || normalized.length > 30) {
          invalidTag = true;
          break;
        }
        if (!seen.has(normalized)) {
          seen.add(normalized);
          tags.push(normalized);
        }
      }
      if (invalidTag) {
        fields.tags = 'Each tag must be 2 to 30 characters';
      } else if (tags.length > 5) {
        fields.tags = 'At most 5 tags are allowed';
      }
    }
  }

  let mediaLink = null;
  if (data.media_link !== undefined && data.media_link !== null) {
    if (typeof data.media_link !== 'string') {
      fields.media_link = 'Media link must be a valid http or https URL (max 500 characters)';
    } else {
      const trimmed = data.media_link.trim();
      if (trimmed.length > 0) {
        if (trimmed.length > 500) {
          fields.media_link = 'Media link must be at most 500 characters';
        } else {
          try {
            const parsed = new URL(trimmed);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
              fields.media_link = 'Media link must be an http or https URL';
            } else {
              mediaLink = trimmed;
            }
          } catch {
            fields.media_link = 'Media link must be a valid http or https URL';
          }
        }
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  return {
    title,
    content,
    category_id: categoryId,
    tags,
    media_link: mediaLink,
  };
}

/**
 * Validates publisher review note payload (reason for R4, comment for R5).
 */
export function validateReviewNoteBody(body, fieldName) {
  const data = body && typeof body === 'object' ? body : {};
  const value = typeof data[fieldName] === 'string' ? data[fieldName].trim() : '';
  if (value.length < 5 || value.length > 1000) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', {
      [fieldName]: `${fieldName === 'reason' ? 'Reason' : 'Comment'} must be 5 to 1000 characters`,
    });
  }
  return value;
}

const VALID_PUBLIC_SORTS = new Set(['latest', 'trending']);

/**
 * Validates public article feed query params (category_id, q, sort, page, limit).
 */
export function validatePublicArticlesQuery(query = {}) {
  const fields = {};
  const { page, limit } = parsePagination(query, fields);

  let categoryId = null;
  if (query.category_id !== undefined && query.category_id !== '') {
    const rawCat = String(query.category_id);
    const parsed = Number(rawCat);
    if (!/^\d+$/.test(rawCat) || !Number.isSafeInteger(parsed) || parsed < 1) {
      fields.category_id = 'Category ID must be a positive integer';
    } else {
      categoryId = parsed;
    }
  }

  let q = null;
  if (query.q !== undefined && query.q !== '') {
    const trimmed = String(query.q).trim();
    if (trimmed.length < 2 || trimmed.length > 100) {
      fields.q = 'Search query must be 2 to 100 characters';
    } else {
      q = trimmed;
    }
  }

  let sort = 'latest';
  if (query.sort !== undefined && query.sort !== '') {
    const rawSort = String(query.sort);
    if (!VALID_PUBLIC_SORTS.has(rawSort)) {
      fields.sort = 'Sort must be latest or trending';
    } else {
      sort = rawSort;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  return { categoryId, q, sort, page, limit };
}
