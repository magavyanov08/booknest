export function parseQuery(query) {
  const params = new URLSearchParams(String(query).replace(/^[?#]/, ''));
  const result = {};
  for (const [key, value] of params) {
    if (!Object.hasOwn(result, key)) {
      result[key] = value;
    } else {
      result[key] = Array.isArray(result[key]) ? [...result[key], value] : [result[key], value];
    }
  }
  return result;
}
