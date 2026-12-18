/**
 * Browser-side image compression using HTML5 <canvas>.
 *
 * Pipeline Step 3: Resizes phone photos (JPG/PNG) to max 1280px on the longest
 * edge and compresses to JPEG (~0.82 quality) IN THE BROWSER before upload.
 * Keeps uploads fast on mobile data and well below Vercel serverless body limits.
 * PDFs are returned unchanged (validated against the 4 MB limit).
 */

const MAX_DIMENSION_PX = 1280;
const JPEG_QUALITY = 0.82;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export async function prepareFileForUpload(file: File): Promise<{
  file: File;
  originalBytes: number;
  preparedBytes: number;
  wasCompressed: boolean;
}> {
  const originalBytes = file.size;

  // PDFs cannot be canvas-compressed; pass through for server-side page validation
  if (file.type === "application/pdf") {
    return {
      file,
      originalBytes,
      preparedBytes: file.size,
      wasCompressed: false,
    };
  }

  if (file.type !== "image/jpeg" && file.type !== "image/png") {
    throw new Error("Unsupported file type. Please upload a JPG, PNG, or PDF file.");
  }

  // Load image into an HTMLImageElement via object URL
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read this image file."));
      el.src = objectUrl;
    });

    const { naturalWidth: w, naturalHeight: h } = img;
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { file, originalBytes, preparedBytes: file.size, wasCompressed: false };
    }

    // White background so transparent PNGs compress cleanly to JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY)
    );

    if (!blob) {
      return { file, originalBytes, preparedBytes: file.size, wasCompressed: false };
    }

    // Keep original if compression somehow made a tiny PNG larger
    if (blob.size >= file.size && scale === 1) {
      return { file, originalBytes, preparedBytes: file.size, wasCompressed: false };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "lab-report";
    const compressedFile = new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      originalBytes,
      preparedBytes: compressedFile.size,
      wasCompressed: true,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
