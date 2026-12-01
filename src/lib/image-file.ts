import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_FILE_SIZE } from "./config";

export type ImageFileCheck = { ok: true } | { ok: false; message: string };

/** 読み込む前に、形式と大きさを確かめる（要件定義書 10章）。 */
export function checkImageFile(file: { type: string; size: number }): ImageFileCheck {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: "PNG・JPEG・WebP の画像を選んでください。" };
  }
  if (file.size > MAX_IMAGE_FILE_SIZE) {
    const mb = (file.size / 1024 / 1024).toFixed(1);
    return { ok: false, message: `画像が大きすぎます（${mb}MB）。10MB 以下の画像を選んでください。` };
  }
  return { ok: true };
}

/** 画像ファイルを読み込んで、画素データにする（ブラウザ専用）。 */
export async function decodeImageFile(file: File): Promise<ImageData> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("画像を読み込めませんでした。ファイルが壊れていないか確認してください。");
  }
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("このブラウザでは画像を処理できません。");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
