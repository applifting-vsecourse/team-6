export const PHOTO_MAX_BYTES = 5 * 1024 * 1024
export const PHOTO_MIN_WIDTH = 800
export const PHOTO_MIN_HEIGHT = 600
const LONGEST_SIDE = 1600

export type PhotoProblem = "type" | "size" | "small"
type PreparedPhoto = { photo: Blob } | { problem: PhotoProblem }

/** Checks a picked file and shrinks it: a phone's photo is far larger than any screen shows it. */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!["image/jpeg", "image/png"].includes(file.type)) return { problem: "type" }
  if (file.size > PHOTO_MAX_BYTES) return { problem: "size" }

  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return { problem: "type" }
  const { width, height } = bitmap
  if (width < PHOTO_MIN_WIDTH || height < PHOTO_MIN_HEIGHT) return { problem: "small" }

  // Never below the smallest size the server takes, which a very wide picture could reach.
  const scale = Math.min(
    1,
    Math.max(
      LONGEST_SIDE / Math.max(width, height),
      PHOTO_MIN_WIDTH / width,
      PHOTO_MIN_HEIGHT / height,
    ),
  )
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  const context = canvas.getContext("2d")
  if (!context) return { photo: file }
  // JPEG has no transparency: without this a see-through PNG would turn black.
  context.fillStyle = "#ffffff"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const photo = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  )
  return { photo: photo ?? file }
}
