# 简音播放器 — 技术架构文档

## 概览

| 项目 | 说明 |
|------|------|
| 应用名称 | 简音播放器 |
| 包名 | `com.simplemusic.player` |
| 框架 | React Native 0.76.7（Expo SDK 52 托管工作流） |
| 语言 | JavaScript（React 18.3.1） |
| 目标平台 | Android（iOS 可构建，Web 开发用） |
| JS 引擎 | Hermes |
| 构建工具 | Gradle 8.x + Metro Bundler |
| 测试框架 | Jest 29 + @testing-library/react-native |

---

## 目录结构

```
music-player/
├── App.js                          # 应用入口，挂载 AudioProvider
├── app.json                        # Expo 配置（名称、权限、插件）
├── package.json                    # 依赖与脚本
├── babel.config.js                 # Babel 配置
├── jest.config.js                  # Jest 配置
├── jest.setup.js                   # Jest 全局初始化
├── .gitignore
│
├── src/
│   ├── context/
│   │   └── AudioContext.js         # 核心：音频状态管理
│   │   └── __tests__/
│   │       └── AudioContext.test.js
│   │
│   ├── screens/
│   │   └── HomeScreen.js           # 主界面：播放列表、批量管理
│   │   └── __tests__/
│   │       └── HomeScreen.test.js
│   │
│   ├── components/
│   │   ├── PlayerBar.js            # 底部播放控制栏
│   │   ├── TrackItem.js            # 播放列表行组件
│   │   ├── Slider.js               # 自定义进度条
│   │   ├── PlayingAnimation.js     # 播放动画组件
│   │   └── __tests__/
│   │       ├── PlayerBar.test.js
│   │       ├── Slider.test.js
│   │       └── TrackItem.test.js
│   │
│   ├── constants/
│   │   └── theme.js                # 颜色、间距常量
│   │
│   └── utils/
│       ├── formatters.js           # 格式化工具函数
│       └── __tests__/
│           └── formatters.test.js
│
├── android/
│   ├── build.gradle                # 顶层 Gradle 配置
│   ├── settings.gradle             # 模块注册、依赖仓库
│   ├── gradle.properties           # Gradle JVM/构建参数
│   └── app/
│       ├── build.gradle            # 应用级构建配置
│       ├── debug.keystore          # 调试签名密钥
│       └── src/main/
│           ├── AndroidManifest.xml # 权限、Activity 声明
│           ├── assets/             # JS Bundle 输出目录
│           ├── java/.../           # MainActivity.kt、MainApplication.kt
│           └── res/                # 图标、主题、字符串
│
├── icons/
│   └── generate-icons.js           # Sharp 脚本生成各密度图标
│
└── docs/
    ├── ARCHITECTURE.md             # 本文档
    └── USER_GUIDE.md               # 使用说明
```

---

## 组件树与数据流

```
App.js
 └─ AudioProvider                    ← 全局状态容器
     └─ HomeScreen                   ← 主界面
         ├─ 标题栏                   ← 标题、+ 按钮 / 批量操作
         ├─ FlatList                 ← 播放列表
         │   └─ TrackItem[]          ← 每行：图标 + 名称 + 状态
         │       └─ PlayingAnimation ← 当前播放动画
         ├─ PlayerBar (非批量模式)   ← 底部控制栏
         │   └─ Slider               ← 进度条
         └─ 批量删除栏 (批量模式)
```

### 数据流向

```
用户操作 → HomeScreen 调用 useAudio() 方法
                    ↓
            AudioContext 更新状态
                    ↓
      React 重新渲染消费组件 (HomeScreen → TrackItem / PlayerBar)
                    ↓
    expo-av Audio.Sound 触发 onPlaybackStatusUpdate 回调
                    ↓
    AudioContext 更新 position / duration / isPlaying
                    ↓
                  重新渲染
```

### 关键设计

**Ref 同步模式**（`AudioContext.js`）：

`playlistRef` 和 `currentIndexRef` 通过 `useEffect` 与 state 保持同步。这是必需的，因为 `onPlaybackStatusUpdate` 回调在创建 `Audio.Sound` 时被闭包捕获——如果直接引用 state，回调将永远看到初始值（过时闭包）。Ref 值在每次渲染时都被更新，因此回调总是能读取到当前数据。

同样的模式也用于 `Slider.js` 中的 `onValueChangeRef`，确保 PanResponder 始终拿到最新的回调函数。

---

## 音频引擎架构

### 技术栈

- **引擎**：`expo-av` 的 `Audio.Sound` API
- **后台播放**：`staysActiveInBackground: true`
- **进度更新**：`progressInterval: 500`（每秒更新两次）

### 播放生命周期

```
addTracks(tracks) → 曲目加入 playlist
                          ↓
playTrack(index)   → loadTrackInternal(index)
                          ↓
              卸载旧 soundRef
              Audio.Sound.createAsync(uri, options, onPlaybackStatusUpdate)
                          ↓
              soundRef.current = sound
              设置 currentIndex
              sound 自动开始播放 (shouldPlay: true)
                          ↓
              onPlaybackStatusUpdate 持续触发
                          ↓
              didJustFinish → 自动播放下一首 / 停止
```

### 模式配置

```js
Audio.setAudioModeAsync({
  staysActiveInBackground: true,   // 后台播放
  playsInSilentModeIOS: true,      // 静音模式也播放
  shouldDuckAndroid: true,         // 其他音频打断时降低音量
  playThroughEarpieceAndroid: false, // 使用扬声器
});
```

### 控制方法

| 方法 | 行为 |
|------|------|
| `playTrack(index)` | 加载并播放指定曲目 |
| `togglePlayPause()` | 暂停/恢复；无可恢复 Sound 时从头播放 |
| `seekTo(seconds)` | 跳转到指定位置 |
| `removeTrack(index)` | 删除曲目（如删除当前曲目则自动播放下一首） |
| `addTracks(tracks)` | 添加到播放列表末尾，去重 |

### 曲目数据模型

```js
{
  uri:      "file:///data/...../song.mp3",  // 本地缓存路径
  name:     "song.mp3",                      // 原始文件名
  mimeType: "audio/mpeg"                     // MIME 类型
}
```

通过 `copyToCacheDirectory: true`，DocumentPicker 将文件复制到应用缓存目录，确保 URI 在应用重启后仍然有效。

---

## 主题系统

`src/constants/theme.js` 定义统一的深色主题色板：

| Token | 值 | 用途 |
|-------|-----|------|
| `background` | `#0f0f1a` | 主背景 |
| `surface` | `#1a1a2e` | 卡片/面板 |
| `surfaceLight` | `#252540` | 组件容器 |
| `surfaceHighlight` | `#2a2a4a` | 选中高亮 |
| `primary` | `#7c6cf0` | 主色调（按钮、进度条） |
| `primaryLight` | `#9d8fff` | 高亮文字 |
| `text` | `#ffffff` | 主文字 |
| `textSecondary` | `#a0a0b8` | 副文字 |
| `textMuted` | `#606078` | 弱化文字 |
| `accent` | `#ff6b8a` | 强调色（删除、视频标记） |

所有组件通过 `import { colors } from '../constants/theme'` 统一引用，保证视觉一致性。

---

## 滑动条实现

`Slider.js` 是基于 React Native `PanResponder` 的自定义滑块，而非第三方组件。

**结构**：
- 轨道（track）：4px 高度，`surfaceLight` 色
- 填充（fill）：百分比宽度，`primary` 色
- 拇指（thumb）：16px 圆形，`primaryLight` 色，绝对定位

**手势处理**：
- `onPanResponderGrant`：手指按下时立即响应
- `onPanResponderMove`：拖动时实时更新
- 坐标转换：`x / trackWidth` → 0-1 比例值

**关键修复**：使用 `onValueChangeRef` 代替直接引用 `onValueChange`，避免 PanResponder 过时闭包问题（`Slider.js:8-13`）。

---

## 播放动画

`PlayingAnimation.js` 使用 React Native `Animated` API 创建三条垂直条的波形效果：

- 三条条以不同速度（400ms / 500ms / 350ms）循环缩放 Y 轴
- `Animated.loop` + `Animated.timing` + `Animated.sequence`
- `isPlaying=false` 时动画停止，条归零
- `isPlaying=true` 时动画启动

---

## 持久化方案

| 存储键 | 类型 | 内容 |
|--------|------|------|
| `@simple_music_playlist` | JSON 字符串 | 完整播放列表数组 |

- **写入时机**：每次 `addTracks` 或 `removeTrack` 后
- **读取时机**：应用启动时（`AudioProvider` 挂载）
- **引擎**：`@react-native-async-storage/async-storage`
- 文件 URI 在应用卸载/清缓存后会失效，但同一安装周期内持久有效

---

## 批量选择模式

`HomeScreen` 中的纯 UI 模式，不涉及 Context 状态：

1. **进入**：长按任意曲目 → `batchMode=true`，该曲目被选中
2. **选择/取消**：点击曲目切换选中状态
3. **全选**：标题栏"全选"按钮
4. **删除**：底部红色按钮，确认后倒序删除（避免索引错位）
5. **退出**：标题栏"取消"按钮，清除所有选中

批量模式期间 `PlayerBar` 隐藏，列表底部增加 padding 防止被删除栏遮挡。

---

## 测试策略

| 层级 | 工具 | 文件数 | 测试数 |
|------|------|--------|--------|
| 工具函数 | Jest | 1 | 23 |
| Context | Jest + RNTL | 1 | 6 |
| 组件 | Jest + RNTL | 3 | 16 |
| 屏幕 | Jest + RNTL | 1 | 6 |

### 模拟策略

- `expo-av`：完整模拟 `Audio.Sound.createAsync` 和 `setAudioModeAsync`
- `@react-native-async-storage/async-storage`：模拟 `getItem`/`setItem`
- `expo-document-picker`：模拟 `getDocumentAsync`
- 组件测试中，`AudioContext` 通过 `jest.mock` 替换为固定 mock

---

## Android 构建配置

| 参数 | 值 |
|------|-----|
| compileSdk / targetSdk | 34 |
| minSdk | 24 |
| NDK | 26.1.10909125 |
| Kotlin | 1.9.25 |
| JS 引擎 | Hermes（启用） |
| New Architecture | 关闭 |
| 支持 ABI | arm64-v8a, x86_64, x86, armeabi-v7a |

### 权限

| 权限 | 用途 |
|------|------|
| `INTERNET` | Metro 开发服务器 |
| `MODIFY_AUDIO_SETTINGS` | 音频焦点管理 |
| `READ_EXTERNAL_STORAGE` | 读取音频文件 |
| `WRITE_EXTERNAL_STORAGE` | 缓存文件 |
| `RECORD_AUDIO` | expo-av 要求的音频会话 |

### 仓库镜像

由于开发环境在国内，Gradle 配置了阿里云 Maven 镜像加速依赖下载（`settings.gradle`、`build.gradle`、`~/.gradle/init.d/mirror.gradle`）。

### 路径处理

`gradle.properties` 中设置 `android.overridePathCheck=true`，因为项目路径包含中文字符（`\项目\`），Gradle 默认会拒绝此类路径。

---

## 技术概念详解（零基础可读）

如果你不是程序员，下面会用大白话解释这个项目用到的每一项技术是干什么的、为什么用它。

### 1. 编程语言：为什么用 JavaScript 而不是 Java？

**Android 应用有两种做法：**

| 方式 | 语言 | 类比 |
|------|------|------|
| 原生开发 | Java / Kotlin | 用砖头一块一块盖房子，完全掌控，但慢 |
| 跨平台框架 | JavaScript（React Native）| 用预制水泥板拼装，快，但有少量限制 |

**Java/Kotlin 原生开发**是 Google 官方提供的方案。你需要手写 Android 系统提供的每一个能力：播放音频要写 `MediaPlayer` 类，后台运行要写 `Service`，界面要写 XML 布局文件。每一个功能都要写大量样板代码。一个简单的音乐播放器可能要写 30-50 个文件。

**React Native**（简称 RN）是 Facebook 开源的框架，让你用 JavaScript 写代码，RN 在底层帮你翻译成 Android 原生控件。相当于你写一份代码，RN 负责跟 Android 系统打交道。

**我们选 RN 的理由：**

- 这个播放器功能比较简单（本地文件播放 + 列表管理），RN 完全覆盖
- 开发效率高很多——添加一个功能可能就改几十行 JS，原生可能要改几百行 Java + XML
- `expo-av` 这个库已经把 Android 音频播放的复杂细节封装好了，背后调的就是 Android 的 MediaPlayer
- 以后如果想出 iOS 版，代码几乎不用改

### 2. Expo 是什么？

**Expo** 是 React Native 的一个"套件"。你可以理解为：

> React Native = 汽车底盘和发动机（核心框架）
> Expo = 装好空调、音响、导航的整车（一键启动，不用自己折腾配置）

Expo 提供了大量现成的功能模块（叫"插件"）：

| 插件 | 本项目中的用途 |
|------|---------------|
| `expo-av` | 播放音频文件 |
| `expo-document-picker` | 弹出系统文件选择器，让用户选歌 |
| `expo-file-system` | 复制文件到应用缓存目录 |

这些功能如果不用 Expo 而用纯 React Native 实现，每个都需要写大量原生代码。Expo 让你一个命令就搞定。

### 3. 项目的"层"是怎么工作的

可以把这个应用分为四层来理解：

```
┌─────────────────────────────────┐
│  UI 层（用户看到的东西）          │  HomeScreen / PlayerBar / TrackItem
│  用 JSX 写的                      │
├─────────────────────────────────┤
│  状态层（数据和对数据的操作）     │  AudioContext
│  用 React Context / Hooks 写的   │
├─────────────────────────────────┤
│  Expo 层（调用手机功能）          │  expo-av / expo-document-picker
│  写 JS，Expo 负责对接原生        │
├─────────────────────────────────┤
│  Android 底层（操作系统）         │  MediaPlayer / ContentResolver
│  Java/Kotlin，系统自带           │
└─────────────────────────────────┘
```

普通的功能调用链路：

1. 用户点"播放"按钮 → UI 层触发事件
2. 事件调用状态层 `togglePlayPause()` 方法
3. 方法调用 Expo 的 `sound.pauseAsync()` 或 `sound.playAsync()`
4. Expo 在底层调用 Android 的音频 API
5. Android 系统控制硬件输出声音

### 4. React 核心概念：组件

在 React 里，界面被拆成一个一个的 **组件**，每个组件就是一个独立的小零件：

| 本项目的组件 | 对应界面 |
|-------------|---------|
| `HomeScreen` | 整个主屏幕 |
| `TrackItem` | 列表中的一行歌曲 |
| `PlayerBar` | 底部播放控制条 |
| `Slider` | 进度拖动条 |
| `PlayingAnimation` | 正在播放的跳动动画 |

每个组件本质上就是一个函数，函数返回"你想在屏幕上显示什么"：

```js
// 简化的例子
function TrackItem(track) {
  return (
    <View>        {/* 一个容器，相当于 HTML 的 div */}
      <Text>{track.name}</Text>   {/* 显示歌曲名 */}
    </View>
  );
}
```

这有点像乐高积木——你把小零件拼在一起就组成了整个界面。

### 5. React 核心概念：状态（State）

**状态**就是组件内部会变化的数据。状态变了，界面自动刷新。

比如播放按钮的逻辑：

```js
// isPlaying 就是一个状态
const [isPlaying, setIsPlaying] = useState(false);

// 当用户点击按钮时：
setIsPlaying(true);   // 状态一改
// → React 自动重新渲染这个按钮，文字从 ▶ 变成 ❚❚
```

不需要你手动去改 DOM 或者调 `findViewById().setText()`，改了状态 React 就把界面自动更新好了。

### 6. React 核心概念：Context（上下文）

正常情况，数据要从父组件一层一层往下传给子组件。但播放器里很多组件都需要知道"当前播到哪了"：

- `PlayerBar` 需要显示歌名和时间
- `TrackItem` 需要高亮当前歌曲
- `HomeScreen` 需要知道要不要显示播放栏

如果一层一层传，代码会很乱。**Context** 就像一个"全局广播站"：

```js
// AudioProvider 是广播站，它包裹了整个应用
<AudioProvider>
  <HomeScreen />
</AudioProvider>

// 任何组件都能直接用 useAudio() 接收广播
const { isPlaying, position, currentTrack } = useAudio();
```

`AudioContext.js` 就是这个广播站的定义文件，它声明了"我提供哪些数据"和"提供哪些操作方法"。

### 7. React 核心概念：Hook（钩子）

Hook 是 React 的一种写法，让函数组件也能有状态和副作用。本项目用到的关键 Hook：

| Hook | 一句话解释 |
|------|-----------|
| `useState` | 创建一个能自动触发界面刷新的变量 |
| `useEffect` | "在某某事情发生之后，执行这段代码" |
| `useRef` | 创建一个不会触发界面刷新的变量（性能更好） |
| `useCallback` | 把函数缓存起来，避免每次渲染都创建新函数 |
| `useContext` / `useAudio` | 从 Context 广播站取数据 |

### 8. Ref 与过时闭包（本项目踩过的最关键的坑）

这是一个稍微深入但非常重要的概念。

**问题场景**：进度条 Slider 需要知道"用户手指拖到哪个位置了"。当你创建 PanResponder（手势处理器）时，你把 `onValueChange` 这个函数传进去了。但是 PanResponder 只在组件**第一次创建**时被初始化，后面就不再更新。

如果你直接传了当时的 `onValueChange`，这个函数里用的 `duration` 就是第一次渲染时的值——很可能是 0。所以 `seekTo(0 * 0) = seekTo(0)`，无论你怎么拖，都跳不到正确位置。

```js
// ❌ 错误写法：onValueChange 被闭包永久锁定在初值
const panResponder = PanResponder.create({
  onPanResponderMove: () => onValueChange(x),  // onValueChange 永远是第一版的
});

// ✅ 正确写法：通过 ref 中转，随时拿最新值
const onValueChangeRef = useRef(onValueChange);
useEffect(() => {
  onValueChangeRef.current = onValueChange;  // 每次渲染都更新 ref
}, [onValueChange]);

// 手势回调里从 ref 取，拿到的永远是当前的函数
onPanResponderMove: () => onValueChangeRef.current(x),
```

`useRef` 就像一个盒子，盒子里的内容改了代码能读到最新值，但不会触发界面重渲染。这就是"Ref 同步模式"。

AudioContext 里用同样的模式处理 `playlistRef` 和 `currentIndexRef`。

### 9. Hermes：JS 引擎

Android 上需要有一个"JS 引擎"来执行你的 JavaScript 代码。

| 引擎 | 说明 |
|------|------|
| JavaScriptCore (JSC) | 旧方案，启动慢，占用内存大 |
| **Hermes** | Facebook 专为 React Native 优化的引擎，启动快 30%，包体积小 40% |

Hermes 不在运行时解释 JS，而是在编译阶段就把 JS 预编译成字节码（`index.android.bundle` 文件），这样打开应用时直接执行字节码，不需要解析源码。

### 10. Metro：打包工具

你写的代码分散在几十个 `.js` 文件中，而且用了 `import` 语句互相引用。**Metro** 的工作就是：

1. 从 `App.js` 入口出发，追踪所有 `import` 语句
2. 把所有用到的文件打包成一个巨大的 `.bundle` 文件
3. 把这个 bundle 放进 APK 里

`npx expo export:embed` 就是在跑 Metro 打包过程。

### 11. Gradle：Android 构建工具

Gradle 是 Android 官方的构建工具。它的作用是：

1. 检查你声明了哪些依赖（比如 expo-av）
2. 去 Maven 仓库下载这些依赖的 `.aar`/`.jar` 文件
3. 把 Java/Kotlin 代码编译成 `.class` 字节码
4. 再把字节码转成 `.dex` 格式（Android 虚拟机用的）
5. 把所有东西（.dex + JS bundle + 图片资源 + 原生库）打包成一个 APK

`android/build.gradle` 和 `android/app/build.gradle` 就是 Gradle 的配置文件。

**关于阿里云镜像**：Maven 中央仓库的服务器在国外，国内下载可能很慢或连不上。项目配置了阿里云的 Maven 镜像（`maven.aliyun.com`），相当于在国内建了一个缓存站，下载依赖走国内网络。

### 12. AsyncStorage：持久化存储

**AsyncStorage** 是 React Native 提供的一个简单的键值对存储，就像浏览器里的 `localStorage`：

```js
// 存
AsyncStorage.setItem('@simple_music_playlist', JSON.stringify(playlist));

// 取
const saved = await AsyncStorage.getItem('@simple_music_playlist');
const playlist = JSON.parse(saved);
```

它的底层在 Android 上用的是 SQLite。本项目只用它存一个东西：播放列表。应用启动时读出来恢复列表，用户加歌/删歌时写回去。

### 13. PanResponder：手势处理

Android 原生的手势处理叫 `OnTouchListener`，处理 `ACTION_DOWN`/`ACTION_MOVE`/`ACTION_UP` 事件。React Native 的 **PanResponder** 是对这套底层机制的封装：

```js
PanResponder.create({
  onStartShouldSetPanResponder: () => true,      // 手指落下，我要处理
  onMoveShouldSetPanResponder: () => true,       // 手指移动，我继续处理
  onPanResponderGrant: (evt) => { /* 按下 */ },
  onPanResponderMove: (evt) => { /* 拖动 */ },
});
```

本项目用 PanResponder 实现了自定义滑块——用户手指触摸到轨道时，把触摸的 X 坐标换算成 0-1 之间的比例值，再乘以总时长得到目标位置。

### 14. npm 与 package.json

**npm**（Node Package Manager）是 JavaScript 的包管理器，相当于 Android 的 Gradle 依赖管理。`package.json` 文件记录了项目依赖的所有第三方库：

```json
{
  "dependencies": {
    "expo": "~52.0.0",
    "expo-av": "~15.0.0",
    "expo-document-picker": "~13.0.0"
  }
}
```

执行 `npm install` 时，npm 去 npm 仓库下载所有这些包到 `node_modules/` 目录。这些包的代码就是我们项目的基础设施。

### 15. 技术选型总结

| 问题 | 选了什么 | 为什么 |
|------|---------|--------|
| 编程语言 | JavaScript | React Native 生态，开发效率高 |
| 应用框架 | React Native 0.76 + Expo SDK 52 | 最新稳定版，Expo 提供了大量开箱即用的功能 |
| 音频播放 | expo-av | 封装了 Android MediaPlayer，支持后台播放 |
| 文件选择 | expo-document-picker | 封装了 Android SAF，支持多选 |
| 数据存储 | AsyncStorage | 轻量级键值存储，适合存播放列表 |
| JS 引擎 | Hermes | 启动快，包体积小 |
| 构建工具 | Gradle + Metro | Android 官方 + RN 官方 |
| 测试 | Jest + RNTL | React Native 社区标准测试方案 |

---

## 开发命令

```bash
# 启动开发服务器
npm start

# Android 开发构建
npx expo run:android

# iOS 开发构建
npx expo run:ios

# Web 开发
npx expo start --web

# 运行测试
npm test

# 内嵌 JS Bundle（APK 发布前）
npx expo export:embed --platform android \
  --bundle-output android/app/src/main/assets/index.android.bundle \
  --assets-dest android/app/src/main/res

# 构建 APK
cd android && ./gradlew assembleDebug
```

APK 输出路径：`android/app/build/outputs/apk/debug/app-debug.apk`
