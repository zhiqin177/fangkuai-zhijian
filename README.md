# 方块之间

臻屿制作的网页积木游戏。用三视图搭出立体积木，也可以先搭模型，再观察它的投影。

## 开始试玩

在仓库根目录启动静态服务器，再打开 [项目首页](http://localhost:8000/) 或 [游戏入口](http://localhost:8000/game/index.html)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

游戏无需安装 npm 依赖、构建或启动后端。浏览器需要支持 WebGL，并能访问 unpkg 上的 Three.js 0.170.0。

## 两种玩法

- **三视图生成模型**：在 2×2×2 到 5×5×5 的空间中，从六个方向任选三张视图，绘制投影，看方块逐层构筑。
- **搭积木生成三视图**：在空间里摆放方块，实时查看选定方向的投影。

有支撑的模型按块数统计方案数。以正视、左视、俯视三张 5×5 满格投影为例，在固定坐标下共有 **14,139,133,809,982,501** 种方案。允许挑空时，游戏展示一个方块数最少的解。

## 仓库内容

| 路径 | 内容 |
| --- | --- |
| [index.html](index.html) | 项目首页，含实机视频 |
| [play.html](play.html) | 兼容旧链接的试玩入口 |
| [game/index.html](game/index.html) | 可运行的游戏发布文件 |
| [src/app-template.html](src/app-template.html) | 游戏页面与交互源码模板 |
| [src/solver.js](src/solver.js) | 投影约束、计数与模型求解 |
| [src/test-solver.mjs](src/test-solver.mjs) | 求解器验收测试 |
| [media/](media/) | 宣传片和从片中提取的静态封面 |

使用 Node.js 26 运行已上传的求解器测试。

```sh
node src/test-solver.mjs
```

项目采用 [MIT 许可](LICENSE)。
