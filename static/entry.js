(() => {
  const body = document.body
  const cover = document.querySelector('.cover')
  const button = cover.querySelector('.enter')
  const book = document.querySelector('.book')
  const ball = document.querySelector('.flight')
  const court = document.querySelector('.court')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const toggle = document.querySelector('.page-switch')
  const language = document.querySelector('.switchbar .lang')
  let flight, finishTimer, restingDot
  function setReading(reading) {
    toggle.setAttribute('aria-expanded', String(reading))
    toggle.setAttribute('aria-label', reading ? toggle.dataset.close : toggle.dataset.open)
    if (language) language.hash = reading ? 'read' : ''
    toggle.hidden = false
  }

  const mark = cover.querySelector('.mark')
  const word = mark.firstElementChild
  const origin = mark.querySelector('.origin')
  const dot = origin.querySelector('.tennis')
  const canAnimate = typeof book.animate === 'function'
  let rally, hoverTimer
  // Keep connected scripts intact. The original text remains the accessible title.
  const letters = []
  if (canAnimate && /^[A-Za-z0-9 .'-]+$/.test(word.textContent)) {
    const chars = Array.from(word.textContent)
    word.replaceChildren()
    for (const char of chars) {
      if (!/[A-Za-z0-9]/.test(char)) {
        word.append(char)
        continue
      }
      const letter = document.createElement('span')
      letter.className = 'letter'
      letter.textContent = char
      word.append(letter)
      letters.push(letter)
    }
  }

  function stopRally() {
    clearTimeout(hoverTimer)
    rally?.cancel()
    rally = null
    for (const letter of letters) letter.getAnimations().forEach(a => a.cancel())
  }

  // Measure actual ink heights so the ball meets both capitals and lowercase letters.
  function playRally(target, opening = false) {
    if (!letters.length || rally || reduced.matches || !body.classList.contains('at-cover')) return
    const style = getComputedStyle(mark)
    const em = parseFloat(style.fontSize)
    const pen = document.createElement('canvas').getContext('2d')
    if (!pen) return
    pen.font = style.fontSize + ' ' + style.fontFamily
    const rest = dot.getBoundingClientRect()
    const x0 = rest.left + rest.width / 2
    const scale = mark.getBoundingClientRect().width / parseFloat(style.width)
    const radius = parseFloat(getComputedStyle(dot).width) / 2
    const route = target ? [target] : [...new Set([0, .32, .67, 1].map(f =>
      letters[Math.round(f * (letters.length - 1))]))]
    const stops = route.map(letter => {
      const r = letter.getBoundingClientRect()
      const ink = pen.measureText(letter.textContent)
      return {x:(r.left + r.width/2 - x0)/scale, y:-(ink.actualBoundingBoxAscent || em*.58), letter}
    })

    // Parabolic arcs between contacts, then one small settling bounce at the full stop.
    const frames = []
    let prev = opening ? {x:stops[0].x - em*.48, y:-em*2.15} : {x:0,y:0}
    let time = 0
    function arc(next, ms, lift, fromRest = false) {
      for (let i = frames.length ? 1 : 0; i <= 24; i++) {
        const t = i/24
        const u = fromRest ? t*t : !next.letter ? 1-(1-t)**2 : t
        const x = prev.x + (next.x-prev.x)*u
        const y = prev.y + (next.y-prev.y)*t - 4*lift*t*(1-t)
        const spin = -32 + x/radius*42
        frames.push({offset:time+ms*t,opacity:opening?Math.min(1,(time+ms*t)/130):1,
          transform:'translate3d('+x+'px,'+y+'px,0) rotate('+spin+'deg)'})
      }
      time += ms
      prev = next
      if (next.letter) next.letter.animate([
        {transform:'none'}, {transform:'translateY(.052em) scaleY(.95)',offset:.18},
        {transform:'translateY(-.018em)',offset:.58}, {transform:'none'}
      ],{delay:time-12,duration:320,easing:'ease-out'})
    }
    for (const [i,stop] of stops.entries()) {
      const first = i === 0
      if (first && opening) {
        // Start almost at rest and accelerate towards the first letter.
        arc(stop,440,-(stop.y-prev.y)/4)
      } else {
        arc(stop,first ? 510 : 355,em * (first ? 1.08 : .54),first)
      }
    }
    const close = Math.abs(prev.x) < em
    arc({x:0,y:0},close ? 340 : 520,em*(close ? .31 : 1.08))
    arc({x:0,y:0},190,em*.11)
    for (const f of frames) f.offset /= time
    rally = dot.animate(frames,{duration:time})
    rally.onfinish = () => { rally = null }
  }

  // Revealing a letter under a stationary cursor fires pointerover in Safari.
  // Only intentional movement should start a new rally.
  word.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || rally || event.buttons ||
        (!event.movementX && !event.movementY) || !body.classList.contains('at-cover')) return
    clearTimeout(hoverTimer)
    if (event.target.matches('.letter')) {
      hoverTimer = setTimeout(() => playRally(event.target), 85)
    }
  })
  word.addEventListener('pointerout', () => clearTimeout(hoverTimer))
  origin.addEventListener('click', event => {
    if (reduced.matches || !letters.length) return
    event.stopPropagation()
    if (!rally) playRally()
  })

  // Use the same ball and rotation at each end of the flight. Sample the
  // parabola once so the compositor can move it together with the page.
  function fly(duration, position) {
    const frames = []
    for (let i = 0; i <= 100; i++) {
      const {x, y, size, spin} = position(i / 100)
      frames.push({transform:'translate3d('+(x-12)+'px,'+(y-12)+'px,0) rotate('+spin+'deg) scale('+size/24+')'})
    }
    ball.hidden = false
    flight = ball.animate(frames,{duration,fill:'both'})
  }

  function hideFlight() {
    if (flight) {
      flight.onfinish = null
      flight.cancel()
    }
    flight = null
    ball.hidden = true
  }

  function finish() {
    clearTimeout(finishTimer)
    hideFlight()
    cover.hidden = true
    body.classList.remove('at-cover', 'entering')
    book.inert = false
    if (document.activeElement !== toggle) document.querySelector('main').focus({preventScroll:true})
  }

  function showPage() {
    resetSlide()
    stopRally()
    const reading = location.hash === '#read'
    setReading(reading)
    if (reading) {
      finish()
    } else {
      clearTimeout(finishTimer)
      hideFlight()
      window.scrollTo(0, 0)
      body.classList.remove('entering')
      body.classList.add('at-cover')
      book.inert = true
      cover.inert = false
      cover.hidden = false
    }
  }

  function ballPosition() {
    const rect = dot.getBoundingClientRect()
    const scale = mark.getBoundingClientRect().width / parseFloat(getComputedStyle(mark).width)
    const style = getComputedStyle(dot)
    const matrix = new DOMMatrixReadOnly(style.transform)
    return {x:rect.left+rect.width/2, y:rect.top+rect.height/2,
      size:parseFloat(style.width)*scale, spin:Math.atan2(matrix.b,matrix.a)*180/Math.PI}
  }

  function enter() {
    if (!body.classList.contains('at-cover')) return
    const animated = canAnimate && !reduced.matches
    const moving = animated && court && rally ? ballPosition() : null
    stopRally()
    zoom?.cancel()
    restingDot = animated && court ? ballPosition() : null
    const start = moving || restingDot
    history.replaceState(history.state, '', '#read')
    setReading(true)
    if (!animated) return finish()

    const area = court?.getBoundingClientRect()
    body.classList.replace('at-cover','entering')
    cover.inert = true
    finishTimer = setTimeout(finish, 1645)
    if (!area) return

    const k = area.width / 246
    const dx = area.left + 67*k - start.x
    const dy = area.top + 119*k - start.y
    const lift = Math.min(165, innerHeight*.19)
    fly(1220, t => {
      const u = Math.min(1,t/.66)
      const v = Math.max(0,(t-.66)/.34)
      // Contact at (67,119), then follow the dotted arc to (121,24).
      return {
        x:start.x + dx*u + (49*v + 5*v*v)*k,
        y:start.y + dy*u - 4*lift*u*(1-u) + (-153*v + 58*v*v)*k,
        size:start.size + (24*.49*k - start.size)*u,
        spin:start.spin + (688-start.spin)*t
      }
    })
    flight.onfinish = () => {
      hideFlight()
      book.inert = false
    }
  }

  function returnBall(ms, end = ballPosition()) {
    const area = court.getBoundingClientRect()
    const k = area.width/246
    let x = area.left+121*k, y = area.top+24*k, size = 24*.49*k, spin = -32
    if (flight) {
      // Interrupt without teleporting to the court or losing the seam angle.
      const rect = ball.getBoundingClientRect()
      const m = new DOMMatrixReadOnly(getComputedStyle(ball).transform)
      x = rect.left+rect.width/2
      y = rect.top+rect.height/2
      size = 24*Math.hypot(m.a,m.b)
      spin = Math.atan2(m.b,m.a)*180/Math.PI
      hideFlight()
    }
    if (y < 0 || y > innerHeight) return
    const lift = Math.min(innerHeight*.16, y*.7, 144)
    fly(ms, t => {
      const travel = Math.min(1,t/.8)
      const bounce = Math.max(0,(t-.8)/.2)
      const u = 1-(1-travel)**2
      const arc = 4*travel*(1-travel)
      return {
        x:x+(end.x-x)*u+Math.min(innerWidth*.06,68)*arc,
        y:y+(end.y-y)*travel-lift*arc-2*end.size*bounce*(1-bounce),
        size:size+(end.size-size)*u, spin:spin+(-392-spin)*u
      }
    })
  }

  // A gesture that began in the article list must stop at the top first.
  function atReadingTop() {
    return location.hash === '#read' && scrollY <= 0 && !body.classList.contains('dialog-open') &&
      !body.classList.contains('revealing') &&
      !slide && (!book.inert || body.classList.contains('entering'))
  }

  // Keep the cover behind the reading page until the entire page has slid away.
  let slide, zoom, touch, nudge
  function resetNudge() {
    nudge?.cancel()
    nudge = null
  }
  function resetSlide() {
    resetNudge()
    slide?.cancel()
    slide = null
    touch = null
    book.style.removeProperty('transform')
    body.classList.remove('revealing','returning')
  }

  function reveal() {
    body.classList.add('revealing')
    cover.hidden = false
    cover.inert = true
  }

  function settle(open, keyboard = false) {
    if (open) {
      history.replaceState(history.state, '', location.pathname + location.search)
      setReading(false)
    }
    if (reduced.matches || !canAnimate) {
      showPage()
      if (keyboard) button.focus({preventScroll:true})
      return
    }
    const start = book.getBoundingClientRect().top + scrollY
    resetNudge()
    if (open && body.classList.contains('entering')) {
      // Keep the partially visible page exactly where it is as it fades away.
      clearTimeout(finishTimer)
      body.classList.add('returning')
      for (const animation of cover.getAnimations({subtree:true})) {
        animation.reverse()
        animation.playbackRate = -2
      }
      slide = book.animate([
        {opacity:1,transform:'translateY('+start+'px)'},
        {opacity:0,transform:'translateY(18vh)'}
      ],{duration:400,fill:'forwards',easing:'ease-out'})
      if (court) returnBall(560, restingDot)
    } else {
      reveal()
      const end = open ? innerHeight : 0
      const ms = open ? Math.max(180, 405*(1-start/innerHeight)) : 210
      slide = book.animate([
        {transform:'translateY('+start+'px)'}, {transform:'translateY('+end+'px)'}
      ],{duration:ms,fill:'forwards',easing:open ? 'cubic-bezier(.29,.13,.42,1)' : 'ease-out'})
      if (open) {
        body.classList.add('returning')
        if (court) returnBall(ms+230)
        zoom = mark.animate([{transform:'scale(.9)'},{transform:'scale(1)'}],
          {duration:ms+230,fill:'backwards',easing:'cubic-bezier(.34,0,.16,1)'})
      }
    }
    const last = flight || slide
    last.onfinish = () => {
      showPage()
      if (keyboard) button.focus({preventScroll:true})
    }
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
    if (body.classList.contains('dialog-open') || (!event.deltaX && !event.deltaY)) return
    const up = event.deltaY < 0 && Math.abs(event.deltaY) >= Math.abs(event.deltaX)
    if (!up || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) {
      armed = false
      lastWheel = performance.now()
      return
    }
    // WebKit may only let us cancel the first event. Claim the top edge
    // immediately, including momentum while the cover is being revealed.
    if (scrollY <= 0 && event.cancelable) event.preventDefault()
    const now = performance.now()
    if (now - lastWheel > 200) {
      armed = atReadingTop() && now - lastScroll > 180
      upward = 0
    }
    lastWheel = now
    if (!atReadingTop()) armed = false
    if (!armed) return
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
    upward -= event.deltaY * unit
    if (upward >= 36) {
      armed = false
      settle(true)
    } else if (canAnimate && !reduced.matches) {
      // Expose a little of the page colour as the trackpad moves. Hold the
      // current offset between events, then ease back if the gesture stops.
      resetNudge()
      nudge = book.animate([
        {transform:'translateY('+upward*.65+'px)'}, {transform:'translateY(0px)'}
      ],{delay:170,duration:240,fill:'backwards',easing:'ease-out'})
    }
  }, {passive:false,capture:true})

  function cancelPull() {
    touch = null
    if (!slide && body.classList.contains('revealing')) settle(false)
  }
  window.addEventListener('touchstart', event => {
    resetNudge()
    if (event.touches.length !== 1) return cancelPull()
    touch = atReadingTop() ? event.touches[0] : null
  }, {passive:true})
  window.addEventListener('touchmove', event => {
    if (!touch || event.touches.length !== 1 || reduced.matches || !canAnimate) return
    const finger = event.touches[0]
    const dy = finger.clientY-touch.clientY
    const dx = Math.abs(finger.clientX-touch.clientX)
    if (!body.classList.contains('revealing')) {
      if (dy < -4 || dx > Math.max(8,dy)) return cancelPull()
      if (dy < 6 || dy < dx*1.5 || !atReadingTop()) return
      if (body.classList.contains('entering')) {
        if (event.cancelable) event.preventDefault()
        if (dy > 64) {
          touch = null
          settle(true)
        }
        return
      }
      reveal()
    }
    if (event.cancelable) event.preventDefault()
    book.style.transform = 'translateY('+Math.min(innerHeight,Math.max(0,dy-5))+'px)'
  }, {passive:false})
  window.addEventListener('touchcancel', cancelPull, {passive:true})
  window.addEventListener('touchend', event => {
    if (!touch || event.touches.length) return
    const end = event.changedTouches[0]
    const dy = end.clientY-touch.clientY
    const dx = Math.abs(end.clientX-touch.clientX)
    touch = null
    if (dy > 64 && dy > dx*1.5 && (atReadingTop() || body.classList.contains('revealing'))) {
      settle(true)
    } else cancelPull()
  }, {passive:true})
  window.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || !atReadingTop()) return
    if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault()
      settle(true,true)
    }
  })
  toggle.addEventListener('click', () => {
    if (body.classList.contains('at-cover')) enter()
    else if (!slide) settle(true)
  })
  button.addEventListener('click', enter)
  window.addEventListener('hashchange', showPage)
  window.addEventListener('pageshow', event => {
    if (event.persisted) showPage()
  })
  function stopMotion() {
    resetNudge()
    stopRally()
    zoom?.cancel()
    if (body.classList.contains('entering') || body.classList.contains('revealing')) showPage()
  }
  window.addEventListener('resize', stopMotion)
  reduced.addEventListener('change', stopMotion)
  showPage()
  if (body.classList.contains('at-cover')) playRally(null,true)
})()
