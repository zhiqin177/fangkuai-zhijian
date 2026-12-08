// ============================================================================
// 三视图数学求解与推演引擎 (R001 - R020)
// 纯 JavaScript + BigInt 精确大整数计数，支持 1..5 尺寸、六方向任选三、三态输入 (null/0/1)
// ============================================================================

export const ALL_DIRS = ['front', 'back', 'left', 'right', 'top', 'bottom'];
export const DIR_LABELS = {
  front: '正视',
  back: '后视',
  left: '左视',
  right: '右视',
  top: '俯视',
  bottom: '仰视'
};

// 标准六方向投影映射（与需求/交接文档第 7 节完全一致：正=x×y，后=(N-1-x)×y，左=(N-1-z)×y，右=z×y，俯=x×z，仰=x×(N-1-z)）
export function voxelToViewUV(dir, x, y, z, N) {
  switch (dir) {
    case 'front':  return [x, y];
    case 'back':   return [N - 1 - x, y];
    case 'left':   return [N - 1 - z, y];
    case 'right':  return [z, y];
    case 'top':    return [x, z];
    case 'bottom': return [x, N - 1 - z];
    default: throw new Error(`Unknown dir: ${dir}`);
  }
}

export function viewUVToRay(dir, u, v, N) {
  const ray = [];
  for (let t = 0; t < N; t++) {
    switch (dir) {
      case 'front':  ray.push([u, v, t]); break;
      case 'back':   ray.push([N - 1 - u, v, t]); break;
      case 'left':   ray.push([t, v, N - 1 - u]); break;
      case 'right':  ray.push([t, v, u]); break;
      case 'top':    ray.push([u, t, v]); break;
      case 'bottom': ray.push([u, t, N - 1 - v]); break;
    }
  }
  return ray;
}

export function projectVoxelsToView(voxels, dir, N) {
  const view = Array.from({ length: N }, () => Array(N).fill(false));
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++)
      for (let z = 0; z < N; z++) {
        if (!voxels[x][y][z]) continue;
        const [u, v] = voxelToViewUV(dir, x, y, z, N);
        view[u][v] = true;
      }
  return view;
}

export function heightsToVoxels(H, N) {
  const voxels = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => Array(N).fill(false))
  );
  for (let x = 0; x < N; x++)
    for (let z = 0; z < N; z++)
      for (let y = 0; y < H[x][z]; y++) voxels[x][y][z] = true;
  return voxels;
}

export function checkVoxelsMatchViews(voxels, selectedDirs, views, N) {
  for (const dir of selectedDirs) {
    const proj = projectVoxelsToView(voxels, dir, N);
    const target = views[dir];
    for (let u = 0; u < N; u++)
      for (let v = 0; v < N; v++)
        if (proj[u][v] !== (target[u][v] === 1 || target[u][v] === true)) return false;
  }
  return true;
}

function polyMul(a, b, maxDeg) {
  const len = Math.min(a.length + b.length - 1, maxDeg + 1);
  const res = new Array(len).fill(0n);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === 0n) continue;
    const limit = Math.min(b.length, len - i);
    for (let j = 0; j < limit; j++) res[i + j] += a[i] * b[j];
  }
  return res;
}

function polyAdd(a, b, sign = 1n) {
  const len = Math.max(a.length, b.length);
  const res = new Array(len).fill(0n);
  for (let i = 0; i < len; i++) {
    res[i] = (i < a.length ? a[i] : 0n) + sign * (i < b.length ? b[i] : 0n);
  }
  return res;
}

// ============================================================================
// 三态约束提取 (null = 未输入不限制, 0 = 留空禁止, 1 = 已填必填)
// ============================================================================
export function extractGravityConstraints(selectedDirs, views, N, extraMaxH = null, extraMinH = null) {
  const maxH = Array.from({ length: N }, () => Array(N).fill(N));
  const minH = Array.from({ length: N }, () => Array(N).fill(0));
  const rowReq = Array(N).fill(0);
  const colReq = Array(N).fill(0);
  const conflicts = [];

  const allowed = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => Array(N).fill(true))
  );
  for (const dir of selectedDirs) {
    const grid = views[dir];
    for (let x = 0; x < N; x++)
      for (let y = 0; y < N; y++)
        for (let z = 0; z < N; z++) {
          const [u, v] = voxelToViewUV(dir, x, y, z, N);
          const val = grid[u][v];
          if (val === 0 || val === false) allowed[x][y][z] = false;
        }
  }

  for (let x = 0; x < N; x++) {
    for (let z = 0; z < N; z++) {
      let h = 0;
      while (h < N && allowed[x][h][z]) h++;
      maxH[x][z] = extraMaxH ? Math.min(h, extraMaxH[x][z]) : h;
      if (extraMinH) minH[x][z] = Math.max(minH[x][z], extraMinH[x][z]);
    }
  }

  for (const dir of selectedDirs) {
    const grid = views[dir];
    for (let u = 0; u < N; u++) {
      for (let v = 0; v < N; v++) {
        const val = grid[u][v];
        if (val !== 1 && val !== true) continue;
        if (dir === 'top') {
          minH[u][v] = Math.max(minH[u][v], 1);
          if (maxH[u][v] < 1) conflicts.push({ dir, u, v, layerY: 0, reason: '俯视图该列与其他视图冲突' });
        } else if (dir === 'bottom') {
          const z = N - 1 - v;
          minH[u][z] = Math.max(minH[u][z], 1);
          if (maxH[u][z] < 1) conflicts.push({ dir, u, v, layerY: 0, reason: '仰视图该列与其他视图冲突' });
        } else if (dir === 'front' || dir === 'back') {
          const x = dir === 'front' ? u : N - 1 - u;
          const needH = v + 1;
          colReq[x] = Math.max(colReq[x], needH);
          let ok = false;
          for (let z = 0; z < N; z++) if (maxH[x][z] >= needH) { ok = true; break; }
          if (!ok) conflicts.push({ dir, u, v, layerY: v, reason: `${DIR_LABELS[dir]}第 ${needH} 层受其他视图或支撑限制无法到达` });
        } else if (dir === 'left' || dir === 'right') {
          const z = dir === 'left' ? N - 1 - u : u;
          const needH = v + 1;
          rowReq[z] = Math.max(rowReq[z], needH);
          let ok = false;
          for (let x = 0; x < N; x++) if (maxH[x][z] >= needH) { ok = true; break; }
          if (!ok) conflicts.push({ dir, u, v, layerY: v, reason: `${DIR_LABELS[dir]}第 ${needH} 层受其他视图或支撑限制无法到达` });
        }
      }
    }
  }

  for (let x = 0; x < N; x++)
    for (let z = 0; z < N; z++)
      if (minH[x][z] > maxH[x][z]) {
        const hasTop = selectedDirs.includes('top');
        conflicts.push({ dir: hasTop ? 'top' : 'bottom', u: x, v: hasTop ? z : N - 1 - z, layerY: 0, reason: `列 (${x + 1},${z + 1}) 高度约束矛盾` });
      }

  return { maxH, minH, rowReq, colReq, conflicts, solvable: conflicts.length === 0 };
}

export function countGravitySolutions(constraints, N) {
  const { maxH, minH, rowReq, colReq, solvable } = constraints;
  const maxBlocks = N * N * N;
  if (!solvable) return { counts: new Array(maxBlocks + 1).fill(0n), total: 0n };

  const activeRows = [];
  for (let z = 0; z < N; z++) if (rowReq[z] > 0) activeRows.push(z);
  const numRows = activeRows.length;
  let totalPoly = new Array(maxBlocks + 1).fill(0n);

  const maskLimit = 1 << numRows;
  for (let mask = 0; mask < maskLimit; mask++) {
    let bits = 0;
    const rowCap = Array(N).fill(N);
    for (let i = 0; i < numRows; i++) {
      if (mask & (1 << i)) { bits++; rowCap[activeRows[i]] = rowReq[activeRows[i]] - 1; }
    }

    let maskPoly = [1n];
    let impossible = false;
    for (let x = 0; x < N; x++) {
      let colAll = [1n];
      let colFail = colReq[x] > 0 ? [1n] : null;
      for (let z = 0; z < N; z++) {
        const lo = minH[x][z];
        const hi = Math.min(maxH[x][z], rowCap[z]);
        if (lo > hi) { impossible = true; break; }
        const cellPoly = new Array(hi + 1).fill(0n);
        for (let h = lo; h <= hi; h++) cellPoly[h] = 1n;
        colAll = polyMul(colAll, cellPoly, maxBlocks);

        if (colFail) {
          const hiFail = Math.min(hi, colReq[x] - 1);
          if (lo > hiFail) colFail = null;
          else {
            const failPoly = new Array(hiFail + 1).fill(0n);
            for (let h = lo; h <= hiFail; h++) failPoly[h] = 1n;
            colFail = polyMul(colFail, failPoly, maxBlocks);
          }
        }
      }
      if (impossible) break;
      maskPoly = polyMul(maskPoly, colFail ? polyAdd(colAll, colFail, -1n) : colAll, maxBlocks);
    }
    if (!impossible) totalPoly = polyAdd(totalPoly, maskPoly, bits % 2 === 0 ? 1n : -1n);
  }

  let total = 0n;
  for (let k = 0; k <= maxBlocks; k++) {
    if (k >= totalPoly.length) totalPoly.push(0n);
    total += totalPoly[k];
  }
  return { counts: totalPoly, total };
}

export function voxelProximityCost(x, y, z, selectedDirs, N) {
  let dist = 0;
  for (const dir of selectedDirs) {
    if (dir === 'front') dist += z;
    else if (dir === 'back') dist += (N - 1 - z);
    else if (dir === 'left') dist += x;
    else if (dir === 'right') dist += (N - 1 - x);
    else if (dir === 'top') dist += y;
    else if (dir === 'bottom') dist += (N - 1 - y);
  }
  return dist;
}

export function heightsProximityCost(H, selectedDirs, N) {
  let cost = 0;
  for (let x = 0; x < N; x++)
    for (let z = 0; z < N; z++)
      for (let y = 0; y < H[x][z]; y++) cost += voxelProximityCost(x, y, z, selectedDirs, N);
  return cost;
}

function compareVoxelOrder(a, b) {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i].y !== b[i].y) return a[i].y - b[i].y;
    if (a[i].z !== b[i].z) return b[i].z - a[i].z;
    if (a[i].x !== b[i].x) return a[i].x - b[i].x;
  }
  return a.length - b.length;
}

function heightsToSortedVoxels(H, N) {
  const list = [];
  for (let y = 0; y < N; y++)
    for (let z = N - 1; z >= 0; z--)
      for (let x = 0; x < N; x++)
        if (H[x][z] > y) list.push({ x, y, z });
  return list;
}

export function findBestGravityModel(constraints, selectedDirs, N, fixedN = null) {
  const { maxH, minH, rowReq, colReq, solvable } = constraints;
  if (!solvable) return null;

  if (fixedN !== null) {
    const { counts } = countGravitySolutions(constraints, N);
    if (fixedN < 0 || fixedN >= counts.length || counts[fixedN] === 0n) return null;
  }

  if (fixedN === null) {
    const H = Array.from({ length: N }, (_, x) => Array.from({ length: N }, (__, z) => minH[x][z]));
    const needRow = rowReq.slice(), needCol = colReq.slice();
    for (let x = 0; x < N; x++)
      for (let z = 0; z < N; z++) {
        if (H[x][z] >= needRow[z]) needRow[z] = 0;
        if (H[x][z] >= needCol[x]) needCol[x] = 0;
      }

    let bestH = null, bestBlocks = Infinity, bestProx = Infinity, bestVoxels = null;
    const baseBlocks = H.flat().reduce((a, b) => a + b, 0);

    function solveMin(curH, rNeed, cNeed, curBlocks) {
      if (curBlocks > bestBlocks) return;
      let maxNeed = 0, kind = null, idx = -1;
      for (let z = 0; z < N; z++) if (rNeed[z] > maxNeed) { maxNeed = rNeed[z]; kind = 'row'; idx = z; }
      for (let x = 0; x < N; x++) if (cNeed[x] > maxNeed) { maxNeed = cNeed[x]; kind = 'col'; idx = x; }

      if (maxNeed === 0) {
        const prox = heightsProximityCost(curH, selectedDirs, N);
        const vox = heightsToSortedVoxels(curH, N);
        if (
          curBlocks < bestBlocks ||
          (curBlocks === bestBlocks && prox < bestProx) ||
          (curBlocks === bestBlocks && prox === bestProx && compareVoxelOrder(vox, bestVoxels) < 0)
        ) {
          bestBlocks = curBlocks; bestProx = prox; bestVoxels = vox;
          bestH = curH.map((row) => row.slice());
        }
        return;
      }

      let lb = curBlocks;
      for (let h = 1; h <= N; h++) {
        let rc = 0, cc = 0;
        for (let z = 0; z < N; z++) if (rNeed[z] === h) rc++;
        for (let x = 0; x < N; x++) if (cNeed[x] === h) cc++;
        lb += Math.max(rc, cc) * Math.max(0, h - 1);
      }
      if (lb > bestBlocks) return;

      if (kind === 'row') {
        const z = idx, cands = [];
        for (let x = 0; x < N; x++) if (maxH[x][z] >= maxNeed) {
          const matchesCol = cNeed[x] === maxNeed ? 0 : (cNeed[x] > 0 && cNeed[x] <= maxNeed ? 1 : 2);
          cands.push({ x, matchesCol, add: maxNeed - curH[x][z], prox: voxelProximityCost(x, 0, z, selectedDirs, N) });
        }
        cands.sort((a, b) => a.matchesCol - b.matchesCol || a.add - b.add || a.prox - b.prox || a.x - b.x);
        for (const { x } of cands) {
          const prevH = curH[x][z], prevR = rNeed[z], prevC = cNeed[x];
          curH[x][z] = Math.max(prevH, maxNeed); rNeed[z] = 0;
          if (curH[x][z] >= cNeed[x]) cNeed[x] = 0;
          solveMin(curH, rNeed, cNeed, curBlocks + Math.max(0, maxNeed - prevH));
          curH[x][z] = prevH; rNeed[z] = prevR; cNeed[x] = prevC;
        }
      } else {
        const x = idx, cands = [];
        for (let z = 0; z < N; z++) if (maxH[x][z] >= maxNeed) {
          const matchesRow = rNeed[z] === maxNeed ? 0 : (rNeed[z] > 0 && rNeed[z] <= maxNeed ? 1 : 2);
          cands.push({ z, matchesRow, add: maxNeed - curH[x][z], prox: voxelProximityCost(x, 0, z, selectedDirs, N) });
        }
        cands.sort((a, b) => a.matchesRow - b.matchesRow || a.add - b.add || a.prox - b.prox || b.z - a.z);
        for (const { z } of cands) {
          const prevH = curH[x][z], prevR = rNeed[z], prevC = cNeed[x];
          curH[x][z] = Math.max(prevH, maxNeed); cNeed[x] = 0;
          if (curH[x][z] >= rNeed[z]) rNeed[z] = 0;
          solveMin(curH, rNeed, cNeed, curBlocks + Math.max(0, maxNeed - prevH));
          curH[x][z] = prevH; rNeed[z] = prevR; cNeed[x] = prevC;
        }
      }
    }
    solveMin(H, needRow, needCol, baseBlocks);
    return bestH;
  }

  const minM = findBestGravityModel(constraints, selectedDirs, N, null);
  if (minM) {
    const minSum = minM.flat().reduce((a, b) => a + b, 0);
    if (minSum <= fixedN) {
      const H = minM.map((r) => r.slice());
      const growth = buildGrowthPath(H, maxH, N);
      for (let i = 0; i < fixedN - minSum && i < growth.length; i++) H[growth[i].x][growth[i].z]++;
      return H;
    }
  }
  return findNthGravityModelForK(constraints, N, fixedN, 0n);
}

export function findNthGravityModelForK(constraints, N, targetK, rankBigInt) {
  const { maxH, minH, rowReq, colReq, solvable } = constraints;
  if (!solvable) return null;
  const curMin = minH.map((r) => r.slice()), curMax = maxH.map((r) => r.slice());
  let remRank = BigInt(rankBigInt);

  for (let z = N - 1; z >= 0; z--) {
    for (let x = 0; x < N; x++) {
      const lo = curMin[x][z], hi = curMax[x][z];
      let chosen = -1;
      for (let h = lo; h <= hi; h++) {
        curMin[x][z] = h; curMax[x][z] = h;
        const { counts } = countGravitySolutions({ maxH: curMax, minH: curMin, rowReq, colReq, solvable: true }, N);
        const cnt = targetK < counts.length ? counts[targetK] : 0n;
        if (remRank < cnt) { chosen = h; break; }
        remRank -= cnt;
      }
      if (chosen === -1) return null;
      curMin[x][z] = chosen; curMax[x][z] = chosen;
    }
  }
  return curMin;
}

export function buildGrowthPath(minHModel, maxH, N) {
  const steps = [];
  for (let y = 0; y < N; y++)
    for (let z = N - 1; z >= 0; z--)
      for (let x = 0; x < N; x++)
        if (y >= minHModel[x][z] && y < maxH[x][z]) steps.push({ x, y, z });
  return steps;
}

export function heightsKey(H) { return H.map((r) => r.join(',')).join('|'); }

export function computeGravityExistence(constraints, N, fixedN = null) {
  const must = Array.from({ length: N }, () => Array.from({ length: N }, () => Array(N).fill(false)));
  const possible = Array.from({ length: N }, () => Array.from({ length: N }, () => Array(N).fill(false)));
  if (!constraints.solvable) return { must, possible };

  const { maxH, minH, rowReq, colReq } = constraints;
  for (let x = 0; x < N; x++) {
    for (let z = 0; z < N; z++) {
      for (let y = 0; y < maxH[x][z]; y++) {
        if (fixedN === null) {
          possible[x][y][z] = true;
          const testMax = maxH.map((r) => r.slice());
          testMax[x][z] = Math.min(testMax[x][z], y);
          let stillOk = minH[x][z] <= testMax[x][z];
          if (stillOk && rowReq[z] > 0) {
            stillOk = false;
            for (let xx = 0; xx < N; xx++) if (testMax[xx][z] >= rowReq[z]) { stillOk = true; break; }
          }
          if (stillOk && colReq[x] > 0) {
            stillOk = false;
            for (let zz = 0; zz < N; zz++) if (testMax[x][zz] >= colReq[x]) { stillOk = true; break; }
          }
          if (!stillOk) must[x][y][z] = true;
        } else {
          const incMin = minH.map((r) => r.slice()); incMin[x][z] = Math.max(incMin[x][z], y + 1);
          const incRes = countGravitySolutions({ maxH, minH: incMin, rowReq, colReq, solvable: true }, N);
          const hasWith = fixedN < incRes.counts.length && incRes.counts[fixedN] > 0n;
          possible[x][y][z] = hasWith;
          if (hasWith) {
            const excMax = maxH.map((r) => r.slice()); excMax[x][z] = Math.min(excMax[x][z], y);
            const excRes = countGravitySolutions({ maxH: excMax, minH, rowReq, colReq, solvable: true }, N);
            if (!(fixedN < excRes.counts.length && excRes.counts[fixedN] > 0n)) must[x][y][z] = true;
          }
        }
      }
    }
  }
  return { must, possible };
}

export function stepManualAddOne(curH, maxH, N) {
  for (let y = 0; y < N; y++)
    for (let z = N - 1; z >= 0; z--)
      for (let x = 0; x < N; x++)
        if (curH[x][z] === y && maxH[x][z] > y) {
          const next = curH.map((r) => r.slice()); next[x][z]++;
          return { H: next, changed: { x, y, z } };
        }
  return null;
}

export function stepManualRemoveOne(curH, constraints, N) {
  const { minH, rowReq, colReq } = constraints;
  for (let y = N - 1; y >= 0; y--) {
    for (let z = 0; z < N; z++) {
      for (let x = N - 1; x >= 0; x--) {
        if (curH[x][z] !== y + 1) continue;
        const newH = y;
        if (newH < minH[x][z]) continue;
        let rowOk = rowReq[z] === 0;
        if (!rowOk) for (let xx = 0; xx < N; xx++) if ((xx === x ? newH : curH[xx][z]) >= rowReq[z]) { rowOk = true; break; }
        if (!rowOk) continue;
        let colOk = colReq[x] === 0;
        if (!colOk) for (let zz = 0; zz < N; zz++) if ((zz === z ? newH : curH[x][zz]) >= colReq[x]) { colOk = true; break; }
        if (!colOk) continue;
        const next = curH.map((r) => r.slice()); next[x][z] = newH;
        return { H: next, changed: { x, y, z } };
      }
    }
  }
  return null;
}

export function voxelsKey(voxels, N) {
  const keys = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++)
    if (voxels[x][y][z]) keys.push((x * N + y) * N + z);
  return keys.join(',');
}

export function solveFloatingMode(selectedDirs, views, N, timeBudgetMs = 450, hardFixedN = null, excludeSet = null) {
  const allowed = Array.from({ length: N }, () => Array.from({ length: N }, () => Array(N).fill(true)));
  let totalAllowed = 0;
  for (const dir of selectedDirs) {
    const g = views[dir];
    for (let x = 0; x < N; x++)
      for (let y = 0; y < N; y++)
        for (let z = 0; z < N; z++) {
          const [u, v] = voxelToViewUV(dir, x, y, z, N);
          if (g[u][v] === 0 || g[u][v] === false) allowed[x][y][z] = false;
        }
  }
  const allowedList = [];
  for (let y = 0; y < N; y++)
    for (let z = N - 1; z >= 0; z--)
      for (let x = 0; x < N; x++)
        if (allowed[x][y][z]) { totalAllowed++; allowedList.push([x, y, z]); }

  const reqs = [], conflicts = [];
  for (const dir of selectedDirs) {
    const g = views[dir];
    for (let u = 0; u < N; u++) {
      for (let v = 0; v < N; v++) {
        if (g[u][v] !== 1 && g[u][v] !== true) continue;
        const cands = viewUVToRay(dir, u, v, N).filter(([x, y, z]) => allowed[x][y][z]);
        if (cands.length === 0) conflicts.push({ dir, u, v, layerY: (dir === 'top' || dir === 'bottom') ? 0 : v, reason: `${DIR_LABELS[dir]}该格无合法候选位置` });
        else reqs.push({ dir, u, v, cands });
      }
    }
  }
  if (conflicts.length > 0) return { solvable: false, conflicts, voxels: null, timedOut: false, provenOptimal: true };

  const startTime = Date.now();
  let timedOut = false;
  const voxelKey = (x, y, z) => (x * N + y) * N + z;
  const reqCov = reqs.map((r) => r.cands.map(([x, y, z]) => ({ x, y, z, key: voxelKey(x, y, z), prox: voxelProximityCost(x, y, z, selectedDirs, N) })));
  const voxelToReqs = new Map();
  reqCov.forEach((cands, ri) => cands.forEach((c) => {
    if (!voxelToReqs.has(c.key)) voxelToReqs.set(c.key, []);
    voxelToReqs.get(c.key).push(ri);
  }));

  const covered = new Int32Array(reqs.length);
  const chosen = [];
  let bestChosen = [], bestCount = Infinity, bestProx = Infinity;

  // 单位传播预处理：所有唯一候选射线的必选体素先直接锁定，大幅缩减 5×5×5 挑空分支树
  const forcedKeySet = new Set();
  let initProx = 0;
  for (let ri = 0; ri < reqs.length; ri++) {
    if (reqCov[ri].length === 1) {
      const c = reqCov[ri][0];
      if (!forcedKeySet.has(c.key)) {
        forcedKeySet.add(c.key);
        chosen.push(c.key);
        initProx += c.prox;
        for (const rj of voxelToReqs.get(c.key)) covered[rj]++;
      }
    }
  }

  {
    const gCov = new Uint8Array(reqs.length), gChosen = [];
    let rem = reqs.length;
    while (rem > 0) {
      let bestK = null, bestGain = -1, bestP = Infinity;
      for (const [k, rList] of voxelToReqs.entries()) {
        let gain = 0; for (const ri of rList) if (!gCov[ri]) gain++;
        if (gain === 0) continue;
        const p = voxelProximityCost(Math.floor(k / (N * N)), Math.floor((k / N) % N), k % N, selectedDirs, N);
        if (gain > bestGain || (gain === bestGain && p < bestP)) { bestGain = gain; bestK = k; bestP = p; }
      }
      gChosen.push(bestK);
      for (const ri of voxelToReqs.get(bestK)) if (!gCov[ri]) { gCov[ri] = 1; rem--; }
    }
    const gKey = gChosen.slice().sort((a, b) => a - b).join(',');
    if (!excludeSet || !excludeSet.has(gKey)) {
      bestChosen = gChosen; bestCount = gChosen.length;
      bestProx = gChosen.reduce((acc, k) => acc + voxelProximityCost(Math.floor(k / (N * N)), Math.floor((k / N) % N), k % N, selectedDirs, N), 0);
    } else if (hardFixedN !== null) {
      bestCount = hardFixedN;
    }
  }

  let nodes = 0;
  function dfs(curProx) {
    if (++nodes % 400 === 0 && Date.now() - startTime > timeBudgetMs) { timedOut = true; return; }
    if (timedOut || chosen.length > bestCount) return;
    let pickRi = -1, minLen = Infinity, uncovCount = 0;
    for (let ri = 0; ri < reqs.length; ri++) {
      if (covered[ri] === 0) {
        uncovCount++;
        if (reqCov[ri].length < minLen) { minLen = reqCov[ri].length; pickRi = ri; }
      }
    }
    if (pickRi === -1) {
      if (excludeSet && excludeSet.has(chosen.slice().sort((a, b) => a - b).join(','))) return;
      if (chosen.length < bestCount || (chosen.length === bestCount && curProx < bestProx)) {
        bestCount = chosen.length; bestProx = curProx; bestChosen = chosen.slice();
      }
      return;
    }
    if (chosen.length + Math.ceil(uncovCount / selectedDirs.length) > bestCount) return;
    const cands = reqCov[pickRi].slice().sort((a, b) => a.prox - b.prox || a.y - b.y || b.z - a.z || a.x - b.x);
    for (const c of cands) {
      const rList = voxelToReqs.get(c.key);
      for (const ri of rList) covered[ri]++;
      chosen.push(c.key);
      dfs(curProx + c.prox);
      chosen.pop();
      for (const ri of rList) covered[ri]--;
      if (timedOut) return;
    }
  }
  dfs(initProx);

  if (bestChosen.length === 0 && reqs.length > 0) {
    return { solvable: false, voxels: null, timedOut, provenOptimal: !timedOut, conflicts: [] };
  }
  // R012: 若原题带硬性固定块数 hardFixedN，校验 [minCount, totalAllowed] 范围并补足到 hardFixedN
  if (hardFixedN !== null) {
    if (hardFixedN > totalAllowed || (!timedOut && hardFixedN < bestCount)) {
      return {
        solvable: false,
        conflicts: [{ dir: selectedDirs[0], u: 0, v: 0, layerY: 0, isGlobalCount: true, reason: `挑空模式下也无法用恰好 ${hardFixedN} 块满足当前三视图` }],
        voxels: null, timedOut: false, provenOptimal: true
      };
    }
    if (hardFixedN > bestCount) {
      const chosenSet = new Set(bestChosen);
      const padded = bestChosen.slice();
      for (const [x, y, z] of allowedList) {
        if (padded.length >= hardFixedN) break;
        const k = voxelKey(x, y, z);
        if (!chosenSet.has(k)) { chosenSet.add(k); padded.push(k); }
      }
      bestChosen = padded;
      bestCount = padded.length;
    }
  }

  // R001 存在性证明：无硬性固定 N 时，并集 U 合法故 req.cands.length===1 即完备必然性；有硬性固定 N 且等于 totalAllowed 时全部允许块皆必然
  const must = Array.from({ length: N }, () => Array.from({ length: N }, () => Array(N).fill(false)));
  const possible = allowed.map((p) => p.map((r) => r.slice()));
  if (hardFixedN !== null && hardFixedN === totalAllowed) {
    for (const [x, y, z] of allowedList) must[x][y][z] = true;
  } else {
    for (const req of reqs) if (req.cands.length === 1) { const [x, y, z] = req.cands[0]; must[x][y][z] = true; }
  }

  const voxels = Array.from({ length: N }, () => Array.from({ length: N }, () => Array(N).fill(false)));
  for (const k of bestChosen) voxels[Math.floor(k / (N * N))][Math.floor((k / N) % N)][k % N] = true;
  return { solvable: true, conflicts: [], voxels, count: bestCount, must, possible, timedOut, provenOptimal: !timedOut };
}

// ============================================================================
// R006 / R008 / R010 / R011 三态实时联动推断（先输不冲突，先输限后输）
// ============================================================================
function hasAnyInput(grid, N) {
  for (let u = 0; u < N; u++) for (let v = 0; v < N; v++) if (grid[u][v] === 1 || grid[u][v] === 0) return true;
  return false;
}

function buildEffectiveViewsForTarget(selectedDirs, views3, N, allowFloating, targetDir, allowedConstrainers = null) {
  const eff = {};
  for (const d of selectedDirs) {
    const src = views3[d];
    // 若指定了先序约束视图集合 allowedConstrainers，则非先序视图保持全 null，绝不反向影响先输入的视图！
    if (allowedConstrainers && d !== targetDir && !allowedConstrainers.has(d)) {
      eff[d] = Array.from({ length: N }, () => Array(N).fill(null));
      continue;
    }
    const hasInp = hasAnyInput(src, N);
    const out = Array.from({ length: N }, (_, u) => Array.from({ length: N }, (__, v) => src[u][v]));

    if (d !== targetDir && hasInp) {
      if (!allowFloating && (d === 'front' || d === 'back' || d === 'left' || d === 'right')) {
        for (let u = 0; u < N; u++) {
          let topV = -1;
          for (let v = N - 1; v >= 0; v--) if (out[u][v] === 1) { topV = v; break; }
          for (let v = 0; v < topV; v++) if (out[u][v] === null) out[u][v] = 1;
        }
      }
      for (let u = 0; u < N; u++) for (let v = 0; v < N; v++) if (out[u][v] === null) out[u][v] = 0;
    }
    eff[d] = out;
  }
  return eff;
}

function isFeasible(selectedDirs, effViews, N, allowFloating, fixedN = null) {
  if (allowFloating) return solveFloatingMode(selectedDirs, effViews, N, 25).solvable;
  const c = extractGravityConstraints(selectedDirs, effViews, N);
  if (!c.solvable) return false;
  if (fixedN !== null) {
    const { counts } = countGravitySolutions(c, N);
    return fixedN >= 0 && fixedN < counts.length && counts[fixedN] > 0n;
  }
  return true;
}

export function inferInputHints(selectedDirs, views3, N, allowFloating = false, focusedDir = null, fixedN = null, forcedKeys = null, inputOrder = null) {
  const hints = {};
  for (const dir of selectedDirs) {
    hints[dir] = Array.from({ length: N }, () =>
      Array.from({ length: N }, () => ({ required: false, forbidden: false, optional: false, conflict: false }))
    );
  }

  const inputtedDirs = selectedDirs.filter((d) => hasAnyInput(views3[d], N));
  if (inputtedDirs.length === 0) return { hints, currentSolvable: true, conflicts: [] };

  // 建立严格先序输入队列：先输入的视图只限制后输入的视图，绝不被后输入的视图反向限制或标红！
  const order = [];
  if (Array.isArray(inputOrder)) {
    for (const d of inputOrder) if (inputtedDirs.includes(d) && !order.includes(d)) order.push(d);
  }
  for (const d of inputtedDirs) if (!order.includes(d)) order.push(d);
  const rankOf = (d) => {
    const idx = order.indexOf(d);
    return idx >= 0 ? idx : order.length;
  };
  const earlierSetFor = (dir) => {
    const r = rankOf(dir);
    const set = new Set();
    for (const d of order) if (rankOf(d) < r) set.add(d);
    return set;
  };

  // 先检查是否真的无解：
  // - 若无强填格且保持未点格(null)开放时能自动补齐成可行解，就不应提前标红冲突！
  const hasForced = forcedKeys && forcedKeys.size > 0;
  const openCheck = allowFloating
    ? solveFloatingMode(selectedDirs, views3, N, 50, fixedN)
    : extractGravityConstraints(selectedDirs, views3, N);
  const checkViews = buildEffectiveViewsForTarget(selectedDirs, views3, N, allowFloating, focusedDir);
  const closedCheck = allowFloating
    ? solveFloatingMode(selectedDirs, checkViews, N, 60, fixedN)
    : extractGravityConstraints(selectedDirs, checkViews, N);

  const trulyConflicting = !openCheck.solvable || (hasForced && !closedCheck.solvable);

  // 1) 不挑空模式下，已填格正下方的未填格始终标为必填 (+)
  if (!allowFloating) {
    for (const dir of selectedDirs) {
      if (dir !== 'front' && dir !== 'back' && dir !== 'left' && dir !== 'right') continue;
      for (let u = 0; u < N; u++) {
        let topV = -1;
        for (let v = N - 1; v >= 0; v--) if (views3[dir][u][v] === 1) { topV = v; break; }
        for (let v = 0; v < topV; v++) if (views3[dir][u][v] === null) hints[dir][u][v].required = true;
      }
    }
  }

  // 2) 若真正存在不可调和冲突（强填导致或明确 0 冲突），仅对后输入/强填视图标红，绝不把先输入视图标红
  if (trulyConflicting) {
    const activeConflicts = !openCheck.solvable ? openCheck.conflicts : closedCheck.conflicts;
    for (const c of activeConflicts) {
      const k = `${c.dir}:${c.u}:${c.v}`;
      const isForcedCell = forcedKeys && forcedKeys.has(k);
      if (hints[c.dir]?.[c.u]?.[c.v] && views3[c.dir][c.u][c.v] !== null && (isForcedCell || rankOf(c.dir) > 0)) {
        hints[c.dir][c.u][c.v].conflict = true;
      }
    }
    if (hasForced) {
      for (const k of forcedKeys) {
        const [cd, cu, cv] = k.split(':');
        const u = Number(cu), v = Number(cv);
        if (hints[cd]?.[u]?.[v] && views3[cd][u][v] === 1) hints[cd][u][v].conflict = true;
      }
    }
  }

  // 3) 对每个视图按严格先序（只受排在它前面的视图约束）推导禁填 / 必填 / 可选
  const srcForHints = hasForced ? (() => {
    const cl = {};
    for (const d of selectedDirs) {
      cl[d] = views3[d].map((col, u) => col.map((val, v) => (forcedKeys.has(`${d}:${u}:${v}`) ? null : val)));
    }
    return cl;
  })() : views3;

  for (const dir of selectedDirs) {
    const earlier = earlierSetFor(dir);
    if (earlier.size === 0) continue; // 第一张输入的视图不受后输入视图任何限制！

    const eff = buildEffectiveViewsForTarget(selectedDirs, srcForHints, N, allowFloating, dir, earlier);
    // 几何联动提示不受不可达 fixedN 干扰，先按纯几何可行性判定
    const effFixedN = (fixedN !== null && isFeasible(selectedDirs, eff, N, allowFloating, fixedN)) ? fixedN : null;
    const baseOk = isFeasible(selectedDirs, eff, N, allowFloating, effFixedN);

    // 无论前序是否暂时存在高度差，都先做跨视图唯一投影推导（确保俯/立面唯一必填格始终高亮 +）
    const cGeom = extractGravityConstraints(selectedDirs, eff, N);
    const allowedByEarlier = Array.from({ length: N }, (_, x) =>
      Array.from({ length: N }, (_, y) =>
        Array.from({ length: N }, (_, z) => {
          if (!allowFloating && y >= cGeom.maxH[x][z]) return false;
          for (const ed of earlier) {
            const [eu, ev] = voxelToViewUV(ed, x, y, z, N);
            if (eff[ed][eu][ev] === 0) return false;
          }
          return true;
        })
      )
    );
    for (const ed of earlier) {
      for (let eu = 0; eu < N; eu++) {
        for (let ev = 0; ev < N; ev++) {
          if (eff[ed][eu][ev] !== 1) continue;
          const ray = viewUVToRay(ed, eu, ev, N);
          const projSet = new Set();
          let onlyU = -1, onlyV = -1;
          for (const [x, y, z] of ray) {
            if (!allowedByEarlier[x][y][z]) continue;
            const [tu, tv] = voxelToViewUV(dir, x, y, z, N);
            const pk = `${tu},${tv}`;
            if (!projSet.has(pk)) { projSet.add(pk); onlyU = tu; onlyV = tv; }
            if (projSet.size > 1) break;
          }
          if (projSet.size === 1 && views3[dir][onlyU][onlyV] === null) {
            hints[dir][onlyU][onlyV].required = true;
          }
        }
      }
    }

    // 高平齐推导：若当前为已离开聚焦的立面视图且仅填了唯一一列，而前序立面视图有更高层，则该列对应更高层必然为必填 (+)
    if ((dir === 'front' || dir === 'back' || dir === 'left' || dir === 'right') && focusedDir !== dir) {
      let maxEarlierH = 0;
      for (const ed of earlier) {
        if (ed !== 'front' && ed !== 'back' && ed !== 'left' && ed !== 'right') continue;
        for (let eu = 0; eu < N; eu++) for (let ev = 0; ev < N; ev++) {
          if (views3[ed][eu][ev] === 1 && ev + 1 > maxEarlierH) maxEarlierH = ev + 1;
        }
      }
      const activeCols = [];
      let curDirMaxH = 0;
      for (let u = 0; u < N; u++) {
        let colH = 0;
        for (let v = 0; v < N; v++) if (views3[dir][u][v] === 1) colH = Math.max(colH, v + 1);
        if (colH > 0) { activeCols.push(u); curDirMaxH = Math.max(curDirMaxH, colH); }
      }
      if (maxEarlierH > curDirMaxH && activeCols.length === 1) {
        const uOnly = activeCols[0];
        for (let v = curDirMaxH; v < maxEarlierH; v++) {
          if (views3[dir][uOnly][v] === null) hints[dir][uOnly][v].required = true;
        }
      }
    }

    for (let u = 0; u < N; u++) {
      for (let v = 0; v < N; v++) {
        if (views3[dir][u][v] !== null) continue;
        if (hints[dir][u][v].required) continue;

        if (baseOk) {
          eff[dir][u][v] = 1;
          const canFill = isFeasible(selectedDirs, eff, N, allowFloating, effFixedN);
          eff[dir][u][v] = 0;
          const canEmpty = isFeasible(selectedDirs, eff, N, allowFloating, effFixedN);
          eff[dir][u][v] = null;

          if (!canFill && canEmpty) hints[dir][u][v].forbidden = true;
          else if (canFill && !canEmpty && !trulyConflicting) hints[dir][u][v].required = true;
          else if (canFill && canEmpty && !trulyConflicting) hints[dir][u][v].optional = true;
        } else {
          // 前序存在局部高度差时，仍保留射线零候选的禁填锁
          const ray = viewUVToRay(dir, u, v, N);
          const hasAllowed = ray.some(([x, y, z]) => allowedByEarlier[x][y][z]);
          if (!hasAllowed) hints[dir][u][v].forbidden = true;
        }
      }
    }
  }

  return { hints, currentSolvable: !trulyConflicting, conflicts: trulyConflicting ? closedCheck.conflicts : [] };
}

export function finalizeViewsForSolve(selectedDirs, views3, N, allowFloating, fixedN = null, forcedKeys = null, inputOrder = null) {
  const snap = {};
  for (const d of selectedDirs) {
    snap[d] = views3[d].map((col) => col.slice(0, N));
  }
  const autoFilled = [];
  const autoSet = new Set();
  const markAuto = (d, u, v) => {
    const k = `${d}:${u}:${v}`;
    if (!autoSet.has(k)) { autoSet.add(k); autoFilled.push({ dir: d, u, v }); }
  };

  // 1) 不挑空模式下，立面已填格正下方的未填格 (null) 必然需要支撑，先无条件补齐
  if (!allowFloating) {
    for (const d of selectedDirs) {
      if (d !== 'front' && d !== 'back' && d !== 'left' && d !== 'right') continue;
      for (let u = 0; u < N; u++) {
        let topV = -1;
        for (let v = N - 1; v >= 0; v--) if (snap[d][u][v] === 1) { topV = v; break; }
        for (let v = 0; v < topV; v++) {
          if (snap[d][u][v] === null) { snap[d][u][v] = 1; markAuto(d, u, v); }
        }
      }
    }
  }

  // 2) 迭代补齐所有由其他视图唯一确定的必填格 (required)
  for (let iter = 0; iter < 3; iter++) {
    const { hints, currentSolvable } = inferInputHints(selectedDirs, snap, N, allowFloating, null, fixedN, forcedKeys, inputOrder);
    if (!currentSolvable) break;
    let added = false;
    for (const d of selectedDirs)
      for (let u = 0; u < N; u++)
        for (let v = 0; v < N; v++)
          if (snap[d][u][v] === null && hints[d][u][v].required) {
            snap[d][u][v] = 1; markAuto(d, u, v); added = true;
          }
    if (!added) break;
  }

  // 3) 若把剩余未输入 null 直接收口为 0 后已可解，直接采用（普通未输入默认不填）
  const closedSnap = {};
  for (const d of selectedDirs) {
    closedSnap[d] = snap[d].map((col) => col.map((val) => (val === null ? 0 : val)));
  }
  if (isFeasible(selectedDirs, closedSnap, N, allowFloating, fixedN)) {
    return { snap: closedSnap, autoFilled };
  }

  // 4) 若无长按强填冲突，且保留所有用户已填 (1) 与明确留空 (0)、仅开放未点过的 null 时存在可行解，
  //    按 R015 规范优先级求最少可行模型并自动补齐缺失的投影格（不改写任何用户输入和明确留空）
  const hasForced = forcedKeys && forcedKeys.size > 0;
  if (!hasForced) {
    let modelVoxels = null;
    if (allowFloating) {
      const fRes = solveFloatingMode(selectedDirs, snap, N, 320, fixedN);
      if (fRes.solvable) modelVoxels = fRes.voxels;
    } else {
      // 优先在不新增多余立面列的前提下求解，避免自动补齐凭空造出多余列
      const c = extractGravityConstraints(selectedDirs, snap, N);
      if (c.solvable) {
        const cTight = {
          solvable: true,
          maxH: c.maxH.map((r) => r.slice()),
          minH: c.minH.map((r) => r.slice()),
          rowReq: c.rowReq.slice(),
          colReq: c.colReq.slice(),
          conflicts: []
        };
        // 若某个立面方向已输入，尝试优先把该方向未填列上限压到 0；仅当仍可解时采用紧缩约束
        for (const d of selectedDirs) {
          if ((d === 'front' || d === 'back' || d === 'left' || d === 'right') && hasAnyInput(snap[d], N)) {
            const testMaxH = cTight.maxH.map((r) => r.slice());
            for (let u = 0; u < N; u++) {
              let colHas = false;
              for (let v = 0; v < N; v++) if (snap[d][u][v] === 1) { colHas = true; break; }
              if (colHas) continue;
              for (let k = 0; k < N; k++) {
                const x = d === 'front' ? u : (d === 'back' ? N - 1 - u : k);
                const z = d === 'left' ? N - 1 - u : (d === 'right' ? u : k);
                if (cTight.minH[x][z] === 0) testMaxH[x][z] = 0;
              }
            }
            const testC = { ...cTight, maxH: testMaxH };
            if (findBestGravityModel(testC, selectedDirs, N, fixedN)) cTight.maxH = testMaxH;
          }
        }
        const bestH = findBestGravityModel(cTight, selectedDirs, N, fixedN) || findBestGravityModel(c, selectedDirs, N, fixedN);
        if (bestH) modelVoxels = heightsToVoxels(bestH, N);
      }
    }

    if (modelVoxels) {
      for (const d of selectedDirs) {
        const proj = projectVoxelsToView(modelVoxels, d, N);
        for (let u = 0; u < N; u++) {
          for (let v = 0; v < N; v++) {
            if (proj[u][v]) {
              if (snap[d][u][v] === null) markAuto(d, u, v);
              closedSnap[d][u][v] = 1;
            } else {
              closedSnap[d][u][v] = 0;
            }
          }
        }
      }
      return { snap: closedSnap, autoFilled };
    }
  }

  return { snap: closedSnap, autoFilled };
}

export function pickEmptiestCorner(voxels, N) {
  const corners = [
    { id: 'pp', sx:  1, sz:  1 },
    { id: 'pm', sx:  1, sz: -1 },
    { id: 'mp', sx: -1, sz:  1 },
    { id: 'mm', sx: -1, sz: -1 }
  ];
  const half = (N - 1) / 2;
  let best = corners[0], bestScore = Infinity;
  for (const c of corners) {
    let score = 0;
    for (let x = 0; x < N; x++)
      for (let y = 0; y < N; y++)
        for (let z = 0; z < N; z++) {
          if (!voxels[x][y][z]) continue;
          const dx = (x - half) * c.sx, dz = (z - half) * c.sz;
          score += Math.max(0, dx + half) * (1 + y * 0.25) + Math.max(0, dz + half) * (1 + y * 0.25);
        }
    if (score < bestScore - 1e-6) { bestScore = score; best = c; }
  }
  return best;
}
