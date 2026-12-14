export type SortAlgorithm = 'quick' | 'merge' | 'heap' | 'bubble';

export interface SortStep {
  array: number[];
  comparing: number[];
  swapping: number[];
  sorted: number[];
}

export function generateSortSteps(input: number[], algo: SortAlgorithm): SortStep[] {
  const arr = [...input];
  const steps: SortStep[] = [];
  const sortedSet = new Set<number>();

  const pushStep = (comparing: number[] = [], swapping: number[] = []) => {
    steps.push({
      array: [...arr],
      comparing,
      swapping,
      sorted: Array.from(sortedSet),
    });
  };

  if (algo === 'bubble') {
    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < arr.length - i - 1; j++) {
        pushStep([j, j + 1]);
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          pushStep([], [j, j + 1]);
        }
      }
      sortedSet.add(arr.length - 1 - i);
    }
  } else if (algo === 'quick') {
    const quick = (lo: number, hi: number) => {
      if (lo > hi) return;
      if (lo === hi) {
        sortedSet.add(lo);
        pushStep();
        return;
      }
      const pivot = arr[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        pushStep([j, hi]);
        if (arr[j] < pivot) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
          pushStep([], [i, j]);
          i++;
        }
      }
      [arr[i], arr[hi]] = [arr[hi], arr[i]];
      sortedSet.add(i);
      pushStep([], [i, hi]);
      quick(lo, i - 1);
      quick(i + 1, hi);
    };
    quick(0, arr.length - 1);
  } else if (algo === 'merge') {
    const mergeSort = (l: number, r: number) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      mergeSort(l, m);
      mergeSort(m + 1, r);

      const left = arr.slice(l, m + 1);
      const right = arr.slice(m + 1, r + 1);
      let i = 0,
        j = 0,
        k = l;
      while (i < left.length && j < right.length) {
        pushStep([l + i, m + 1 + j]);
        if (left[i] <= right[j]) {
          arr[k] = left[i++];
        } else {
          arr[k] = right[j++];
        }
        pushStep([], [k]);
        k++;
      }
      while (i < left.length) {
        arr[k] = left[i++];
        pushStep([], [k]);
        k++;
      }
      while (j < right.length) {
        arr[k] = right[j++];
        pushStep([], [k]);
        k++;
      }
    };
    mergeSort(0, arr.length - 1);
    for (let idx = 0; idx < arr.length; idx++) sortedSet.add(idx);
    pushStep();
  } else if (algo === 'heap') {
    const heapify = (n: number, i: number) => {
      let largest = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n) {
        pushStep([l, largest]);
        if (arr[l] > arr[largest]) largest = l;
      }
      if (r < n) {
        pushStep([r, largest]);
        if (arr[r] > arr[largest]) largest = r;
      }
      if (largest !== i) {
        [arr[i], arr[largest]] = [arr[largest], arr[i]];
        pushStep([], [i, largest]);
        heapify(n, largest);
      }
    };
    for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i--) {
      heapify(arr.length, i);
    }
    for (let i = arr.length - 1; i > 0; i--) {
      [arr[0], arr[i]] = [arr[i], arr[0]];
      sortedSet.add(i);
      pushStep([], [0, i]);
      heapify(i, 0);
    }
    sortedSet.add(0);
    pushStep();
  }

  return steps;
}
