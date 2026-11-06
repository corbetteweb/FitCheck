import type { SelfieSegmentation } from '@mediapipe/selfie_segmentation';
import { keepPhoto, resolvePhoto } from './photoStore';

const assets = '/portrait-model/0.1.1675465747/';
type Constructor = typeof SelfieSegmentation;
let loading: Promise<Constructor> | undefined;

function loadModel() {
  if (!loading) {
    loading = new Promise<Constructor>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = assets + 'selfie_segmentation.js';
      script.onload = () => {
        const model = (window as Window & { SelfieSegmentation?: Constructor }).SelfieSegmentation;
        if (model) resolve(model);
        else reject(new Error('The portrait model could not start. Reload and try again.'));
      };
      script.onerror = () => reject(new Error('The portrait model could not load. Check your connection and try again.'));
      document.head.appendChild(script);
    }).catch((error) => { loading = undefined; throw error; });
  }
  return loading;
}

export async function isolateProfilePortrait(uri: string, _token?: string): Promise<string> {
  const photo = new Image();
  photo.crossOrigin = 'anonymous';
  photo.src = resolvePhoto(uri);
  await photo.decode();
  const scale = Math.min(1, 1600 / Math.max(photo.naturalWidth, photo.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not open the portrait.');
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);

  const Model = await loadModel();
  const model = new Model({ locateFile: (name) => assets + name });
  let masked = false;
  try {
    model.setOptions({ modelSelection: 0, selfieMode: false });
    model.onResults(({ segmentationMask }) => {
      context.globalCompositeOperation = 'destination-in';
      context.drawImage(segmentationMask, 0, 0, canvas.width, canvas.height);
      masked = true;
    });
    await model.send({ image: canvas });
  } finally {
    await model.close();
  }
  if (!masked) throw new Error('Could not isolate the portrait. Try a clearer photo of one person.');
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
    (result) => result ? resolve(result) : reject(new Error('Could not save the portrait.')), 'image/png',
  ));
  const url = URL.createObjectURL(blob);
  try { return await keepPhoto(url, 'image/png'); }
  finally { URL.revokeObjectURL(url); }
}
