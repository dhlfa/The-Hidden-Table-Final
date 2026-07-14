/**
 * Renders a DOM element to a PNG and triggers a download. Uses `html-to-image`
 * (canvas-based, no server round-trip) so it works fully offline once loaded.
 */
export async function saveElementAsImage(elementId: string, filename: string): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) throw new Error(`Element #${elementId} not found`);

  const { toPng } = await import('html-to-image');
  const dataUrl = await toPng(element, {
    backgroundColor: '#0E1426',
    pixelRatio: 2,
  });

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
