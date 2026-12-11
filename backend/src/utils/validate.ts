import { ZodSchema } from 'zod';
import { BadRequestError } from '../domain/errors';

/**
 * Validates unknown input against a Zod schema and throws a clean BadRequestError on failure.
 */
export function parseOrThrow<T>(
  schema: ZodSchema<T>,
  input: unknown,
  fallbackMessage = 'Invalid request payload',
): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new BadRequestError(parsed.error.issues[0]?.message ?? fallbackMessage);
  }
  return parsed.data;
}
