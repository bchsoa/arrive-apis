import { access } from 'fs/promises';
import { constants } from 'fs';
import path from 'path';

export async function checkFileExistence(
  filePath: string,
  options?: { allowedRoot?: string },
): Promise<boolean> {
  // determine allowed root (caller can pass one; fallback to env or cwd)
  const allowedRoot =
    options?.allowedRoot ?? process.env.ALLOWED_FILE_ROOT ?? process.cwd();

  // basic sanity: block NUL bytes
  if (filePath.includes('\0')) {
    return false;
  }

  // normalize and compute absolute target path
  const normalized = path.normalize(filePath);
  const absoluteTarget = path.isAbsolute(normalized)
    ? normalized
    : path.resolve(allowedRoot, normalized);

  // resolve allowed root to an absolute path
  const allowedRootResolved = path.resolve(allowedRoot);

  // ensure the target is inside the allowed root (prevents ../ escapes)
  const relative = path.relative(allowedRootResolved, absoluteTarget);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return false;
  }

  // finally check filesystem access
  try {
    await access(absoluteTarget, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
