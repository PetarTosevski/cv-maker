/** CV photos are four wide and five high; this prints sharply at that size. */
const WIDTH = 480;
const HEIGHT = 600;

/**
 * Cuts the middle out of a picture and makes it a small JPEG. Drawing it anew
 * also drops everything hidden in the file, such as where it was taken.
 */
export async function shrinkPhoto(file: File): Promise<ArrayBuffer> {
  const picture = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("This browser can't draw pictures");
  const scale = Math.max(WIDTH / picture.width, HEIGHT / picture.height);
  const width = picture.width * scale;
  const height = picture.height * scale;
  // White behind pictures with a transparent background.
  context.fillStyle = "white";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.drawImage(picture, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
  picture.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.88),
  );
  if (blob === null) throw new Error("The picture could not be saved");
  return blob.arrayBuffer();
}
