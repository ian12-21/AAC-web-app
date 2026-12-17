// Dugi pritisak: `onDone` se pozove samo ako se gumb drži cijelo vrijeme `ms`.
export function createHold(ms: number, onDone: () => void): { start: () => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };
  return {
    start: () => {
      cancel();
      timer = setTimeout(onDone, ms);
    },
    cancel,
  };
}
