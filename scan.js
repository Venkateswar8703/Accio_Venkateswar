let worker
async function scanFiles(files, progress) {
  if (!worker) {
    const root = location.origin
    worker = await Tesseract.createWorker('eng', 1, {
      workerPath: root + '/worker.min.js',
      corePath: root,
      langPath: root,
      workerBlobURL: false,
    })
  }
  const results = []
  const sources = []
  for (const [i, file] of files.entries()) {
    const start = results.length
    progress(i + 1 + ' / ' + files.length + ' · ' + file.name)
    if (/\.pdf$/i.test(file.name)) {
      const pdf = await import('./pdf.min.mjs')
      pdf.GlobalWorkerOptions.workerSrc = './pdf.worker.min.mjs'
      const doc = await pdf.getDocument({
        data: await file.arrayBuffer(),
        isEvalSupported: false,
      }).promise
      try {
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n)
          const viewport = page.getViewport({
            scale: 1700 / page.getViewport({ scale: 1 }).width,
          })
          const canvas = document.createElement('canvas')
          canvas.width = viewport.width
          canvas.height = viewport.height
          await page.render({
            canvasContext: canvas.getContext('2d'),
            viewport,
          }).promise
          results.push((await worker.recognize(canvas)).data.text)
          page.cleanup()
        }
      } finally {
        await doc.destroy()
      }
    } else results.push((await worker.recognize(file)).data.text)
    sources.push(results.slice(start).join('\n\n'))
  }
  return { results, sources }
}
