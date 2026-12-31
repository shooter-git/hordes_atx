// Put new or remade models into a packed file and leave the others as they are:
//   node pipeline/arsenal/pack.mjs <raw directory> <new.bin>
//   node pipeline/arsenal/add.mjs <new.bin> [public/models/arsenal/arsenal.bin]
// Packing everything again would also redo every model whose bake or limits have
// changed since. Here the old blocks are carried over byte for byte. An item
// named 'Bazooka+loader' was baked by itself and joins the Bazooka as its part.
import { readFileSync, writeFileSync } from 'node:fs'

const [from, to = 'public/models/arsenal/arsenal.bin'] = process.argv.slice(2)
const open = (path) => {
  const file = readFileSync(path),
    size = file.readUInt32LE(0)
  return { head: JSON.parse(file.subarray(4, 4 + size).toString()), body: file.subarray(4 + size) }
}
const old = open(to),
  add = open(from)
if (old.head.stride !== add.head.stride || old.head.kinds.join() !== add.head.kinds.join())
  throw new Error('The two files hold their corners in different ways')

const { items: fresh } = add.head
for (const name of Object.keys(fresh).filter((n) => n.includes('+'))) {
  const [whole, part] = name.split('+')
  for (const [level, parts] of Object.entries(fresh[name].levels)) fresh[whole].levels[level][part] = parts.shell
  delete fresh[name]
}

// Every item in turn, its blocks side by side, so that one that is replaced
// leaves no gap.
const items = {},
  chunks = []
let offset = 0
for (const { head, body } of [old, add])
  for (const [name, item] of Object.entries(head.items)) {
    if (head === old.head && fresh[name]) continue
    items[name] = item
    for (const parts of Object.values(item.levels))
      for (const block of Object.values(parts))
        for (const k of ['v', 'i']) {
          const [at, size] = block[k],
            pad = -size & 3
          block[k] = [offset, size]
          chunks.push(body.subarray(at, at + size), Buffer.alloc(pad))
          offset += size + pad
        }
  }
const head = Buffer.from(JSON.stringify({ ...old.head, items }))
const pad = Buffer.alloc(-(head.length + 4) & 3, 32)
const size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
const file = Buffer.concat([size, head, pad, ...chunks])
writeFileSync(to, file)
console.log(to, Object.keys(fresh).join(', '), file.length, 'bytes')
