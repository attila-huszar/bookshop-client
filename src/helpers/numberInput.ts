export function clampNumberInput(input: HTMLInputElement): number {
  if (Number(input.value) < Number(input.min)) {
    input.value = input.min
  }

  if (Number(input.value) > Number(input.max)) {
    input.value = input.max
  }

  return Number(input.value)
}
