type Freed = ArrayBuffer & { transfer?(size: number): ArrayBuffer }

/**
 * Gives arrays' memory back at once. The browser only collects them now and
 * then: while the city is built, those waiting came to more than those in use,
 * and a phone counts both. Each array is empty afterwards, for everyone who
 * holds it. Plain lists, and views that share their buffer with another by
 * covering only a part of it, are left alone, as is everything in a browser
 * without the means.
 */
export function free(...arrays: (ArrayLike<number> | ArrayBufferView | null | undefined)[]) {
  for (const a of arrays)
    if (ArrayBuffer.isView(a) && a.byteLength && a.buffer instanceof ArrayBuffer && a.byteLength === a.buffer.byteLength)
      try {
        ;(a.buffer as Freed).transfer?.(0)
      } catch {
        // The browser keeps some of its own, such as a decoded song's in Safari.
      }
}
