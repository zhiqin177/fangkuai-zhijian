import assert from 'node:assert/strict';
import {
  extractGravityConstraints,
  countGravitySolutions,
  findBestGravityModel,
  findNthGravityModelForK,
  buildGrowthPath,
  computeGravityExistence,
  stepManualRemoveOne,
  stepManualAddOne,
  solveFloatingMode,
  heightsToVoxels,
  checkVoxelsMatchViews,
  pickEmptiestCorner
} from './solver.js';

function makeFullViews(N) {
  const full = () => Array.from({ length: N }, () => Array(N).fill(true));
  return { front: full(), back: full(), left: full(), right: full(), top: full(), bottom: full() };
}

// 1. 2x2x2 全满不挑空验收（R003 验收表：C(6)=2, C(7)=4, C(8)=1, total=7）
{
  const N = 2;
  const dirs = ['front', 'left', 'top'];
  const views = makeFullViews(N);
  const c = extractGravityConstraints(dirs, views, N);
  assert.equal(c.solvable, true);
  const { counts, total } = countGravitySolutions(c, N);
  assert.equal(counts[6], 2n);
  assert.equal(counts[7], 4n);
  assert.equal(counts[8], 1n);
  assert.equal(total, 7n);

  const minM = findBestGravityModel(c, dirs, N);
  const sumMin = minM.flat().reduce((a, b) => a + b, 0);
  assert.equal(sumMin, 6);
  const path = buildGrowthPath(minM, c.maxH, N);
  assert.equal(path.length, 2); // 6 -> 7 -> 8
  console.log('✓ 2×2×2 全满验收通过 (6:2, 7:4, 8:1, total=7)');
}

// 2. 3x3x3 全满不挑空验收（A08：total=4051）
{
  const N = 3;
  const dirs = ['front', 'left', 'top'];
  const views = makeFullViews(N);
  const c = extractGravityConstraints(dirs, views, N);
  const { counts, total } = countGravitySolutions(c, N);
  assert.equal(total, 4051n);
  const minM = findBestGravityModel(c, dirs, N);
  assert.equal(minM.flat().reduce((a, b) => a + b, 0), 15);
  console.log('✓ 3×3×3 全满验收通过 (n_min=15, total=4051)');
}

// 3. 5x5x5 全满不挑空验收（A08：45:120, 46:2400, 47:25200, 124:25, 125:1, total=14139133809982501）
{
  const N = 5;
  const dirs = ['front', 'left', 'top'];
  const views = makeFullViews(N);
  const t0 = Date.now();
  const c = extractGravityConstraints(dirs, views, N);
  const { counts, total } = countGravitySolutions(c, N);
  const dt = Date.now() - t0;
  assert.equal(counts[45], 120n);
  assert.equal(counts[46], 2400n);
  assert.equal(counts[47], 25200n);
  assert.equal(counts[124], 25n);
  assert.equal(counts[125], 1n);
  assert.equal(total, 14139133809982501n);

  // 测试 R018 按需取第 0 个与第 1 个 45 块方案
  const m0 = findNthGravityModelForK(c, N, 45, 0n);
  const m1 = findNthGravityModelForK(c, N, 45, 1n);
  assert.notDeepEqual(m0, m1);
  assert.equal(checkVoxelsMatchViews(heightsToVoxels(m0, N), dirs, views, N), true);
  assert.equal(checkVoxelsMatchViews(heightsToVoxels(m1, N), dirs, views, N), true);
  console.log(`✓ 5×5×5 全满验收通过 (total=${total}, 耗时 ${dt}ms)`);
}

// 4. R020 17 块不可直接减一块但全局最少为 15 验收
{
  const N = 3;
  const dirs = ['front', 'left', 'top'];
  const views = makeFullViews(N);
  const c = extractGravityConstraints(dirs, views, N);
  const stuck17 = [
    [3, 3, 1],
    [1, 1, 3],
    [1, 1, 3]
  ];
  assert.equal(stepManualRemoveOne(stuck17, c, N), null);

  const ok17 = [
    [3, 3, 1],
    [1, 3, 1],
    [1, 1, 3]
  ];
  const step16 = stepManualRemoveOne(ok17, c, N);
  assert.notEqual(step16, null);
  assert.equal(step16.H.flat().reduce((a, b) => a + b, 0), 16);
  const step15 = stepManualRemoveOne(step16.H, c, N);
  assert.notEqual(step15, null);
  assert.equal(step15.H.flat().reduce((a, b) => a + b, 0), 15);
  console.log('✓ R020 17 块不可直接减 vs 可减至 15 验收通过');
}

// 5. 允许挑空模式（3×3×3 全满，全局最少应为 9 块）
{
  const N = 3;
  const dirs = ['front', 'left', 'top'];
  const views = makeFullViews(N);
  const fRes = solveFloatingMode(dirs, views, N, 400);
  assert.equal(fRes.solvable, true);
  assert.equal(fRes.count, 9);
  assert.equal(checkVoxelsMatchViews(fRes.voxels, dirs, views, N), true);
  console.log('✓ 允许挑空模式 3×3×3 全满最少 9 块验收通过');
}

// 6. 无解冲突检测验收
{
  const N = 3;
  const dirs = ['front', 'left', 'top'];
  const empty = () => Array.from({ length: N }, () => Array(N).fill(false));
  const views = { front: empty(), left: empty(), top: empty() };
  views.front[0][2] = true; // 第 3 层有投影
  views.left[0][0] = true;  // 左视图只有第 1 层
  views.top[0][0] = true;
  const c = extractGravityConstraints(dirs, views, N);
  assert.equal(c.solvable, false);
  assert.ok(c.conflicts.length > 0);
  console.log('✓ 无解冲突检测验收通过');
}

console.log('ALL TESTS PASSED!');
