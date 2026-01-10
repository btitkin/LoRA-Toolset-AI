
import JSZip from 'jszip';
import { DatasetImage } from '../types';

// Native implementation of saveAs to avoid ESM import issues with legacy file-saver package
const saveAs = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const downloadSingleCaption = (image: DatasetImage) => {
  const fileName = image.file.name.substring(0, image.file.name.lastIndexOf('.')) + '.txt';
  const blob = new Blob([image.caption], { type: "text/plain;charset=utf-8" });
  saveAs(blob, fileName);
};

export const downloadAllZip = async (
    images: DatasetImage[],
    onProgress?: (percent: number) => void,
    checkCancelled?: () => boolean
) => {
  const zip = new JSZip();
  const folder = zip.folder("captions");

  const validImages = images.filter((img) => img.caption && img.status === 'success');
  
  if (validImages.length === 0) {
    throw new Error("No generated captions to download.");
  }

  // Phase 1: Adding files to ZIP structure (0-20% progress)
  const totalFiles = validImages.length;
  
  for (let i = 0; i < totalFiles; i++) {
      if (checkCancelled && checkCancelled()) {
          throw new Error("Cancelled by user");
      }

      const img = validImages[i];
      const fileName = img.file.name.substring(0, img.file.name.lastIndexOf('.')) + '.txt';
      folder?.file(fileName, img.caption);

      // Report partial progress
      if (onProgress) {
          onProgress((i / totalFiles) * 20); 
      }
      
      // Small yield to UI
      if (i % 50 === 0) await new Promise(r => setTimeout(r, 0)); 
  }

  if (checkCancelled && checkCancelled()) {
      throw new Error("Cancelled by user");
  }

  // Phase 2: Generating the binary blob (20-100% progress)
  const content = await zip.generateAsync({ 
      type: "blob", 
      compression: "DEFLATE",
      compressionOptions: { level: 6 } 
  }, (metadata) => {
      if (checkCancelled && checkCancelled()) {
          throw new Error("Cancelled"); 
      }
      if (onProgress) {
          // Map JSZip 0-100 to our 20-100 scale
          const finalPercent = 20 + (metadata.percent * 0.8);
          onProgress(finalPercent);
      }
  });

  // Final check before saving
  if (checkCancelled && checkCancelled()) {
      throw new Error("Cancelled by user");
  }

  saveAs(content, "dataset_captions.zip");
};

// New function to download a set of raw images (for Scorer/Cleaner)
export const downloadImageSetZip = async (
    files: File[], 
    zipName: string,
    onProgress?: (percent: number) => void
) => {
    if (files.length === 0) return;

    const zip = new JSZip();
    const folder = zip.folder("images");

    files.forEach((file) => {
        folder?.file(file.name, file);
    });

    const content = await zip.generateAsync({ 
        type: "blob",
        compression: "STORE" // Storing images is faster as they are already compressed usually
    }, (metadata) => {
        if (onProgress) onProgress(metadata.percent);
    });

    saveAs(content, zipName);
};
