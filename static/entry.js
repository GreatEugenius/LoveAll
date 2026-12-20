(() => {
  const body = document.body
  const cover = document.querySelector('.cover')
  const button = cover.querySelector('.enter')
  const book = document.querySelector('.book')
  const ball = document.querySelector('.flight')
  const court = document.querySelector('.court')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame, finishTimer

  function finish() {
    cancelAnimationFrame(frame)
    clearTimeout(finishTimer)
    ball.hidden = true
    cover.hidden = true
    body.classList.remove('at-cover', 'entering')
    book.inert = false
    document.querySelector('main').focus({preventScroll:true})
  }

  function showPage() {
    if (location.hash === '#read') {
      finish()
    } else {
      cancelAnimationFrame(frame)
      clearTimeout(finishTimer)
      ball.hidden = true
      window.scrollTo(0, 0)
      body.classList.remove('entering')
      body.classList.add('at-cover')
      book.inert = true
      cover.inert = false
      cover.hidden = false
    }
  }

  function enter() {
    if (!body.classList.contains('at-cover')) return
    history.replaceState(history.state, '', '#read')
    if (reduced.matches) {
      finish()
      return
    }
    if (!court) {
      // Custom artwork has no court coordinates. Keep the text and image transition.
      body.classList.replace('at-cover','entering')
      cover.inert = true
      book.inert = false
      finishTimer = setTimeout(finish, 1645)
      return
    }

    // Measure the court before the entrance transforms start.
    const area = court.getBoundingClientRect()
    const start = cover.querySelector('.origin').getBoundingClientRect()
    const d = parseFloat(getComputedStyle(cover.querySelector('.tennis')).width)
    const x = start.right - d/2
    const y = start.bottom - d/2
    const k = area.width / 246
    const dx = area.left + 67*k - x
    const dy = area.top + 119*k - y
    const lift = Math.min(165, innerHeight*.19)
    const startTime = performance.now()
    body.classList.replace('at-cover','entering')
    cover.inert = true
    ball.hidden = false
    function animate(now) {
      const t = Math.max(0, Math.min(1,(now-startTime)/1220))
      const u = Math.min(1,t/.66)
      const v = Math.max(0,(t-.66)/.34)
      // First contact is at (67,119). The rebound follows the court's dotted arc.
      const cx = x + dx*u + (49*v + 5*v*v)*k
      const cy = y + dy*u - 4*lift*u*(1-u) + (-153*v + 58*v*v)*k
      const scale = (d + (11.6*k - d)*u)/24
      ball.style.transform = 'translate3d('+(cx-12)+'px,'+(cy-12)+'px,0) rotate('+(t*635)+'deg) scale('+scale+')'
      if (t >= .6) book.inert = false
      if (t < 1) frame = requestAnimationFrame(animate)
      else finishTimer = setTimeout(finish, 425)
    }
    animate(startTime)
  }

  // A gesture that began in the article list must stop at the top first.
  function atReadingTop() {
    return location.hash === '#read' && scrollY <= 0 &&
      !body.classList.contains('entering') && !book.inert
  }

  function returnToCover() {
    history.replaceState(history.state, '', location.pathname + location.search)
    showPage()
  }

  let lastWheel = -Infinity
  let lastScroll = -Infinity
  let upward = 0
  let armed = false
  window.addEventListener('scroll', () => {
    lastScroll = performance.now()
    armed = false
  }, {passive:true})
  window.addEventListener('wheel', event => {
    const now = performance.now()
    if (now - lastWheel > 200) {
      armed = atReadingTop() && now - lastScroll > 180
      upward = 0
    }
    lastWheel = now
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        event.deltaY > 0 || !atReadingTop()) armed = false
    if (!armed) return
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
    upward -= event.deltaY * unit
    if (upward >= 44) {
      armed = false
      returnToCover()
    }
  // Inspect the first wheel event before the browser scrolls to the boundary.
  }, {passive:false})

  let touch
  window.addEventListener('touchstart', event => {
    touch = atReadingTop() && event.touches.length === 1 ? event.touches[0] : null
  }, {passive:true})
  window.addEventListener('touchcancel', () => { touch = null })
  window.addEventListener('touchend', event => {
    const start = touch
    touch = null
    if (!start || event.touches.length || !atReadingTop()) return
    const end = event.changedTouches[0]
    const dy = end.clientY - start.clientY
    if (dy > 64 && dy > Math.abs(end.clientX - start.clientX) * 1.5) returnToCover()
  }, {passive:true})

  window.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || !atReadingTop()) return
    if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault()
      returnToCover()
      button.focus({preventScroll:true})
    }
  })
  button.addEventListener('click', enter)
  window.addEventListener('hashchange', showPage)
  window.addEventListener('pageshow', showPage)
  window.addEventListener('resize', () => {
    if (body.classList.contains('entering')) finish()
  })
  reduced.addEventListener('change', () => {
    if (reduced.matches && body.classList.contains('entering')) finish()
  })
  showPage()
})()
