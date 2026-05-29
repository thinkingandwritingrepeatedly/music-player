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
