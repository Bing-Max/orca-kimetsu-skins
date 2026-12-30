(() => {
  const gridEl = document.getElementById('grid')
  const toastEl = document.getElementById('toast')
  const motionBtn = document.getElementById('motionToggle')
  const motionLabel = document.getElementById('motionLabel')

  let state = {
    activeSkinId: '',
    motionEnabled: true,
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
    }, 3200)
  }

  function updateMotionButton() {
    if (!motionBtn || !motionLabel) return
    motionBtn.classList.toggle('active', state.motionEnabled)
    motionLabel.textContent = state.motionEnabled ? '动态刀光 开' : '静态省电'
  }

  function render() {
    updateMotionButton()
    if (!gridEl) return
    if (!state.skins.length) {
      gridEl.innerHTML = '<div class="ks-loading">未发现可用皮肤</div>'
      return
    }
    gridEl.innerHTML = ''
    for (const skin of state.skins) {
      const isActive = skin.id === state.activeSkinId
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

      if (isActive) {
        const curBadge = document.createElement('span')
        curBadge.className = 'ks-badge current'
        curBadge.textContent = '使用中'
        badges.appendChild(curBadge)
      }
      cover.appendChild(badges)

      // Mini preview of the glowing composer border matched to this wallpaper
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

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'ks-apply-btn'
      btn.disabled = Boolean(state.busyId)
      btn.textContent = isBusy ? '切换中…' : isActive ? '已应用' : '一键切换'

      body.appendChild(info)
      body.appendChild(btn)

      card.appendChild(cover)
      card.appendChild(body)

      card.addEventListener('click', () => {
        if (!state.busyId) applySkin(skin.id)
      })

      gridEl.appendChild(card)
    }
  }

  async function requestWorker(name, input) {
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

  if (motionBtn) {
    motionBtn.addEventListener('click', async () => {
      if (state.busyId) return
      const next = !state.motionEnabled
      state.motionEnabled = next
      updateMotionButton()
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

  if (window.orca?.onMessage) {
    window.orca.onMessage('kimetsu.state', (payload) => {
      if (payload && typeof payload === 'object') {
        if (typeof payload.activeSkinId === 'string') state.activeSkinId = payload.activeSkinId
        if (typeof payload.motionEnabled === 'boolean') state.motionEnabled = payload.motionEnabled
        render()
      }
    })
  }

  async function init() {
    try {
      const data = await requestWorker('kimetsu.list', {})
      if (data && typeof data === 'object') {
        state.activeSkinId = data.activeSkinId || ''
        state.motionEnabled = data.motionEnabled !== false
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
