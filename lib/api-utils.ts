/**
 * Safely parse JSON from a Response object.
 * Handles empty responses and non-JSON content gracefully.
 * 
 * @param response - The Response object to parse
 * @param defaultValue - Default value to return if parsing fails (default: {})
 * @returns Parsed JSON data or default value
 */
export async function safeJsonParse<T = any>(
  response: Response,
  defaultValue: T = {} as T
): Promise<T> {
  try {
    const text = await response.text();
    if (!text || text.trim() === '') {
      return defaultValue;
    }
    return JSON.parse(text);
  } catch (error) {
    console.error('Failed to parse JSON response:', error);
    return defaultValue;
  }
}

/**
 * Fetch with automatic JSON parsing and error handling.
 * 
 * @param url - The URL to fetch
 * @param options - Fetch options
 * @param defaultValue - Default value to return if parsing fails
 * @returns Parsed JSON data
 * @throws Error if the response is not OK
 */
export async function fetchJson<T = any>(
  url: string,
  options?: RequestInit,
  defaultValue: T = {} as T
): Promise<T> {
  const response = await fetch(url, options);
  
  if (!response.ok) {
    const errorData = await safeJsonParse<{ error?: string }>(response, {});
    throw new Error(
      errorData.error || 
      `Request failed with status ${response.status}`
    );
  }
  
  return safeJsonParse<T>(response, defaultValue);
}
