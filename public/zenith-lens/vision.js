// Classic worker. Keep the WASM session off the UI thread and serialize inferences.
importScripts('./runtime/ort.wasm.min.js')
ort.env.wasm.wasmPaths = new URL('./runtime/', self.location.href).href
ort.env.wasm.numThreads = 1
let session
let queue = Promise.resolve()

async function embed (blob) {
  const bitmap = await createImageBitmap(blob)
  const n = 224
  const canvas = new OffscreenCanvas(n, n)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, n, n)
  const ratio = Math.min(n / bitmap.width, n / bitmap.height)
  const w = bitmap.width * ratio
  const h = bitmap.height * ratio
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, (n-w)/2, (n-h)/2, w, h)
  bitmap.close()
  const pixels = ctx.getImageData(0, 0, n, n).data
  const mean = [.485, .456, .406]
  const std = [.229, .224, .225]
  const values = new Float32Array(n*n*3)
  let edges = 0
  for (let i = 0; i < n*n; i++) {
    for (let c = 0; c < 3; c++) {
      values[c*n*n+i] = (pixels[4*i+c]/255 - mean[c]) / std[c]
      if (i % n && Math.abs(pixels[4*i+c]-pixels[4*i+c-4]) > 14) edges++
    }
  }
  if (edges < 100) throw new Error('Poco detalle. Acercate al producto y revisá el enfoque.')
  session ??= await ort.InferenceSession.create(new URL('./runtime/dinov2-small.onnx', self.location.href).href, {executionProviders:['wasm']})
  const input = new ort.Tensor('float32', values, [1, 3, n, n])
  const output = await session.run({ [session.inputNames[0]]: input })
  const token = output.last_hidden_state || output[session.outputNames[0]]
  const vector = token.data.slice(0, 384)
  const norm = Math.hypot(...vector)
  if (!norm || vector.length !== 384) throw new Error('Vector visual inválido.')
  for (let i = 0; i < vector.length; i++) vector[i] /= norm
  return vector
}

self.onmessage = ({ data: { id, blob } }) => {
  queue = queue.then(async () => {
    try {
      const vector = await embed(blob)
      self.postMessage({ id, vector }, [vector.buffer])
    } catch (e) {
      self.postMessage({ id, error: e.message })
    }
  })
}
