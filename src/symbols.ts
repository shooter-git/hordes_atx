const shapes: Record<string, string> = {
  play: 'M6 3L20 12L6 21Z',
  arrows: 'M5 5l7 7-7 7m8-14 7 7-7 7',
  forward: 'M9 5l7 7-7 7',
  back: 'M20 12H4l7-7m-7 7 7 7',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  settings:
    'M10 2h4l.6 2.6 2.1 1.2 2.6-.7 2 3.4-1.9 2v3l1.9 2-2 3.4-2.6-.7-2.1 1.2L14 22h-4l-.6-2.6-2.1-1.2-2.6.7-2-3.4 1.9-2v-3l-1.9-2 2-3.4 2.6.7 2.1-1.2zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  controls: 'M6 6h12q3 0 4 10t-7 0H9q-8 10-7 0T6 6zM5 11h5m-2.5-2.5v5M15 12h.2M18 10h.2',
  bag: 'M4 20V9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1M9 5V2h6v3M7 21v-8h10v8M9 9h6m-1 4v2',
  load: 'M3 5v6h6M3 11a9 9 0 1 1 3 8M12 7v5l4 3',
  save: 'M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6',
  home: 'M3 11.5L12 4l9 7.5M6 9.5V20h12V9.5M10 20v-6h4v6',
  runner: 'M15.7 4.2a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0M6 10.5L10 8l3.6 1.4-2.8 5 3.7 2.6-1 5M10.4 14.6l-1.8 3.2H4.4M13.6 9.4l2.2 2.8h3.8',
  marksman: 'M19.5 12a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M12 1.5v6m0 9v6M1.5 12h6m9 0h6',
  clearer: 'M4 10h6v11H4zM4 17h6M5 10q0-5 2-5t2 5M14 10h6v11h-6zM14 17h6M15 10q0-5 2-5t2 5',
  medic: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  mechanic: 'M20.6 6.8l-3.4 3.4-3.4-.9-.9-3.4 3.4-3.4a5.4 5.4 0 0 0-6.6 7L3.6 15.6a2.9 2.9 0 0 0 4.2 4.2l6.1-6.1a5.4 5.4 0 0 0 6.7-6.9z',
  demolitionist: 'M16.5 14.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M14 9.3l2.3-2.3M16.3 7q1.2-3.3 4-2.4M22.5 2.5l-1 1m1.5 2.5h-1.2',
  cross: 'M12 2v5m0 10v5M2 12h5m10 0h5m-10 0h.1',
  hit: 'M2 2l6 6m8 8 6 6M2 22l6-6m8-8 6-6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  map: 'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17m6-14v17',
  friends: 'M12 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M2 20q0-6 6.5-6t6.5 6M15 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.4Q22 15.5 22 20',
  voice: 'M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
  skull: 'M7 20v-3a8 8 0 1 1 10 0v3zM9 11h.2m5.8 0h.2M11 20v-2m2 0v2',
}
export function svg(id: string) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path ' +
    (id === 'play' ? 'fill="currentColor" ' : '') +
    'd="' +
    shapes[id] +
    '"/></svg>'
  )
}
export function distress() {
  const c = document.createElement('canvas')
  c.width = 1100
  c.height = 500
  // Read back at once: on the graphics card that would wait for it to draw.
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.fillRect(0, 0, c.width, c.height)
  for (let j = 0; j < 17200; j++) {
    const x = Math.random() * c.width,
      y = Math.random() * c.height,
      k = Math.random()
    g.globalAlpha = Math.random() * 0.92
    for (let i = 0; i < k * 5; i++)
      g.clearRect(x + Math.random() * 4, y + Math.random() * 6, k * 2, Math.random() * 2)
    if (j % 110 === 0) g.clearRect(x, y, Math.random() * 40, 1)
  }
  document.querySelector('h1')!.style.maskImage = 'url(' + c.toDataURL() + ')'
  document.querySelector('h1')!.style.maskSize = '100% 100%'
}
