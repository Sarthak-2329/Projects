// Own exactly one pending frame. Starting a new visible interval always
// starts a new clock, even when the browser suspended a background tab.
export function watchFrames(element, render) {
  let visible = false;
  let disposed = false;
  let frameId = null;
  let previous = null;

  function tick(now) {
    frameId = null;
    if (disposed || !visible || document.hidden) return;
    render(previous === null ? 0 : (now - previous) / 1000, now);
    previous = now;
    sync();
  }

  function sync() {
    if (disposed || !visible || document.hidden) {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
      previous = null;
    } else if (frameId === null) {
      frameId = requestAnimationFrame(tick);
    }
  }

  const observer = new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    sync();
  });
  observer.observe(element);
  document.addEventListener('visibilitychange', sync);
  return () => {
    disposed = true;
    sync();
    observer.disconnect();
    document.removeEventListener('visibilitychange', sync);
  };
}
