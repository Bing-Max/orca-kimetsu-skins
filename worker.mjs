import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, sep } from 'node:path'
import { execFile } from 'node:child_process'
import { homedir } from 'node:os'

const THIS_FILE = fileURLToPath(import.meta.url)
const PLUGIN_ROOT = dirname(THIS_FILE)

function resolveActiveSlotDir() {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local')
    return join(localAppData, 'orca-kimetsu-skins', 'active-theme')
  }
  return join(homedir(), '.local', 'share', 'orca-kimetsu-skins', 'active-theme')
}

const ACTIVE_SLOT_DIR = resolveActiveSlotDir()
const ACTIVE_SKIN_KEY = 'kimetsu.activeSkinId'
const MOTION_MODE_KEY = 'kimetsu.motionEnabled'
const WORKSPACE_BINDINGS_KEY = 'kimetsu.workspaceBindings'
const AUTO_SWITCH_KEY = 'kimetsu.autoSwitchWorkspace'

const SKINS = [
  {
    id: 'kimetsu-giyu-iterm2-mark',
    shortName: '富冈义勇·斑纹',
    title: '鬼灭 · 富冈义勇 · 斑纹觉醒',
    subtitle: '水之呼吸 · 动态蓝刃寒光与斑纹脉冲',
    breathing: '水之呼吸 · 斑纹觉醒',
    accent: '#55cbff',
    ring: '#70dcff',
    secondary: '#e14b4b',
    bgColor: '#0b0f17',
    hasVideo: true,
    position: 'center',
    thumb: './thumbs/giyu-iterm2-mark.jpg',
    bgImage: 'backgrounds/giyu-iterm2-mark.jpg',
    bgVideo: 'backgrounds/giyu-iterm2-mark.mp4',
    themeFile: 'themes/kimetsu-giyu-iterm2-mark.json',
    terminalFile: 'terminal/kimetsu-giyu-iterm2-mark.json',
  },
  {
    id: 'kimetsu-tanjiro-dawn',
    shortName: '炭治郎·晨焰',
    title: '鬼灭 · 灶门炭治郎 · 晨焰山河',
    subtitle: '火之神神乐 · 动态赫刀与火星',
    breathing: '火之神神乐 · 日之呼吸',
    accent: '#ff9f4d',
    ring: '#ffc25c',
    secondary: '#38a169',
    bgColor: '#120d09',
    hasVideo: true,
    position: 'right',
    thumb: './thumbs/tanjiro-dawn.jpg',
    bgImage: 'backgrounds/tanjiro-dawn.jpg',
    bgVideo: 'backgrounds/tanjiro-dawn.mp4',
    themeFile: 'themes/kimetsu-tanjiro-dawn.json',
    terminalFile: 'terminal/kimetsu-tanjiro-dawn.json',
  },
  {
    id: 'kimetsu-giyu-water',
    shortName: '富冈义勇·静水',
    title: '鬼灭 · 富冈义勇 · 静水深流',
    subtitle: '深海冰蓝 · 拾壹之型凪动态水波',
    breathing: '水之呼吸 · 拾壹之型 凪',
    accent: '#6bcbff',
    ring: '#8cddff',
    secondary: '#38bdf8',
    bgColor: '#0a111a',
    hasVideo: true,
    position: 'right',
    thumb: './thumbs/giyu-water.jpg',
    bgImage: 'backgrounds/giyu-water.jpg',
    bgVideo: 'backgrounds/giyu-water.mp4',
    themeFile: 'themes/kimetsu-giyu-water.json',
    terminalFile: 'terminal/kimetsu-giyu-water.json',
  },
  {
    id: 'kimetsu-zenitsu-thunder',
    shortName: '善逸·雷鸣',
    title: '鬼灭 · 我妻善逸 · 雷鸣月野',
    subtitle: '霹雳一闪 · 动态金色雷弧刀光',
    breathing: '雷之呼吸 · 壹之型 霹雳一闪',
    accent: '#ffe066',
    ring: '#ffeb8a',
    secondary: '#f59e0b',
    bgColor: '#121008',
    hasVideo: true,
    position: 'right',
    thumb: './thumbs/zenitsu-thunder.jpg',
    bgImage: 'backgrounds/zenitsu-thunder.jpg',
    bgVideo: 'backgrounds/zenitsu-thunder.mp4',
    themeFile: 'themes/kimetsu-zenitsu-thunder.json',
    terminalFile: 'terminal/kimetsu-zenitsu-thunder.json',
  },
  {
    id: 'kimetsu-shinobu-wisteria',
    shortName: '蝴蝶忍·紫藤',
    title: '鬼灭 · 蝴蝶忍 · 月下紫藤',
    subtitle: '虫之呼吸 · 动态光蝶与紫藤落瓣',
    breathing: '虫之呼吸 · 蝶之舞 戏弄',
    accent: '#d1abff',
    ring: '#e0c4ff',
    secondary: '#f472b6',
    bgColor: '#100c18',
    hasVideo: true,
    position: 'right',
    thumb: './thumbs/shinobu-wisteria.jpg',
    bgImage: 'backgrounds/shinobu-wisteria.jpg',
    bgVideo: 'backgrounds/shinobu-wisteria.mp4',
    themeFile: 'themes/kimetsu-shinobu-wisteria.json',
    terminalFile: 'terminal/kimetsu-shinobu-wisteria.json',
  },
  {
    id: 'kimetsu-muichiro-mist',
    shortName: '无一郎·青岚',
    title: '鬼灭 · 时透无一郎 · 雾隐青岚',
    subtitle: '霞之呼吸 · 动态青岚流雾与冷光',
    breathing: '霞之呼吸 · 柒之型 胧',
    accent: '#87eef7',
    ring: '#a8f5ff',
    secondary: '#2dd4bf',
    bgColor: '#091317',
    hasVideo: true,
    position: 'right',
    thumb: './thumbs/muichiro-mist.jpg',
    bgImage: 'backgrounds/muichiro-mist.jpg',
    bgVideo: 'backgrounds/muichiro-mist.mp4',
    themeFile: 'themes/kimetsu-muichiro-mist.json',
    terminalFile: 'terminal/kimetsu-muichiro-mist.json',
  },
]

function toStrictJson(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeWorkspace(ctx) {
  if (!ctx || typeof ctx !== 'object') return null
  const displayName = typeof ctx.displayName === 'string' && ctx.displayName.trim()
    ? ctx.displayName.trim()
    : (typeof ctx.branch === 'string' && ctx.branch.trim() ? ctx.branch.trim() : '')
  const key = typeof ctx.workspaceId === 'string' && ctx.workspaceId.trim()
    ? ctx.workspaceId.trim()
    : displayName
  if (!key) return null
  return {
    key,
    displayName: displayName || key,
    branch: typeof ctx.branch === 'string' ? ctx.branch.trim() : '',
  }
}

function pluginKeyFromPath(filePath) {
  const parts = filePath.split(sep).filter(Boolean)
  const pluginsIdx = parts.lastIndexOf('plugins')
  if (pluginsIdx >= 0 && pluginsIdx + 1 < parts.length) {
    const candidate = parts[pluginsIdx + 1]
    if (candidate && candidate.includes('.')) return candidate
  }
  return 'local.kimetsu-dream-skins'
}

function resolveOrcaBin() {
  const envCli = typeof process.env.ORCA_CLI_COMMAND === 'string' ? process.env.ORCA_CLI_COMMAND.trim() : ''
  if (envCli && existsSync(envCli)) return envCli

  const home = homedir()
  const candidates = process.platform === 'win32'
    ? [join(home, '.orca', 'cli', 'bin', 'orca.cmd'), 'orca']
    : [
        '/Applications/Orca.app/Contents/Resources/bin/orca',
        join(home, '.orca', 'cli', 'bin', 'orca'),
        '/opt/homebrew/bin/orca',
        '/usr/local/bin/orca',
        'orca',
      ]
  for (const bin of candidates) {
    if (bin === 'orca' || existsSync(bin)) return bin
  }
  return 'orca'
}

function execOrca(args) {
  const bin = resolveOrcaBin()
  return new Promise((resolve) => {
    const existingPath = process.env.PATH || ''
    const env = {
      ...process.env,
      PATH: process.platform === 'win32'
        ? existingPath
        : `${existingPath}${existingPath ? ':' : ''}/Applications/Orca.app/Contents/Resources/bin:/opt/homebrew/bin:/usr/local/bin`,
    }
    execFile(
      bin,
      args,
      {
        timeout: 15000,
        env,
        maxBuffer: 4 * 1024 * 1024,
        windowsHide: true,
        shell: process.platform === 'win32' && bin.endsWith('.cmd'),
      },
      (err, stdout, stderr) => {
        resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || '') })
      },
    )
  })
}

async function openSkinPanel() {
  const pluginKey = pluginKeyFromPath(THIS_FILE)
  const res = await execOrca(['plugin', 'open', pluginKey, '--panel', 'kimetsu-gallery', '--json'])
  if (res.ok) return { ok: true }
  const listRes = await execOrca(['plugin', 'list', '--json'])
  if (listRes.ok) {
    try {
      const parsed = JSON.parse(listRes.stdout)
      const list = Array.isArray(parsed?.result?.plugins) ? parsed.result.plugins : []
      const match = list.find((p) => {
        const k = String(p?.pluginKey || '')
        return k === pluginKey || k.endsWith('.kimetsu-dream-skins')
      })
      if (match?.pluginKey) {
        const retry = await execOrca(['plugin', 'open', match.pluginKey, '--panel', 'kimetsu-gallery', '--json'])
        if (retry.ok) return { ok: true }
      }
    } catch {
      // ignore parse error
    }
  }
  return { ok: false, message: res.stderr || '打开皮肤面板失败' }
}

function writeActiveSlotPackage(skin, useMotion) {
  const bgDir = join(ACTIVE_SLOT_DIR, 'backgrounds')
  const themesDir = join(ACTIVE_SLOT_DIR, 'themes')
  const termDir = join(ACTIVE_SLOT_DIR, 'terminal')
  mkdirSync(bgDir, { recursive: true })
  mkdirSync(themesDir, { recursive: true })
  mkdirSync(termDir, { recursive: true })

  const manifestPath = join(ACTIVE_SLOT_DIR, 'orca-plugin.json')
  const manifest = {
    manifestVersion: 2,
    id: 'kimetsu-active-theme',
    name: '鬼灭之刃 · 画廊联动皮肤',
    version: '1.0.0',
    execution: 'data',
    description: '由「鬼灭皮肤画廊」一键驱动的动态联动主题槽位：在设置里选一次后，即可通过底部状态栏画廊一键同时切换壁纸、动态刀光视频、输入框光效边框与终端配色。',
    engines: { orca: '>=1.4.246' },
    capabilities: [],
    contributes: {
      themes: [
        {
          id: 'kimetsu-active',
          title: '鬼灭 · 画廊联动皮肤 (一键热切换)',
          path: 'themes/active.json',
        },
      ],
      terminalThemes: [
        {
          id: 'kimetsu-active-term',
          title: '鬼灭 · 画廊联动终端 (一键热切换)',
          path: 'terminal/active.json',
        },
      ],
    },
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))

  copyFileSync(join(PLUGIN_ROOT, skin.bgImage), join(bgDir, 'active.jpg'))
  const activeMp4Path = join(bgDir, 'active.mp4')
  const attachVideo = Boolean(useMotion && skin.hasVideo && skin.bgVideo)
  if (attachVideo) {
    copyFileSync(join(PLUGIN_ROOT, skin.bgVideo), activeMp4Path)
  } else if (existsSync(activeMp4Path)) {
    rmSync(activeMp4Path, { force: true })
  }

  const appObj = JSON.parse(readFileSync(join(PLUGIN_ROOT, skin.themeFile), 'utf8'))
  appObj.background = {
    path: 'backgrounds/active.jpg',
    ...(attachVideo ? { videoPath: 'backgrounds/active.mp4' } : {}),
    opacity: 1,
    size: 'cover',
    position: skin.position,
  }
  writeFileSync(join(themesDir, 'active.json'), JSON.stringify(appObj, null, 2))
  copyFileSync(join(PLUGIN_ROOT, skin.terminalFile), join(termDir, 'active.json'))
}

async function ensureActiveSlotInstalled(defaultSkin, useMotion) {
  try {
    const listRes = await execOrca(['plugin', 'list', '--json'])
    if (listRes.ok) {
      const parsed = JSON.parse(listRes.stdout)
      const list = Array.isArray(parsed?.result?.plugins) ? parsed.result.plugins : []
      const exists = list.some((p) => String(p?.pluginKey || '').endsWith('.kimetsu-active-theme'))
      if (exists && existsSync(join(ACTIVE_SLOT_DIR, 'orca-plugin.json'))) {
        return
      }
    }
    writeActiveSlotPackage(defaultSkin, useMotion)
    await execOrca(['plugin', 'install', ACTIVE_SLOT_DIR, '--json'])
  } catch {
    // non-fatal; user clicking any card will also bootstrap and install it
  }
}

let activeCleanup = null

export async function deactivate() {
  if (typeof activeCleanup === 'function') {
    const fn = activeCleanup
    activeCleanup = null
    try {
      fn()
    } catch {
      // ignore cleanup failures during worker shutdown
    }
  }
}

export default async function activate(orca) {
  let activeSkinId = 'kimetsu-giyu-iterm2-mark'
  let motionEnabled = true
  let autoSwitchWorkspace = true
  let workspaceBindings = {}
  let currentWorkspace = null
  let lastObservedWorkspaceKey = ''
  let switchDebounceTimer = null
  let applyChain = Promise.resolve()

  try {
    const saved = await orca.storage.get(ACTIVE_SKIN_KEY)
    if (typeof saved === 'string' && SKINS.some((s) => s.id === saved)) {
      activeSkinId = saved
    }
    const savedMotion = await orca.storage.get(MOTION_MODE_KEY)
    if (typeof savedMotion === 'boolean') {
      motionEnabled = savedMotion
    }
    const savedAuto = await orca.storage.get(AUTO_SWITCH_KEY)
    if (typeof savedAuto === 'boolean') {
      autoSwitchWorkspace = savedAuto
    }
    const savedBindings = await orca.storage.get(WORKSPACE_BINDINGS_KEY)
    if (savedBindings && typeof savedBindings === 'object' && !Array.isArray(savedBindings)) {
      const clean = {}
      for (const [wsKey, skinVal] of Object.entries(savedBindings)) {
        if (typeof wsKey === 'string' && typeof skinVal === 'string' && SKINS.some((s) => s.id === skinVal)) {
          clean[wsKey] = skinVal
        }
      }
      workspaceBindings = clean
    }
  } catch {
    // ignore storage read failures on first run
  }

  const refreshCurrentWorkspace = async () => {
    if (!orca.host.has('workspace.readContext')) return currentWorkspace
    try {
      const ctx = await orca.host.call('workspace.readContext')
      const norm = normalizeWorkspace(ctx)
      if (norm) currentWorkspace = norm
    } catch {
      // ignore if permission not granted or no focused workspace
    }
    return currentWorkspace
  }

  const broadcastState = () => {
    try {
      orca.panels.post('kimetsu.state', toStrictJson({
        activeSkinId,
        motionEnabled,
        autoSwitchWorkspace,
        currentWorkspace,
        workspaceBindings,
      }))
    } catch {
      // ignore if no panel open
    }
  }

  const updateStatusBar = async () => {
    const current = SKINS.find((s) => s.id === activeSkinId) || SKINS[0]
    const motionBadge = current.hasVideo && motionEnabled ? '✦' : '⚔'
    const wsNote = currentWorkspace && workspaceBindings[currentWorkspace.key]
      ? `｜已绑定工作区：${currentWorkspace.displayName}`
      : ''
    try {
      await orca.host.call('statusBar.update', {
        id: 'kimetsu-skin-pill',
        text: `${motionBadge} ${current.shortName}`,
        icon: 'layers',
        tone: 'accent',
        tooltip: `当前皮肤：${current.title}${wsNote}（点击打开鬼灭皮肤画廊一键热切换）`,
        visible: true,
      })
    } catch {
      // ignore status bar errors outside desktop
    }
  }

  const runApplySkin = async (skinId, useMotion = motionEnabled) => {
    const skin = SKINS.find((s) => s.id === skinId)
    if (!skin) {
      return { ok: false, message: `未找到皮肤：${skinId}` }
    }

    try {
      writeActiveSlotPackage(skin, useMotion)
      const installRes = await execOrca(['plugin', 'install', ACTIVE_SLOT_DIR, '--json'])
      if (!installRes.ok) {
        return toStrictJson({
          ok: false,
          message: `热切换失败：${(installRes.stderr || installRes.stdout || 'unknown error').slice(0, 160)}`,
        })
      }

      activeSkinId = skin.id
      motionEnabled = Boolean(useMotion)
      try {
        await orca.storage.set(ACTIVE_SKIN_KEY, activeSkinId)
        await orca.storage.set(MOTION_MODE_KEY, motionEnabled)
      } catch {
        // ignore storage errors
      }
      await updateStatusBar()
      broadcastState()

      const modeTag = skin.hasVideo && motionEnabled ? '（动态刀光已启用）' : '（2.5K 静态壁纸）'
      return toStrictJson({
        ok: true,
        skinId: skin.id,
        title: skin.title,
        hasVideo: Boolean(skin.hasVideo && motionEnabled),
        message: `已热切换：${skin.title}${modeTag}`,
      })
    } catch (err) {
      return toStrictJson({
        ok: false,
        message: `切换失败：${err instanceof Error ? err.message : String(err)}`,
      })
    }
  }

  // Serialize hot-swap writes so rapid workspace/card clicks never race each other
  const applySkin = (skinId, useMotion = motionEnabled) => {
    const next = applyChain.then(() => runApplySkin(skinId, useMotion))
    applyChain = next.catch(() => {})
    return next
  }

  const bindWorkspaceSkin = async (skinId) => {
    await refreshCurrentWorkspace()
    if (!currentWorkspace) {
      return toStrictJson({ ok: false, message: '当前没有聚焦的工作区，请先打开任意工作区后再绑定' })
    }
    const wsKey = currentWorkspace.key
    const wsName = currentWorkspace.displayName

    if (!skinId) {
      const next = { ...workspaceBindings }
      delete next[wsKey]
      workspaceBindings = next
      try {
        await orca.storage.set(WORKSPACE_BINDINGS_KEY, workspaceBindings)
      } catch {
        // ignore
      }
      await updateStatusBar()
      broadcastState()
      return toStrictJson({ ok: true, message: `已取消工作区「${wsName}」的皮肤绑定` })
    }

    const skin = SKINS.find((s) => s.id === skinId)
    if (!skin) {
      return toStrictJson({ ok: false, message: `未找到皮肤：${skinId}` })
    }

    workspaceBindings = { ...workspaceBindings, [wsKey]: skin.id }
    try {
      await orca.storage.set(WORKSPACE_BINDINGS_KEY, workspaceBindings)
    } catch {
      // ignore
    }

    if (activeSkinId !== skin.id) {
      const applied = await applySkin(skin.id, motionEnabled)
      if (!applied.ok) return applied
    } else {
      await updateStatusBar()
      broadcastState()
    }

    return toStrictJson({
      ok: true,
      skinId: skin.id,
      workspace: currentWorkspace,
      message: `已绑定：工作区「${wsName}」→ ${skin.shortName}（切换工作区时将自动切肤）`,
    })
  }

  const cycleNextSkin = async () => {
    const idx = SKINS.findIndex((s) => s.id === activeSkinId)
    const next = SKINS[(idx + 1 + SKINS.length) % SKINS.length]
    return await applySkin(next.id, motionEnabled)
  }

  // Listen to workspace focus changes for automatic per-workspace skin switching
  const wsEvent = orca.events.on('workspace.changed', (payload) => {
    const norm = normalizeWorkspace(payload?.context)
    if (!norm) return
    const changed = norm.key !== lastObservedWorkspaceKey
    currentWorkspace = norm
    if (!changed) return

    lastObservedWorkspaceKey = norm.key
    void updateStatusBar()
    broadcastState()

    if (!autoSwitchWorkspace) return
    const targetSkinId = workspaceBindings[norm.key]
    if (!targetSkinId || targetSkinId === activeSkinId) return

    if (switchDebounceTimer) clearTimeout(switchDebounceTimer)
    switchDebounceTimer = setTimeout(() => {
      switchDebounceTimer = null
      if (currentWorkspace?.key === norm.key && workspaceBindings[norm.key] === targetSkinId && targetSkinId !== activeSkinId) {
        void applySkin(targetSkinId, motionEnabled)
      }
    }, 280)
  })

  const listHandler = orca.panels.handle('kimetsu.list', async () => {
    await refreshCurrentWorkspace()
    const items = SKINS.map((s) => ({
      id: s.id,
      shortName: s.shortName,
      title: s.title,
      subtitle: s.subtitle,
      breathing: s.breathing,
      accent: s.accent,
      ring: s.ring,
      secondary: s.secondary,
      bgColor: s.bgColor,
      hasVideo: s.hasVideo,
      thumb: s.thumb,
    }))
    return toStrictJson({
      activeSkinId,
      motionEnabled,
      autoSwitchWorkspace,
      currentWorkspace,
      workspaceBindings,
      canApply: true,
      skins: items,
    })
  })

  const applyHandler = orca.panels.handle('kimetsu.apply', async (input) => {
    const req = input && typeof input === 'object' ? input : {}
    const skinId = typeof req.skinId === 'string' ? req.skinId : activeSkinId
    const useMotion = typeof req.motionEnabled === 'boolean' ? req.motionEnabled : motionEnabled
    return await applySkin(skinId, useMotion)
  })

  const bindHandler = orca.panels.handle('kimetsu.bindWorkspace', async (input) => {
    const req = input && typeof input === 'object' ? input : {}
    const skinId = typeof req.skinId === 'string' ? req.skinId : null
    return await bindWorkspaceSkin(skinId)
  })

  const autoSwitchHandler = orca.panels.handle('kimetsu.setAutoSwitch', async (input) => {
    const req = input && typeof input === 'object' ? input : {}
    autoSwitchWorkspace = typeof req.enabled === 'boolean' ? req.enabled : !autoSwitchWorkspace
    try {
      await orca.storage.set(AUTO_SWITCH_KEY, autoSwitchWorkspace)
    } catch {
      // ignore
    }
    broadcastState()
    return toStrictJson({
      ok: true,
      autoSwitchWorkspace,
      message: autoSwitchWorkspace ? '已开启：切换工作区时自动换肤' : '已暂停：切换工作区不再自动换肤',
    })
  })

  const toggleMotionHandler = orca.panels.handle('kimetsu.setMotion', async (input) => {
    const req = input && typeof input === 'object' ? input : {}
    const nextMotion = typeof req.motionEnabled === 'boolean' ? req.motionEnabled : !motionEnabled
    motionEnabled = nextMotion
    try {
      await orca.storage.set(MOTION_MODE_KEY, motionEnabled)
    } catch {
      // ignore
    }
    const current = SKINS.find((s) => s.id === activeSkinId)
    if (current?.hasVideo) {
      return await applySkin(activeSkinId, motionEnabled)
    }
    await updateStatusBar()
    broadcastState()
    return toStrictJson({ ok: true, motionEnabled, message: motionEnabled ? '已开启动态刀光视频' : '已切换为省电静态壁纸' })
  })

  const openCmd = orca.commands.register('kimetsu-skins.open', async () => {
    await openSkinPanel()
  })

  const nextCmd = orca.commands.register('kimetsu-skins.next', async () => {
    await cycleNextSkin()
  })

  const bindCmd = orca.commands.register('kimetsu-skins.bind-workspace', async () => {
    return await bindWorkspaceSkin(activeSkinId)
  })

  const applyGiyuCmd = orca.commands.register('kimetsu-skins.giyu-mark', async () => {
    await applySkin('kimetsu-giyu-iterm2-mark', motionEnabled)
  })

  const applyTanjiroCmd = orca.commands.register('kimetsu-skins.tanjiro-dawn', async () => {
    await applySkin('kimetsu-tanjiro-dawn', motionEnabled)
  })

  await refreshCurrentWorkspace()
  if (currentWorkspace) lastObservedWorkspaceKey = currentWorkspace.key
  await updateStatusBar()
  const initialSkin = SKINS.find((s) => s.id === activeSkinId) || SKINS[0]
  void ensureActiveSlotInstalled(initialSkin, motionEnabled)

  const cleanup = () => {
    if (switchDebounceTimer) {
      clearTimeout(switchDebounceTimer)
      switchDebounceTimer = null
    }
    wsEvent.dispose()
    listHandler.dispose()
    applyHandler.dispose()
    bindHandler.dispose()
    autoSwitchHandler.dispose()
    toggleMotionHandler.dispose()
    openCmd.dispose()
    nextCmd.dispose()
    bindCmd.dispose()
    applyGiyuCmd.dispose()
    applyTanjiroCmd.dispose()
  }
  activeCleanup = cleanup

  return {
    dispose: cleanup,
  }
}
