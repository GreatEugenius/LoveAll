(() => {
  const body = document.body
  const cover = document.querySelector('.cover')
  const button = cover.querySelector('.enter')
  const book = document.querySelector('.book')
  const ball = document.querySelector('.flight')
  const court = document.querySelector('.court')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame, finishTimer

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
    const delay = opening ? 100 : 0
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
      ],{delay:delay+time-12,duration:320,easing:'ease-out'})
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
    rally = dot.animate(frames,{duration:time,delay,fill:'backwards'})
    rally.onfinish = () => { rally = null }
  }

  word.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || !event.target.matches('.letter') || rally) return
    clearTimeout(hoverTimer)
    hoverTimer = setTimeout(() => playRally(event.target), 85)
  })
  word.addEventListener('pointerout', () => clearTimeout(hoverTimer))
  origin.addEventListener('click', event => {
    if (reduced.matches || !letters.length) return
    event.stopPropagation()
    if (!rally) playRally()
  })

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
    resetSlide()
    stopRally()
    body.classList.remove('opening')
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
    const start = dot.getBoundingClientRect()
    const d = parseFloat(getComputedStyle(dot).width)
    stopRally()
    zoom?.cancel()
    body.classList.remove('opening')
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
    const x = start.left + start.width/2
    const y = start.top + start.height/2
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
    return location.hash === '#read' && scrollY <= 0 && !body.classList.contains('revealing') &&
      !body.classList.contains('entering') && !book.inert
  }

  // Keep the cover behind the reading page until the entire page has slid away.
  let slide, zoom, touch
  function resetSlide() {
    slide?.cancel()
    slide = null
    touch = null
    book.style.removeProperty('transform')
    body.classList.remove('revealing')
  }

  function reveal() {
    body.classList.add('revealing')
    cover.hidden = false
    cover.inert = true
  }

  function settle(open, keyboard = false) {
    if (open) history.replaceState(history.state, '', location.pathname + location.search)
    if (reduced.matches || !canAnimate) {
      showPage()
      if (keyboard) button.focus({preventScroll:true})
      return
    }
    reveal()
    const start = book.getBoundingClientRect().top
    const end = open ? innerHeight : 0
    const ms = open ? Math.max(180, 405*(1-start/innerHeight)) : 210
    slide = book.animate([
      {transform:'translateY('+start+'px)'}, {transform:'translateY('+end+'px)'}
    ],{duration:ms,fill:'forwards',easing:open ? 'cubic-bezier(.29,.13,.42,1)' : 'ease-out'})
    if (open) {
      zoom = mark.animate([{transform:'scale(.9)'},{transform:'scale(1)'}],
        {duration:740,delay:Math.max(0,ms-235),easing:'cubic-bezier(.2,.6,.26,1)'})
    }
    slide.onfinish = () => {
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
      settle(true)
    }
  // Inspect the first wheel event before the browser scrolls to the boundary.
  }, {passive:false})

  function cancelPull() {
    touch = null
    if (!slide && body.classList.contains('revealing')) settle(false)
  }
  window.addEventListener('touchstart', event => {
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
  button.addEventListener('click', enter)
  window.addEventListener('hashchange', showPage)
  window.addEventListener('pageshow', event => {
    if (event.persisted) showPage()
  })
  function stopMotion() {
    stopRally()
    zoom?.cancel()
    if (body.classList.contains('entering') || body.classList.contains('revealing')) showPage()
  }
  window.addEventListener('resize', stopMotion)
  reduced.addEventListener('change', stopMotion)
  showPage()
  if (body.classList.contains('at-cover')) {
    body.classList.add('opening')
    playRally(null,true)
  }
})()
