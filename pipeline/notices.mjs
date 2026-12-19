import { readFileSync, writeFileSync } from 'node:fs'
const paths = [
  'three',
  'postprocessing',
  'three-mesh-bvh',
  '@dimforge/rapier3d-compat',
  '@fontsource/anton',
  '@fontsource/barlow-condensed',
  '@fontsource/ibm-plex-mono',
]
const credits = [
  'Hordes ATX · Third-party notices',
  'Map data © OpenStreetMap contributors, Open Database License 1.0. The geographic database is available beside this notice in data/world.json.',
  'https://www.openstreetmap.org/copyright',
  'https://opendatacommons.org/licenses/odbl/1-0/',
  'City of Austin Watershed Protection, Transportation and Public Works, Parks and Recreation and Austin Technology Services GIS. Elevation by USGS 3DEP.',
  'Roadway Sign Assets, City of Austin. https://data.austintexas.gov/d/ggnk-3ykn',
  'Traffic and pedestrian signal inventory, City of Austin. https://catalog.data.gov/dataset/traffic-signals-and-pedestrian-signals',
  'Materials from Poly Haven (CC0) https://polyhaven.com/a/asphalt_02 and https://polyhaven.com/a/grass_path_2.',
  'Sound effects cut from CC0 recordings: BigSoundBank by Joseph Sardin (https://bigsoundbank.com), The Free Firearm Sound Library (https://opengameart.org/content/the-free-firearm-sound-library) and CC0 packs on OpenGameArt by rubberduck and others. The full list is in pipeline/sfx-downloads.tsv in the source repository.',
  'Basis Universal transcoder, Binomial LLC. Apache License 2.0.',
  'Meshoptimizer decoder, bundled with Three.js', readFileSync('pipeline/meshopt-license.txt', 'utf8'),
  ...paths.map(
    (name) =>
      name +
      '\n' +
      readFileSync('node_modules/' + name + '/LICENSE' + (name === 'postprocessing' ? '.md' : ''), 'utf8')
  ),
]
writeFileSync('public/credits.txt', credits.join('\n\n'))
