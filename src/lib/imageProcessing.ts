import { Kernel } from "./kernels";

export function applyConvolution(
  sourceData: Uint8ClampedArray,
  width: number,
  height: number,
  kernel: Kernel
): Uint8ClampedArray {
  const result = new Uint8ClampedArray(sourceData.length);
  const matrix = kernel.matrix;
  const kSize = matrix.length;
  const half = Math.floor(kSize / 2);
  const divisor = kernel.divisor || 1;
  const offset = kernel.offset || 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pxOffset = (y * width + x) * 4;
      
      let r = 0, g = 0, b = 0;

      for (let ky = 0; ky < kSize; ky++) {
        for (let kx = 0; kx < kSize; kx++) {
          const iy = Math.min(Math.max(y + ky - half, 0), height - 1);
          const ix = Math.min(Math.max(x + kx - half, 0), width - 1);
          
          const iOffset = (iy * width + ix) * 4;
          const weight = matrix[ky][kx];

          r += sourceData[iOffset] * weight;
          g += sourceData[iOffset + 1] * weight;
          b += sourceData[iOffset + 2] * weight;
        }
      }

      if (kernel.category === 'Edge') {
        result[pxOffset] = Math.min(Math.max(Math.abs(r / divisor) + offset, 0), 255);
        result[pxOffset + 1] = Math.min(Math.max(Math.abs(g / divisor) + offset, 0), 255);
        result[pxOffset + 2] = Math.min(Math.max(Math.abs(b / divisor) + offset, 0), 255);
      } else {
        result[pxOffset] = Math.min(Math.max((r / divisor) + offset, 0), 255);
        result[pxOffset + 1] = Math.min(Math.max((g / divisor) + offset, 0), 255);
        result[pxOffset + 2] = Math.min(Math.max((b / divisor) + offset, 0), 255);
      }
      result[pxOffset + 3] = sourceData[pxOffset + 3]; // keep alpha
    }
  }

  return result;
}

export function extractPatch(
  sourceData: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  size: number = 3
): number[][][] {
  const patch: number[][][] = [];
  const half = Math.floor(size / 2);

  for (let ky = 0; ky < size; ky++) {
    const row: number[][] = [];
    for (let kx = 0; kx < size; kx++) {
      const iy = Math.min(Math.max(cy + ky - half, 0), height - 1);
      const ix = Math.min(Math.max(cx + kx - half, 0), width - 1);
      const iOffset = (iy * width + ix) * 4;
      row.push([
        sourceData[iOffset],
        sourceData[iOffset + 1],
        sourceData[iOffset + 2]
      ]);
    }
    patch.push(row);
  }

  return patch;
}
