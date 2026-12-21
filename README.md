<h1 align="center">
  <img src="media/wordmark.svg" width="276" alt="方块之间">
</h1>

<p align="center">
  <strong>同样的三张投影，能搭出多少种立体？</strong><br>
  画三视图搭积木，或搭好积木看投影。
</p>

<p align="center">
  <a href="#第一次怎么玩"><img src="https://img.shields.io/badge/grid-2%C2%B3%E2%80%935%C2%B3-307273" alt="2×2×2 – 5×5×5"></a>
  <a href="#本地运行"><img src="https://img.shields.io/badge/Three.js-r170-526D96" alt="Three.js r170"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-387B52" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://zhiqin177.github.io/fangkuai-zhijian/game/index.html"><strong>在线试玩</strong></a> · <a href="https://zhiqin177.github.io/fangkuai-zhijian/">38 秒演示</a> · <a href="#第一次怎么玩">第一道题</a><br>
  <sub><strong>简体中文</strong> · <a href="README.en.md">English</a></sub>
</p>

<p align="center">
  <a href="https://zhiqin177.github.io/fangkuai-zhijian/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="media/demo-cover.jpg">
      <img src="media/build-and-cycle.gif" width="720" alt="方块之间实机演示，薄荷绿色的积木搭起，三张网格展示对应的投影">
    </picture>
  </a>
</p>

---

## 第一次怎么玩

**在 2×2×2 的空间里，正视、左视和俯视三张图都涂满，一定要用 8 块积木吗？**

1. 在[游戏首页](https://zhiqin177.github.io/fangkuai-zhijian/game/index.html)点左侧「三视图 · 构筑」。打开右上角的齿轮，选 **2³**，保留「正、左、俯」三个方向。关闭「允许挑空」，「限定块数」留空，生成目标选「最少」。
2. 点正视图，等它转到面前，点亮全部 4 格。点画布空白处退出，依次填满左视图和俯视图。
3. 点中心粒子球或底部的 ▶。等积木搭好，右上角会显示 **`■ 6 (2) · Σ 7`**。最少只要 **6 块**，这样的搭法有 **2 种**，所有块数合计 **7 种**。

按 <kbd>B</kbd> 轮播这两种搭法，留意上层的两块积木。它们从一条对角线换到另一条，三张投影却完全相同。再点右上角的统计数字，看看另外 5 种搭法藏在哪里。

| 积木总数 | 上层怎么摆 | 方案数 |
| :---: | --- | :---: |
| 6 | 占一条对角线，保证每行每列都有一块 | 2 |
| 7 | 任意留空一个角 | 4 |
| 8 | 四格全满 | 1 |

## 两种玩法，一个空间

网格从 **2×2×2** 到 **5×5×5**。从正、后、左、右、俯、仰六个方向任选三个。点未选中的方向即可替换，右上角的「帮助」可随时查看操作。

### 三视图 → 构筑

| 想做什么 | 怎么操作 |
| --- | --- |
| 画出轮廓 | 左键点按或拖动填格，右键标记明确留空。未标记的格子可以由程序补齐。 |
| 看方块逐个增加 | 把生成目标切到「最少→最多」，按空格暂停或继续。也可直接选「最多」。 |
| 试着少用一块 | 不限定块数，打开「手动增减 ±1」。若当前布局不能直接减，先按 <kbd>B</kbd> 换一种同块数的搭法，再试一次。 |
| 出一道题 | 打开「判题模式」隐藏填格提示，在设置中「导出题目」。对方用「导入题目」打开 JSON 即可。 |

### 构筑 → 三视图

点首页右侧「构筑 · 三视图」，待它展开后再点一次进入。点底板放一块，再点同一块向上叠。**先猜哪张投影不会变**，再点底板外的空白处展开三视图。俯视图仍然只有一格，正视和左视却都长高了。

点积木回到搭建状态。右键、长按或切到下方减号可以拆块。用 <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Z</kbd> 撤销，按 <kbd>R</kbd> 重置。

## 方案是怎么算的

默认规则下，每块积木都要落地或有正下方的积木支撑。因此，记录底板每格的柱高就能还原整个模型。俯视图决定哪些位置有柱子，正视图和左视图分别限制每列和每行的最高点。

[求解器](src/solver.js)用容斥法排除不满足高度要求的组合，按总块数用 `BigInt` 精确计数。坐标固定，旋转镜头不改变计数。上面的满格题换成 **5³**，就有 **14,139,133,809,982,501** 种搭法。游戏按需取出具体模型，无需把它们全部列出。

> 「允许挑空」只在「三视图 · 构筑」中可用。开启后，积木可以悬空，程序会尝试用最少的方块覆盖所有投影格，不再统计方案总数。若搜索超时，标有「候选」的结果仍可能有更省积木的解。

## 本地运行

准备 Git 和 Python 3。游戏可以直接用静态服务器运行，无需安装 npm 依赖或启动后端。

```sh
git clone https://github.com/zhiqin177/fangkuai-zhijian.git
cd fangkuai-zhijian
python3 -m http.server 8000 --bind 127.0.0.1
```

打开[项目首页](http://127.0.0.1:8000/)观看演示，或[直接试玩](http://127.0.0.1:8000/game/index.html)。按 `Ctrl+C` 停止服务。

浏览器需要支持 **WebGL 2**。本地运行也需要联网，游戏会从 [unpkg](https://unpkg.com/three@0.170.0/build/three.module.js) 加载 Three.js 0.170.0 和 OrbitControls。

## 仓库导航

| 路径 | 用途 |
| --- | --- |
| [index.html](index.html) · [media/](media/) | 项目首页、实机视频与封面 |
| [game/index.html](game/index.html) · [play.html](play.html) | 可直接发布的游戏页面，以及跳转到该页面的旧入口 |
| [src/app-template.html](src/app-template.html) | 两种玩法的界面、操作与 Three.js 场景 |
| [src/solver.js](src/solver.js) · [src/test-solver.mjs](src/test-solver.mjs) | 投影、约束求解、方案计数与验收测试 |

## 开发与测试

为什么减不动时可以按 <kbd>B</kbd> 换个搭法？开发时有一道 [3³ 验收题](src/test-solver.mjs#L81-L106)。同样是 17 块积木，同样的三张投影，第一种搭法拿掉任何一块都会改变投影，换一种搭法却能从 17 块减到 16 块，再减到 15 块。

<details>
<summary>运行求解器测试并从源码生成游戏页面</summary>

在仓库根目录用 Node.js 运行求解器测试（已在 Node.js 26 下验证）。

```sh
node src/test-solver.mjs
```

测试覆盖 2³、3³、5³ 满格计数、同块数取解、逐块增减、挑空求解与投影冲突。全部通过时，最后一行是 `ALL TESTS PASSED!`。

游戏页面内嵌了求解器。修改模板或求解器后，在仓库根目录用以下命令重新生成 [game/index.html](game/index.html)。这会覆盖发布文件，请把源码修改保留在 `src/` 中。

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

刷新[本地游戏](http://127.0.0.1:8000/game/index.html)，用[开头的 2³ 题目](#第一次怎么玩)核对画面和计数。求解器测试不覆盖浏览器交互。

</details>

## 致谢与许可

作者 [臻.](https://github.com/zhiqin177) · 臻屿制作 · [MIT 许可证](LICENSE)

积木和投影由 [Three.js](https://threejs.org/) 绘制。页首题字取自[项目宣传片](https://zhiqin177.github.io/fangkuai-zhijian/)，动图来自实机操作。
