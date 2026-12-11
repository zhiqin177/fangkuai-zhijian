<div align="center">

# 方块之间

**画出三视图，看方块长成立体。**

臻屿制作的网页积木游戏。<br>
用三视图搭出立体积木，也可以先搭模型，再观察它的投影。

[**开始试玩 →**](https://zhiqin177.github.io/fangkuai-zhijian/game/index.html) · [观看演示](https://zhiqin177.github.io/fangkuai-zhijian/) · [本地运行](#本地运行)

</div>

[![方块之间实机画面：薄荷绿色的立体积木与正视、左视、俯视三张投影](media/demo-cover.jpg)](https://zhiqin177.github.io/fangkuai-zhijian/)

<p align="center"><sub>实机画面 · 点击图片，前往项目首页播放演示视频</sub></p>

## 两种玩法，一个空间

### 三视图 → 构筑

点亮投影格，让方块一层层搭起来。可以比较最少与最多块数的模型，或切换同块数的不同方案，看看同样的投影能对应多少种立体。

### 构筑 → 三视图

在空间里自由搭块、拆块，再展开三视图，观察模型与投影如何对应。

两种玩法都支持 **2×2×2 至 5×5×5** 的网格，从正、后、左、右、俯、仰六个方向中任选三个观察。

## 第一次怎么玩

1. 打开 [在线试玩](https://zhiqin177.github.io/fangkuai-zhijian/game/index.html)，选择「三视图 · 构筑」或「构筑 · 三视图」。
2. **从投影开始**：点击一张视图进入编辑，填好格子后，点中心粒子球或底部生成按钮。**从积木开始**：点击放置方块，点画布空白处展开三视图。
3. 用右上角的 **设置** 调整网格与观察方向；操作说明和快捷键都在 **帮助** 中。

## 本地运行

准备好 Git 和 Python 3，在终端执行：

```sh
git clone https://github.com/zhiqin177/fangkuai-zhijian.git
cd fangkuai-zhijian
python3 -m http.server 8000 --bind 127.0.0.1
```

打开 [项目首页](http://127.0.0.1:8000/) 查看演示，或直接进入 [游戏](http://127.0.0.1:8000/game/index.html)。在终端按 `Ctrl+C` 停止服务。

无需安装 npm 依赖或执行构建，也不需要后端服务。浏览器需支持 **WebGL**；游戏会从 **unpkg** 加载 Three.js 0.170.0，因此本地运行也需要能访问该 CDN。

<details>
<summary><strong>想了解更多：模型与方案数</strong></summary>

默认要求方块落地或有下方方块支撑，并按块数统计满足投影的方案数。

以正视、左视、俯视三张 **5×5 满格投影** 为例，在固定坐标下共有 **14,139,133,809,982,501** 种有支撑的模型；这一数值有仓库中的求解器测试验证。

在「三视图 → 构筑」中开启「允许挑空」后，方块可以悬空，不再统计方案总数，而是以最少块数为目标求解。

</details>

## 仓库导航

- [项目首页](index.html) · 试玩入口与实机视频
- [游戏发布文件](game/index.html) · 可直接由静态服务器托管的游戏
- [交互源码模板](src/app-template.html) · 页面、设置与操作逻辑
- [模型求解器](src/solver.js) · 投影约束、方案计数与求解
- [求解器验收测试](src/test-solver.mjs) · 计数、增减方块与冲突检测
- [演示素材](media/) · 宣传片与静态封面

[play.html](play.html) 保留为旧链接的兼容入口，会自动跳转到游戏。

运行现有求解器测试（已在 Node.js 26 下验证）：

```sh
node src/test-solver.mjs
```

---

臻屿制作 · [MIT 许可](LICENSE)
