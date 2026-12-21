export function centeredSquare (width: number, height: number, limit: number) {
  const side = Math.min(width, height)
  return {
    x: (width - side) / 2,
    y: (height - side) / 2,
    side,
    size: Math.min(side, limit)
  }
}

export function captureSquareFrame (video: HTMLVideoElement, limit: number) {
  const { x, y, side, size } = centeredSquare(video.videoWidth, video.videoHeight, limit)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  canvas.getContext('2d')!.drawImage(video, x, y, side, side, 0, 0, size, size)
  return canvas
}

export async function readCodeFromImage (file: File) {
  const { BrowserMultiFormatReader } = await import('@zxing/browser')
  const image = await createImageBitmap(file)

  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1920 / Math.max(image.width, image.height))
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return new BrowserMultiFormatReader().decodeFromCanvas(canvas).getText()
  } finally {
    image.close()
  }
}
