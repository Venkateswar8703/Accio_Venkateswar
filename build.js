const fs = require('node:fs')
fs.mkdirSync('dist', { recursive: true })
for (const name of [
  'index.html',
  'style.css',
  'app.js',
  'review.js',
  'rules.js',
  'assess.js',
  'extract.js',
  'pack.js',
  'scan.js',
  'node_modules/pdfjs-dist/build/pdf.min.mjs',
  'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
  'node_modules/tesseract.js/dist/tesseract.min.js',
  'node_modules/tesseract.js/dist/worker.min.js',
  'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  ...fs
    .readdirSync('node_modules/tesseract.js-core')
    .filter((x) => x.endsWith('.wasm.js'))
    .map((x) => 'node_modules/tesseract.js-core/' + x),
])
  fs.copyFileSync(name, 'dist/' + name.split('/').pop())
