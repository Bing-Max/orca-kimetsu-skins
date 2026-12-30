(() => {
  const gridEl = document.getElementById('grid')
  const toastEl = document.getElementById('toast')
  const motionBtn = document.getElementById('motionToggle')
  const motionLabel = document.getElementById('motionLabel')
  const wsNameEl = document.getElementById('wsName')
  const wsBoundTagEl = document.getElementById('wsBoundTag')
  const wsUnbindBtn = document.getElementById('wsUnbindBtn')
  const autoSwitchBtn = document.getElementById('autoSwitchToggle')
  const autoSwitchLabel = document.getElementById('autoSwitchLabel')

  let state = {
    activeSkinId: '',
    motionEnabled: true,
    autoSwitchWorkspace: true,
    currentWorkspace: null,
    workspaceBindings: {},
    canApply: true,
    skins: [],
    busyId: '',
  }

  let toastTimer = null

  function showToast(msg, isError = false) {
    if (!toastEl) return
    toastEl.textContent = msg
    toastEl.classList.remove('hidden', 'error')
    if (isError) toastEl.classList.add('error')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden')
    }, 3400)
  }

  function currentBoundSkinId() {
    const key = state.currentWorkspace?.key
    if (!key) return ''
    return state.workspaceBindings?.[key] || ''
  }

  function updateHeaderControls() {
    if (motionBtn && motionLabel) {
      motionBtn.classList.toggle('active', state.motionEnabled)
      motionLabel.textContent = state.motionEnabled ? '动态刀光 开' : '静态省电'
    }
    if (autoSwitchBtn && autoSwitchLabel) {
      autoSwitchBtn.classList.toggle('active', state.autoSwitchWorkspace)
      autoSwitchLabel.textContent = state.autoSwitchWorkspace ? '切区换肤 开' : '切区换肤 关'
    }
    if (wsNameEl) {
      wsNameEl.textContent = state.currentWorkspace?.displayName || '未聚焦工作区'
      wsNameEl.title = state.currentWorkspace
        ? `${state.currentWorkspace.displayName}${state.currentWorkspace.branch ? ` (${state.currentWorkspace.branch})` : ''}`
        : ''
    }
    const boundId = currentBoundSkinId()
    const boundSkin = state.skins.find((s) => s.id === boundId)
    if (wsBoundTagEl) {
      if (boundSkin) {
        wsBoundTagEl.textContent = `已绑 ${boundSkin.shortName}`
        wsBoundTagEl.classList.remove('hidden')
      } else {
        wsBoundTagEl.classList.add('hidden')
      }
    }
    if (wsUnbindBtn) {
      wsUnbindBtn.classList.toggle('hidden', !boundSkin)
    }
  }

  function render() {
    updateHeaderControls()
    if (!gridEl) return
    if (!state.skins.length) {
      gridEl.innerHTML = '<div class="ks-loading">未发现可用皮肤</div>'
      return
    }
    const boundId = currentBoundSkinId()
    gridEl.innerHTML = ''

    for (const skin of state.skins) {
      const isActive = skin.id === state.activeSkinId
      const isBound = skin.id === boundId
      const isBusy = skin.id === state.busyId

      const card = document.createElement('div')
      card.className = `ks-card${isActive ? ' active' : ''}`
      card.style.setProperty('--card-accent', skin.accent)
      card.style.setProperty('--card-ring', skin.ring)

      const cover = document.createElement('div')
      cover.className = 'ks-cover'
      if (skin.thumb) {
        cover.style.backgroundImage = `url("${skin.thumb}")`
      } else {
        cover.style.background = skin.bgColor
      }

      const badges = document.createElement('div')
      badges.className = 'ks-badges'

      const leftBadge = document.createElement('span')
      leftBadge.className = `ks-badge${skin.hasVideo ? ' live' : ''}`
      leftBadge.textContent = skin.hasVideo
        ? (state.motionEnabled ? '✦ 动态刀光 MP4' : '静态 2.5K 壁纸')
        : '2.5K 全屏壁纸'
      badges.appendChild(leftBadge)

      const rightBadges = document.createElement('div')
      rightBadges.className = 'ks-badges-right'
      if (isBound) {
        const b = document.createElement('span')
        b.className = 'ks-badge bound'
        b.textContent = '本区专属'
        rightBadges.appendChild(b)
      }
      if (isActive) {
        const curBadge = document.createElement('span')
        curBadge.className = 'ks-badge current'
        curBadge.textContent = '使用中'
        rightBadges.appendChild(curBadge)
      }
      badges.appendChild(rightBadges)
      cover.appendChild(badges)

      const miniComposer = document.createElement('div')
      miniComposer.className = 'ks-mini-composer'
      const miniText = document.createElement('span')
      miniText.textContent = skin.breathing
      const miniSend = document.createElement('span')
      miniSend.className = 'ks-mini-send'
      miniSend.textContent = '↑'
      miniComposer.appendChild(miniText)
      miniComposer.appendChild(miniSend)
      cover.appendChild(miniComposer)

      const body = document.createElement('div')
      body.className = 'ks-body'

      const info = document.createElement('div')
      info.className = 'ks-info'
      const name = document.createElement('div')
      name.className = 'ks-name'
      name.textContent = skin.title
      const desc = document.createElement('div')
      desc.className = 'ks-desc'
      desc.textContent = skin.subtitle
      info.appendChild(name)
      info.appendChild(desc)

      const actions = document.createElement('div')
      actions.className = 'ks-actions'

      const bindBtn = document.createElement('button')
      bindBtn.type = 'button'
      bindBtn.className = `ks-bind-btn${isBound ? ' is-bound' : ''}`
      bindBtn.disabled = Boolean(state.busyId) || !state.currentWorkspace
      bindBtn.textContent = isBound ? '已绑本区' : '绑本区'
      bindBtn.title = isBound
        ? '点击取消当前工作区的专属皮肤绑定'
        : '绑定到当前工作区：以后切回此工作区时自动应用该皮肤'
      bindBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        if (!state.busyId) bindWorkspace(isBound ? null : skin.id)
      })

      const applyBtn = document.createElement('button')
      applyBtn.type = 'button'
      applyBtn.className = 'ks-apply-btn'
      applyBtn.disabled = Boolean(state.busyId)
      applyBtn.textContent = isBusy ? '切换中…' : isActive ? '已应用' : '切换'
      applyBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        if (!state.busyId) applySkin(skin.id)
      })

      actions.appendChild(bindBtn)
      actions.appendChild(applyBtn)

      body.appendChild(info)
      body.appendChild(actions)

      card.appendChild(cover)
      card.appendChild(body)

      card.addEventListener('click', () => {
        if (!state.busyId) applySkin(skin.id)
      })

      gridEl.appendChild(card)
    }
  }

  async function requestWorker(name, input) {
    if (window.orca?.plugin?.request) {
      return await window.orca.plugin.request(name, input, { timeoutMs: 20000 })
    }
    if (window.orca?.request) {
      return await window.orca.request(name, input)
    }
    if (window.orca?.host?.call) {
      const res = await window.orca.host.call('plugin.request', { name, input })
      return res?.output
    }
    throw new Error('Orca panel bridge unavailable')
  }

  async function applySkin(skinId) {
    state.busyId = skinId
    render()
    try {
      const res = await requestWorker('kimetsu.apply', {
        skinId,
        motionEnabled: state.motionEnabled,
      })
      if (res?.ok) {
        state.activeSkinId = skinId
        showToast(res.message || '皮肤切换成功')
      } else {
        showToast(res?.message || '皮肤切换失败', true)
      }
    } catch (err) {
      showToast(`切换失败：${err?.message || String(err)}`, true)
    } finally {
      state.busyId = ''
      render()
    }
  }

  async function bindWorkspace(skinId) {
    state.busyId = skinId || '__unbind__'
    render()
    try {
      const res = await requestWorker('kimetsu.bindWorkspace', { skinId })
      if (res?.ok) {
        const wsKey = state.currentWorkspace?.key
        if (wsKey) {
          if (skinId) {
            state.workspaceBindings = { ...state.workspaceBindings, [wsKey]: skinId }
            state.activeSkinId = skinId
          } else {
            const next = { ...state.workspaceBindings }
            delete next[wsKey]
            state.workspaceBindings = next
          }
        }
        showToast(res.message || (skinId ? '工作区绑定成功' : '已解除绑定'))
      } else {
        showToast(res?.message || '工作区绑定失败', true)
      }
    } catch (err) {
      showToast(`操作失败：${err?.message || String(err)}`, true)
    } finally {
      state.busyId = ''
      render()
    }
  }

  if (motionBtn) {
    motionBtn.addEventListener('click', async () => {
      if (state.busyId) return
      const next = !state.motionEnabled
      state.motionEnabled = next
      updateHeaderControls()
      try {
        const res = await requestWorker('kimetsu.setMotion', { motionEnabled: next })
        if (res?.ok) {
          showToast(res.message || (next ? '已开启动态刀光' : '已切换为静态壁纸'))
        } else {
          showToast(res?.message || '切换失败', true)
        }
      } catch (err) {
        showToast(`切换失败：${err?.message || String(err)}`, true)
      }
      render()
    })
  }

  if (autoSwitchBtn) {
    autoSwitchBtn.addEventListener('click', async () => {
      if (state.busyId) return
      const next = !state.autoSwitchWorkspace
      state.autoSwitchWorkspace = next
      updateHeaderControls()
      try {
        const res = await requestWorker('kimetsu.setAutoSwitch', { enabled: next })
        if (res?.ok) {
          showToast(res.message || (next ? '已开启切区自动换肤' : '已关闭切区自动换肤'))
        }
      } catch (err) {
        showToast(`切换失败：${err?.message || String(err)}`, true)
      }
      render()
    })
  }

  if (wsUnbindBtn) {
    wsUnbindBtn.addEventListener('click', () => {
      if (!state.busyId) bindWorkspace(null)
    })
  }

  function handleStatePush(payload) {
    if (payload && typeof payload === 'object') {
      if (typeof payload.activeSkinId === 'string') state.activeSkinId = payload.activeSkinId
      if (typeof payload.motionEnabled === 'boolean') state.motionEnabled = payload.motionEnabled
      if (typeof payload.autoSwitchWorkspace === 'boolean') state.autoSwitchWorkspace = payload.autoSwitchWorkspace
      if ('currentWorkspace' in payload) state.currentWorkspace = payload.currentWorkspace || null
      if (payload.workspaceBindings && typeof payload.workspaceBindings === 'object') {
        state.workspaceBindings = payload.workspaceBindings
      }
      render()
    }
  }

  if (window.orca?.plugin?.on) {
    window.orca.plugin.on('kimetsu.state', handleStatePush)
  } else if (window.orca?.onMessage) {
    window.orca.onMessage('kimetsu.state', handleStatePush)
  }

  async function init() {
    try {
      const data = await requestWorker('kimetsu.list', {})
      if (data && typeof data === 'object') {
        state.activeSkinId = data.activeSkinId || ''
        state.motionEnabled = data.motionEnabled !== false
        state.autoSwitchWorkspace = data.autoSwitchWorkspace !== false
        state.currentWorkspace = data.currentWorkspace || null
        state.workspaceBindings = data.workspaceBindings || {}
        state.canApply = data.canApply !== false
        state.skins = Array.isArray(data.skins) ? data.skins : []
      }
      render()
    } catch (err) {
      if (gridEl) {
        gridEl.innerHTML = `<div class="ks-loading">加载失败：${err?.message || String(err)}</div>`
      }
    }
  }

  init()
})()
