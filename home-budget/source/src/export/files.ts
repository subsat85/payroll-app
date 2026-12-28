/** Hands a finished file to the user: the share sheet on iPhone and iPad, a download elsewhere. */
export async function deliver(blob: Blob, name: string): Promise<void> {
  if (import.meta.env.MODE === 'review') {
    // the private review page may only save through its host
    const saver = await (globalThis as any).claude?.use('downloads');
    if (!saver) throw new Error('saving is not available here');
    await saver.save({ filename: name, data: blob });
    return;
  }
  const file = new File([blob], name, { type: blob.type });
  const touch = navigator.maxTouchPoints > 1 && matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      // sharing was refused (for example the tap is no longer recent): fall back to a download
    }
  }
  const url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
