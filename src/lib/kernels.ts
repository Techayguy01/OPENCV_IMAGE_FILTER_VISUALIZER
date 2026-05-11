export type Kernel = {
  name: string;
  matrix: number[][];
  divisor?: number;
  offset?: number;
  description: string;
  category: 'Blur' | 'Edge' | 'Sharpen' | 'Custom';
  mathStr?: string;
  lookingFor?: string;
  derivativeAnalogy?: string;
};

export function generateMathStr(matrix: number[][], divisor?: number): string {
  let str = '\\begin{bmatrix} ';
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y].length; x++) {
      str += matrix[y][x];
      if (x < matrix[y].length - 1) str += ' & ';
    }
    if (y < matrix.length - 1) str += ' \\\\ ';
  }
  str += ' \\end{bmatrix}';
  if (divisor && divisor !== 1) {
    str = `\\frac{1}{${divisor}} ` + str;
  }
  return str;
}

export const kernels: Record<string, Kernel> = {
  boxBlur: {
    name: 'Box Blur',
    category: 'Blur',
    description: 'A simple blur filter where each pixel becomes the average of its neighbors.',
    lookingFor: 'Similar nearby pixels (uniformity)',
    derivativeAnalogy: 'Local averaging (suppresses random noise / high frequencies)',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1]
    ],
    divisor: 9,
    mathStr: '\\frac{1}{9} \\begin{bmatrix} 1 & 1 & 1 \\\\ 1 & 1 & 1 \\\\ 1 & 1 & 1 \\end{bmatrix}'
  },
  gaussianBlur: {
    name: 'Gaussian Blur (3x3)',
    category: 'Blur',
    description: 'A smooth blur that uses a Gaussian distribution, giving more weight to the center pixel.',
    lookingFor: 'Similar nearby pixels (center-weighted)',
    derivativeAnalogy: 'Weighted local averaging (smoother than box blur)',
    matrix: [
      [1, 2, 1],
      [2, 4, 2],
      [1, 2, 1]
    ],
    divisor: 16,
    mathStr: '\\frac{1}{16} \\begin{bmatrix} 1 & 2 & 1 \\\\ 2 & 4 & 2 \\\\ 1 & 2 & 1 \\end{bmatrix}'
  },
  sobelX: {
    name: 'Sobel X',
    category: 'Edge',
    description: 'Calculates the horizontal gradient, highlighting vertical edges. It compares the pixels on the right against the pixels on the left.',
    lookingFor: 'Left-right intensity change (Vertical Edges)',
    derivativeAnalogy: '∂I/∂x (Horizontal slope of brightness)',
    matrix: [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1]
    ],
    mathStr: '\\begin{bmatrix} -1 & 0 & 1 \\\\ -2 & 0 & 2 \\\\ -1 & 0 & 1 \\end{bmatrix}'
  },
  sobelY: {
    name: 'Sobel Y',
    category: 'Edge',
    description: 'Calculates the vertical gradient, highlighting horizontal edges. It compares the pixels below against the pixels above.',
    lookingFor: 'Up-down intensity change (Horizontal Edges)',
    derivativeAnalogy: '∂I/∂y (Vertical slope of brightness)',
    matrix: [
      [-1, -2, -1],
      [ 0,  0,  0],
      [ 1,  2,  1]
    ],
    mathStr: '\\begin{bmatrix} -1 & -2 & -1 \\\\ 0 & 0 & 0 \\\\ 1 & 2 & 1 \\end{bmatrix}'
  },
  prewittX: {
    name: 'Prewitt X (Vertical Edge)',
    category: 'Edge',
    description: 'Calculates the horizontal gradient (vertical edges) across a 3x3 area without center weighting.',
    lookingFor: 'Left-right intensity change',
    derivativeAnalogy: '∂I/∂x (Horizontal slope without smoothing)',
    matrix: [
      [-1,  0,  1],
      [-1,  0,  1],
      [-1,  0,  1]
    ],
    mathStr: '\\begin{bmatrix} -1 & 0 & 1 \\\\ -1 & 0 & 1 \\\\ -1 & 0 & 1 \\end{bmatrix}'
  },
  prewittY: {
    name: 'Prewitt Y (Horizontal Edge)',
    category: 'Edge',
    description: 'Calculates the vertical gradient (horizontal edges) across a 3x3 area.',
    lookingFor: 'Up-down intensity change',
    derivativeAnalogy: '∂I/∂y (Vertical slope without smoothing)',
    matrix: [
      [-1, -1, -1],
      [ 0,  0,  0],
      [ 1,  1,  1]
    ],
    mathStr: '\\begin{bmatrix} -1 & -1 & -1 \\\\ 0 & 0 & 0 \\\\ 1 & 1 & 1 \\end{bmatrix}'
  },
  laplacian: {
    name: 'Laplacian',
    category: 'Edge',
    description: 'Calculates the 2nd derivative to find all edges and their locations. It looks for rapid changes in changes of brightness.',
    lookingFor: 'Omnidirectional point/edge detection',
    derivativeAnalogy: '∇²I = ∂²I/∂x² + ∂²I/∂y² (Sum of 2nd derivatives)',
    matrix: [
      [ 0,  1,  0],
      [ 1, -4,  1],
      [ 0,  1,  0]
    ],
    mathStr: '\\begin{bmatrix} 0 & 1 & 0 \\\\ 1 & -4 & 1 \\\\ 0 & 1 & 0 \\end{bmatrix}'
  },
  sharpen: {
    name: 'Sharpen',
    category: 'Sharpen',
    description: 'Enhances edges by subtracting surrounding pixels from the center pixel.',
    lookingFor: 'High frequency details',
    derivativeAnalogy: 'I - ∇²I (Original Image - Laplacian)',
    matrix: [
      [ 0, -1,  0],
      [-1,  5, -1],
      [ 0, -1,  0]
    ],
    mathStr: '\\begin{bmatrix} 0 & -1 & 0 \\\\ -1 & 5 & -1 \\\\ 0 & -1 & 0 \\end{bmatrix}'
  },
  emboss: {
    name: 'Emboss',
    category: 'Edge',
    description: 'Creates a 3D shadow effect by taking directional differences diagonally.',
    lookingFor: 'Diagonal intensity change (top-left to bottom-right)',
    derivativeAnalogy: 'Directional derivative with an intensity offset',
    matrix: [
      [-2, -1,  0],
      [-1,  1,  1],
      [ 0,  1,  2]
    ],
    offset: 128,
    mathStr: '\\begin{bmatrix} -2 & -1 & 0 \\\\ -1 & 1 & 1 \\\\ 0 & 1 & 2 \\end{bmatrix}'
  },
  identity: {
    name: 'Identity',
    category: 'Custom',
    description: 'Leaves the image unchanged.',
    lookingFor: 'Nothing (Pass-through)',
    derivativeAnalogy: 'f(I) = I',
    matrix: [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0]
    ]
  }
};
