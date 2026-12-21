<h1 align="center">
  <img src="media/wordmark.svg" width="276" alt="方块之间"><br>Between Cubes
</h1>

<p align="center">
  <strong>How many different shapes share the same three views?</strong><br>
  Draw the front, left and top views to build a model, or stack blocks and reveal their projections.
</p>

<p align="center">
  <a href="#first-puzzle"><img src="https://img.shields.io/badge/grid-2%C2%B3%E2%80%935%C2%B3-307273" alt="2×2×2 – 5×5×5"></a>
  <a href="#run-locally"><img src="https://img.shields.io/badge/Three.js-r170-526D96" alt="Three.js r170"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-387B52" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://zhiqin177.github.io/fangkuai-zhijian/game/index.html"><strong>Play online</strong></a> · <a href="https://zhiqin177.github.io/fangkuai-zhijian/">38s demo</a> · <a href="#first-puzzle">First puzzle</a><br>
  <sub><a href="README.md">简体中文</a> · <strong>English</strong></sub>
</p>

<p align="center">
  <a href="https://zhiqin177.github.io/fangkuai-zhijian/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="media/demo-cover.jpg">
      <img src="media/build-and-cycle.gif" width="720" alt="Mint-colored blocks take shape beside three projection grids during gameplay">
    </picture>
  </a>
</p>

---

## First puzzle

**If the front, left and top views are all full, do you need all eight blocks?**

The game interface is in Chinese. The labels below match the controls on screen.

1. Open the [game](https://zhiqin177.github.io/fangkuai-zhijian/game/index.html) and select **三视图 · 构筑** on the left. Open the gear in the top right. Choose **2³** and keep the front, left and top views (正, 左, 俯). Leave floating blocks (允许挑空) off and the block limit (限定块数) blank. Choose the minimum (最少).
2. Click the front view. When it faces you, fill all four cells. Click outside the grid to return, then fill the left and top views the same way.
3. Click the glowing sphere in the center or press ▶ at the bottom. Once the blocks settle, look for **`■ 6 (2) · Σ 7`** at the top right. You need just **6 blocks**. There are **2 ways** to do it with six and **7 ways** in total.

Press <kbd>B</kbd> to cycle between the two builds. Watch the top two blocks switch diagonals while all three views stay the same. Click the counter to find the other five solutions.

| Total blocks | Top layer | Solutions |
| :---: | --- | :---: |
| 6 | Fill either diagonal to cover every row and column | 2 |
| 7 | Leave any one corner empty | 4 |
| 8 | Fill all four cells | 1 |

## Two ways to play

Choose a grid from **2×2×2** to **5×5×5**. Pick three views from front, back, left, right, top and bottom. Click an unselected direction to swap it in. The help button at the top right lists the controls.

### From views to blocks

| Goal | Controls |
| --- | --- |
| Draw a silhouette | Click or drag to fill cells. Right-click to mark a cell as empty. The solver can fill in cells you leave unmarked. |
| Watch the model grow | Select 最少→最多 to go from the fewest blocks to the most. Press Space to pause or resume. Select 最多 to go straight to the largest build. |
| Remove one block | Leave the block limit blank and enable 手动增减 ±1. If no single block can come off, press <kbd>B</kbd> to try another layout with the same count. |
| Share a puzzle | Enable 判题模式 to hide hints. In settings, choose 导出题目 to export the puzzle as JSON. Another player can load it with 导入题目. |

### From blocks to views

Select **构筑 · 三视图** on the right of the home screen. Once it expands, click again to enter. Click the floor to place a block, then click that block to stack another on top. **Which view stays the same?** Click outside the floor to reveal the three projections. The top view still shows a single square, while the front and left views are now two squares tall.

Click a block to resume building. Right-click, press and hold, or switch to the minus tool to remove a block. Press <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Z</kbd> to undo and <kbd>R</kbd> to reset.

## How the count works

By default, each block rests on the floor or directly on another block. That means a grid of stack heights describes the entire model. The top view tells you which squares have stacks. The front and left views tell you the tallest stack in each column and row.

The [solver](src/solver.js) uses inclusion–exclusion to rule out combinations that miss those heights. It counts solutions by block total using `BigInt`. Positions are fixed, so rotating the camera leaves the count unchanged. On a **5³** grid, the same full-view puzzle has **14,139,133,809,982,501** solutions. The game retrieves individual models on demand.

> Floating blocks (允许挑空) are available only when building from views. The solver looks for the fewest blocks that cover every filled cell and skips the total count. If it runs out of time, a result marked 候选 is a candidate. A smaller solution may still exist.

## Run locally

You need Git and Python 3. A static server is enough to play. No npm install, build step or application server is required.

```sh
git clone https://github.com/zhiqin177/fangkuai-zhijian.git
cd fangkuai-zhijian
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the [project page](http://127.0.0.1:8000/) to watch the demo or [play directly](http://127.0.0.1:8000/game/index.html). Press `Ctrl+C` to stop the server.

Use a browser with **WebGL 2** support. Even when served locally, the game needs internet access to load Three.js 0.170.0 and OrbitControls from [unpkg](https://unpkg.com/three@0.170.0/build/three.module.js).

## Repository map

| Path | Purpose |
| --- | --- |
| [index.html](index.html) · [media/](media/) | Project page, gameplay video and cover image |
| [game/index.html](game/index.html) · [play.html](play.html) | Published game and a redirect for older links |
| [src/app-template.html](src/app-template.html) | Interface, controls and Three.js scenes for both modes |
| [src/solver.js](src/solver.js) · [src/test-solver.mjs](src/test-solver.mjs) | Projections, constraints, solution counts and solver tests |

## Development and tests

The [3³ regression test](src/test-solver.mjs#L81-L106) explains why the game lets you switch layouts before removing a block. One 17-block model cannot lose a single block without changing a view. Another model with the same 17 blocks and the same views can shrink to 16, then 15.

<details>
<summary>Test the solver and rebuild the game page</summary>

From the repository root, run the solver tests with Node.js (verified with Node.js 26).

```sh
node src/test-solver.mjs
```

These tests cover counts for full views on 2³, 3³ and 5³ grids, alternate solutions with the same block count, single-block edits, floating blocks and conflicting views. A successful run ends with `ALL TESTS PASSED!`.

The game page embeds the solver. After editing the template or solver, run the following command from the repository root to regenerate [game/index.html](game/index.html). It overwrites the published page, so keep your edits in `src/`.

```sh
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs'
const template = readFileSync('src/app-template.html', 'utf8')
const solver = readFileSync('src/solver.js', 'utf8').replace(/^export /gm, '')
const marker = '/*__INLINE_SOLVER__*/'
if (!template.includes(marker)) throw new Error('Missing solver marker')
writeFileSync('game/index.html', template.replace(marker, () => solver))
JS
```

Refresh the [local game](http://127.0.0.1:8000/game/index.html) and repeat the [first puzzle](#first-puzzle) to check the visuals and counts. The solver tests do not exercise the browser controls.

</details>

## Credits and license

Created by [臻.](https://github.com/zhiqin177) · 臻屿 · [MIT License](LICENSE)

[Three.js](https://threejs.org/) renders the blocks and the views. The title lettering comes from the [project video](https://zhiqin177.github.io/fangkuai-zhijian/). The animation above shows gameplay.
