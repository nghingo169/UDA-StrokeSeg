import { alignVolumes, type VolumeFiles } from "./niftiAlignment";

self.onmessage = ({ data }: MessageEvent<VolumeFiles>) => {
  try {
    const result = alignVolumes(data);
    const { dwi, adc, flair, mask } = result;
    const transfer = [dwi.buffer, adc.buffer, flair.buffer];
    if (mask) transfer.push(mask.buffer);
    self.postMessage({ result }, { transfer });
  } catch (cause) {
    self.postMessage({ error: cause instanceof Error ? cause.message : "Invalid MRI series." });
  }
};
