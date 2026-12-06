const SHOW_COORDINATES = true;

export function createCoordinateDisplay(container) {
  if (!SHOW_COORDINATES) return;

  const coordinates = document.createElement('div');
  coordinates.style.marginTop = '4px';
  coordinates.style.fontVariantNumeric = 'tabular-nums';
  container.append(coordinates);

  return (x, y, z) => {
    const value = `X ${x.toFixed(2)} · Y ${y.toFixed(2)} · Z ${z.toFixed(2)}`;
    if (coordinates.textContent !== value) coordinates.textContent = value;
  };
}
