/**
 * Runs steps for about 30 ms at a time, letting the page answer in between:
 * a phone or a host takes a page that stops answering for a frozen one, and
 * the browser can only collect what a step dropped once it has the page back.
 */
export async function slices(steps: Generator<unknown, unknown>, budget = 30) {
  let start = performance.now()
  for (let r = steps.next(); !r.done; r = steps.next())
    if (performance.now() - start > budget) {
      await new Promise((resolve) => setTimeout(resolve))
      start = performance.now()
    }
}
