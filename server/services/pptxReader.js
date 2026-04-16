import { parseOfficeAsync } from 'officeparser';

/**
 * Extract all visible text from a PPTX file.
 * Returns a plain string suitable for sending to Claude.
 */
export async function extractText(filePath) {
  try {
    const result = await parseOfficeAsync(filePath);
    return typeof result === 'string' ? result.trim() : JSON.stringify(result);
  } catch (err) {
    throw new Error(`Failed to extract text from PPTX: ${err.message}`);
  }
}
