const selector = 'button, a[href], input[type="range"], summary'
const available = element => !element.disabled && !element.closest('[inert]') &&
  element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible'

export function menuPad(root) {
  let direction = '', repeatAt = 0
  return (gamepad, pressed, tap, initial) => {
    const x = gamepad.axes[0] || 0
    const y = gamepad.axes[1] || 0
    const dx = Number(pressed[15] || x > .55) - Number(pressed[14] || x < -.55)
    const dy = Number(pressed[13] || y > .55) - Number(pressed[12] || y < -.55)
    const next = Math.abs(y) > Math.abs(x) && dy ? [0, dy] : dx ? [dx, 0] : [0, dy]
    const now = performance.now()
    if (!dx && !dy) direction = ''
    const moving = (dx || dy) && (direction !== next.join() || now >= repeatAt)
    if (!moving && !tap(0)) return
    const scope = root()
    const choices = [...scope.querySelectorAll(selector)].filter(available)
    const current = document.activeElement
    if (!choices.includes(current)) {
      const preferred = typeof initial === 'string' ? scope.querySelector(initial) : null
      ;(choices.includes(preferred) ? preferred : choices[0])?.focus()
      return
    }
    document.body.classList.add('pad-nav')
    const focus = button => {
      button.focus({preventScroll:true})
      button.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    if (tap(0)) {
      if (current.type !== 'range') current.click()
      return
    }
    repeatAt = now + (direction === next.join() ? 130 : 340)
    direction = next.join()
    if (current.type === 'range' && next[0]) {
      current.value = Math.max(0, Math.min(100, Number(current.value) + next[0] * 5))
      current.dispatchEvent(new Event('input', {bubbles: true}))
      return
    }
    const link = next[0] ? next[0] > 0 ? 'padRight' : 'padLeft' : next[1] > 0 ? 'padDown' : 'padUp'
    const explicit = current.dataset[link]?.split(' ')
      .map(id => document.getElementById(id)).find(button => choices.includes(button))
    if (explicit) {
      focus(explicit)
      return
    }
    const rect = element => element.getBoundingClientRect()
    const base = rect(current)
    let best, score = Infinity
    for (const element of choices) {
      if (element === current) continue
      const box = rect(element)
      const deltaX = (box.left + box.right - base.left - base.right) / 2
      const deltaY = (box.top + box.bottom - base.top - base.bottom) / 2
      const forward = deltaX * next[0] + deltaY * next[1]
      const sideways = Math.abs(deltaX * next[1] + deltaY * next[0])
      if (forward < 6) continue
      const cost = forward + sideways * 3 + sideways / forward * 24
      if (cost < score) { best = element; score = cost }
    }
    if (best) focus(best)
    else {
      const index = choices.indexOf(current)
      const offset = next[0] || next[1]
      focus(choices[(index + offset + choices.length) % choices.length])
    }
  }
}
