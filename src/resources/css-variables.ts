/**
 * https://github.com/home-assistant/frontend/blob/dev/src/resources/css-variables.ts
 */

export function computeCssVariable(
  props: string | string[],
): string | undefined {
  if (Array.isArray(props)) {
    // Diverges from upstream (Sonar S4043 / S4624): copy before reversing so we
    // don't mutate the caller's array, and avoid a nested template literal.
    return [...props].reverse().reduce<string | undefined>((str, variable) => {
      const fallback = str ? `, ${str}` : '';
      return `var(${variable}${fallback})`;
    }, undefined);
  }
  return `var(${props})`;
}
