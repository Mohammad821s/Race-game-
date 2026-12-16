import {ring} from './controls.js'
import {album} from './album.js'

const trackGroups = {
  garage: [19], marina: [2, 3], spring: [4, 5, 6], desert: [7, 8, 9],
  winter: [10, 11], autumn: [12, 13], summer: [14, 15, 16],
  italy: [17, 18], uk: [17, 18], final: [20]
}

function loadPreferences() {
  try {
    return JSON.parse(localStorage.getItem('rushAudio')) ?? {}
  } catch {
    return {}
  }
}

const saved = loadPreferences()
const gain = (value, fallback) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback
const preferences = {
  auto: saved.auto !== false,
  music: gain(saved.music, .36),
  game: gain(saved.game, .85),
  muted: saved.muted === true,
  paused: saved.paused === true,
  track: album.some(track => track.number === saved.track) ? saved.track : 19
}
const audio = new Audio()
audio.preload = 'none'
let theme = 'garage', playingTrack, activated = false, musicGain
let position = 0
const get = id => document.getElementById(id)

function save() {
  try { localStorage.setItem('rushAudio', JSON.stringify(preferences)) } catch {}
}

function update() {
  get('musicAuto').setAttribute('aria-checked', String(preferences.auto))
  get('album').hidden = preferences.auto
  get('musicTitle').textContent = playingTrack?.title || 'Soundtrack'
  const silent = preferences.paused || audio.paused
  get('musicPlay').classList.toggle('playing', !silent)
  get('musicPlay').setAttribute('aria-label', silent ? 'Play' : 'Pause')
  for (const button of get('album').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.track) === playingTrack?.number))
  }
}

function play() {
  if (!activated || preferences.paused || !playingTrack || !preferences.music) return
  audio.play().catch(error => {
    if (error.name === 'NotAllowedError') get('musicStatus').textContent = 'Press Play to enable music.'
  })
}

function select(number) {
  const track = album.find(item => item.number === number)
  if (track !== playingTrack) {
    playingTrack = track
    audio.src = 'music/' + track.file
    get('musicStatus').textContent = ''
  }
  play()
  update()
}

function sequence() {
  return trackGroups[theme] || trackGroups.marina
}

function updateVolume() {
  if (musicGain) musicGain.gain.value = preferences.music
  else audio.volume = preferences.music
  if (!preferences.music) audio.pause()
  else play()
}

export function soundtrack({onGameVolume, onMasterMute}) {
  function setMuted(value) {
    preferences.muted = value
    onMasterMute(value)
    save()
  }

  function unlock() {
    activated = true
    play()
  }

  document.addEventListener('pointerdown', unlock, {capture: true})
  document.addEventListener('keydown', unlock, {capture: true})
  for (const event of ['play', 'playing', 'pause']) audio.addEventListener(event, update)
  // The play button carries a ring while a track is on its way.
  const wait = on => {
    const button = get('musicPlay')
    if (on) ring(button, null)
    else button.querySelector('.ring')?.remove()
  }
  for (const event of ['waiting', 'loadstart']) audio.addEventListener(event, () => wait(activated && !preferences.paused))
  for (const event of ['playing', 'pause', 'error']) audio.addEventListener(event, () => wait(false))
  audio.addEventListener('playing', () => { get('musicStatus').textContent = '' })
  audio.addEventListener('error', () => { get('musicStatus').textContent = 'Track unavailable. Try Play again.' })
  audio.addEventListener('ended', () => {
    if (preferences.auto) {
      position = (position + 1) % sequence().length
      select(sequence()[position])
    } else {
      preferences.paused = true
      save()
      update()
    }
  })

  for (const track of album) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.track = track.number
    const number = document.createElement('span')
    number.textContent = String(track.number)
    number.className = 'track-number'
    const label = document.createElement('span')
    label.textContent = track.title
    const group = document.createElement('small')
    group.textContent = track.theme
    button.append(number, label, group)
    button.onclick = () => {
      activated = true
      preferences.track = track.number
      preferences.paused = false
      save()
      select(track.number)
    }
    get('album').append(button)
  }
  get('musicAuto').onclick = () => {
    activated = true
    preferences.auto = !preferences.auto
    if (preferences.auto) select(sequence()[position])
    else {
      preferences.track = playingTrack.number
      update()
    }
    save()
  }
  get('musicPlay').onclick = () => {
    activated = true
    if (audio.error) audio.load()
    preferences.paused = !audio.paused
    if (preferences.paused) audio.pause()
    else play()
    save()
    update()
  }
  get('musicPrev').onclick = () => change(-1)
  get('musicNext').onclick = () => change(1)

  function change(delta) {
    activated = true
    preferences.paused = false
    if (preferences.auto) {
      position = (position + delta + sequence().length) % sequence().length
      select(sequence()[position])
    } else {
      const index = album.indexOf(playingTrack)
      preferences.track = album[(index + delta + album.length) % album.length].number
      select(preferences.track)
    }
    save()
  }
  function settings(container) {
    for (const [key, label] of [['game', 'Engine and effects'], ['music', 'Music']]) {
      const row = document.createElement('label')
      row.className = 'field volume-row'
      const name = document.createElement('span')
      name.textContent = label
      const slider = document.createElement('input')
      slider.type = 'range'
      slider.min = '0'
      slider.max = '100'
      slider.step = '1'
      slider.value = Math.round(preferences[key] * 100)
      slider.setAttribute('aria-label', label + ' volume')
      const value = document.createElement('output')
      const show = () => {
        value.textContent = slider.value + '%'
        slider.style.setProperty('--at', slider.value + '%')
      }
      show()
      slider.oninput = () => {
        preferences[key] = Number(slider.value) / 100
        show()
        if (key === 'game') onGameVolume(preferences.game)
        else updateVolume()
        save()
      }
      row.append(name, slider, value)
      container.append(row)
    }
  }

  updateVolume()
  select(preferences.auto ? sequence()[0] : preferences.track)
  onGameVolume(preferences.game)
  onMasterMute(preferences.muted)
  return {
    unlock, settings,
    title:()=>playingTrack?.title||"Off",
    toggleMute: () => setMuted(!preferences.muted),
    connect(context) {
      if (musicGain) return
      const source = context.createMediaElementSource(audio)
      musicGain = context.createGain()
      source.connect(musicGain).connect(context.destination)
      audio.volume = 1
      updateVolume()
    },
    setTheme(next) {
      if (theme === next) return
      theme = next
      position = 0
      if (preferences.auto) select(sequence()[0])
    }
  }
}
