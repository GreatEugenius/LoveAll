(() => {
  const body = document.body
  const cover = document.querySelector('.cover')
  const button = cover.querySelector('.enter')
  const book = document.querySelector('.book')
  const ball = document.querySelector('.flight')
  // Pick before binding the illustration. Store a URL so edits and reordering are safe.
  function chooseLead(main) {
    const alternatives = Array.from(main.querySelectorAll('template.alternate-lead'))
    if (!alternatives.length) return
    const choices = [main, ...alternatives.map(template => template.content)]
    const urls = choices.map(choice => choice.querySelector('.lead').getAttribute('data-original'))
    const key = 'loveall:featured:shared'
    const now = Date.now()
    let cached
    try {
      cached = JSON.parse(localStorage.getItem(key))
    } catch { /* Private browsing or invalid JSON. */ }
    let index = urls.indexOf(cached?.url)
    if (index < 0 || !Number.isFinite(cached?.expires) || now >= cached.expires) {
      index = Math.floor(Math.random() * choices.length)
      try {
        localStorage.setItem(key, JSON.stringify({url:urls[index], expires:now + 86400000}))
      } catch { index = 0 /* Match the other language even when storage is blocked. */ }
    }
    if (index) main.replaceChildren(choices[index])
    else alternatives.forEach(template => template.remove())
  }
  const main = book.querySelector('main')
  chooseLead(main)

  // Measure the final language and selection. Reserve the archive link and footer,
  // but allow scrolling instead of shrinking text on very short screens.
  const rows = Array.from(main.querySelectorAll('.row'))
  const footer = book.querySelector('footer')
  const mast = book.querySelector('.mast')
  const fixed = [mast, main.querySelector('.lead'), main.querySelector('.strip'),
    main.querySelector('.all'), footer].filter(Boolean)
  function outerHeight(element) {
    const style = getComputedStyle(element)
    return element.getBoundingClientRect().height + parseFloat(style.marginTop) + parseFloat(style.marginBottom)
  }
  function fitRows() {
    if (!rows.length) return
    main.classList.add('measured')
    for (const row of rows) row.hidden = false
    const height = parseFloat(getComputedStyle(book).minHeight) || innerHeight
    let free = height - fixed.reduce((sum, element) => sum + outerHeight(element), 0)
    const limit = innerWidth <= 680 ? 3 : innerWidth < 1024 ? 5 : rows.length
    let count = 0
    for (const row of rows) {
      free -= outerHeight(row)
      if (free < 0 || count >= limit) break
      count++
    }
    rows.slice(Math.max(2, count)).forEach(row => { row.hidden = true })
  }
  fitRows()
  let pendingFit
  function scheduleFit() {
    cancelAnimationFrame(pendingFit)
    pendingFit = requestAnimationFrame(fitRows)
  }
  window.addEventListener('resize', scheduleFit)
  if (document.fonts?.status === "loading") document.fonts.ready.then(scheduleFit)
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(scheduleFit)
    fixed.forEach(element => observer.observe(element))
  }
  const scene = book.querySelector('.scene')
  const target = scene?.dataset.target.split(' ').map(Number)
  const bounce = scene?.dataset.bounce?.split(' ').map(Number)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const toggle = document.querySelector('.page-switch')
  const language = document.querySelector('.switchbar .lang')
  // Warm the next page's stylesheet only on intent to follow a local page link.
  const intentEvents = ['pointerover', 'pointerdown', 'focusin']
  function prepareSheet(event) {
    const link = event.target.closest('a[href]')
    if (!link || link.origin !== location.origin || link.pathname === location.pathname ||
        !link.pathname.endsWith('/') || link === language) return
    for (const type of intentEvents) document.removeEventListener(type, prepareSheet)
    const sheet = document.createElement('link')
    sheet.rel = 'prefetch'
    sheet.as = 'style'
    sheet.href = book.dataset.sheet
    document.head.append(sheet)
  }
  if (!navigator.connection?.saveData) {
    for (const type of intentEvents) document.addEventListener(type, prepareSheet)
  }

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
  // Small, finite motions. The SVG remains a complete illustration without animation.
  const motions = [
    ['.trace', {strokeDasharray:['0 1','1 1']}, 950],
    ['.trail', {strokeDashoffset:[30,0]}, 1150],
    ['.leaf', [
      {transform:'scaleX(1)'},
      {transform:'scaleX(.12) skewY(-17deg)', offset:.32},
      {transform:'scaleX(-1)', opacity:1, offset:.68},
      {transform:'scaleX(-1)', opacity:0, offset:.78},
      {transform:'scaleX(1)', opacity:0, offset:.79},
      {transform:'scaleX(1)', opacity:1}
    ], 1500],
    ['.glide', {transform:['rotate(0deg)','rotate(6deg)','rotate(0deg)']}, 1400],
    ['.columns rect', {transform:['scaleY(0)','scaleY(1)']}, 520, 75],
    ['.ribbon', [
      {transform:'scale(.85,.22)', offset:0},
      {transform:'scale(.94,1.09)', offset:.7},
      {transform:'scale(1)', offset:1}
    ], 430],
    ['.cursor', {transform:['scale(3,.55)','scale(1)','scale(1)','scale(1)','scale(1)','scale(1)'],
                 opacity:[1,1,.05,1,.05,1]}, 1400]
  ]
  let playing = []
  function stopScene() {
    playing.forEach(a => a.cancel())
    playing = []
  }
  // Sample the actual SVG so a redrawn chart or flight path needs no JS changes.
  const route = scene?.querySelector('.route')
  const rider = scene?.querySelector('.rider')
  function followRoute() {
    const guide = scene.querySelector('.guide') || route
    const length = guide.getTotalLength()
    const end = guide.getPointAtLength(length)
    const fade = rider.getAttribute('opacity') === '0'
    const frames = Array.from({length:121}, (_, i) => {
      const t = i/120
      const point = guide.getPointAtLength(t*length)
      return {
        transform:'translate('+(point.x-end.x)+'px,'+(point.y-end.y)+'px)',
        opacity:fade ? Math.min(1,(1-t)*5) : 1
      }
    })
    const timing = {duration:1150, easing:'cubic-bezier(.32,0,.35,1)'}
    playing.push(rider.animate(frames,timing))
    playing.push(route.animate({strokeDasharray:['0 '+length,length+' 0']},timing))
  }
  function playScene() {
    if (!scene || reduced.matches || !canAnimate || book.inert || slide) return
    if (playing.some(a => a.playState === 'running')) return
    stopScene()
    if (route && rider) followRoute()
    for (const [selector, frames, duration, stagger = 0] of motions) {
      scene.querySelectorAll(selector).forEach((el,i) => {
        playing.push(el.animate(frames, {duration, delay:i*stagger, fill:'backwards', easing:'ease-in-out'}))
      })
    }
  }
  const lead = scene?.closest('.lead')
  lead?.addEventListener('pointerenter', playScene)
  lead?.addEventListener('focus', playScene)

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
    if (document.activeElement === body || cover.contains(document.activeElement)) {
      main.focus({preventScroll:true})
    }
  }

  function showPage() {
    resetSlide()
    stopScene()
    stopRally()
    const reading = location.hash === '#read'
    setReading(reading)
    if (reading) {
      finish()
      playScene()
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
    const moving = animated && scene && rally ? ballPosition() : null
    stopRally()
    zoom?.cancel()
    restingDot = animated && scene ? ballPosition() : null
    const start = moving || restingDot
    history.replaceState(history.state, '', '#read')
    setReading(true)
    if (!animated) return finish()

    const area = scene?.getBoundingClientRect()
    body.classList.replace('at-cover','entering')
    cover.inert = true
    // The ball is decorative. Links and scrolling work while it is in flight.
    book.inert = false
    finishTimer = setTimeout(finish, 680)
    if (!area) return

    const k = area.width / 246
    const [tx,ty] = target
    const [bx,by,cx,cy] = bounce || target
    const dx = area.left + bx*k - start.x
    const dy = area.top + by*k - start.y
    const lift = Math.min(165, innerHeight*.19, Math.max(0, Math.min(start.y, start.y+dy)-18))
    fly(610, t => {
      const u = bounce ? Math.min(1,t/.66) : t
      const v = bounce ? Math.max(0,(t-.66)/.34) : 0
      // Optional quadratic rebound from contact via control point to the resting dot.
      const offset = (b,c,end) => v ? k*v*(2*(1-v)*(c-b)+v*(end-b)) : 0
      return {
        x:start.x + dx*u + offset(bx,cx,tx),
        y:start.y + dy*u - 4*lift*u*(1-u) + offset(by,cy,ty),
        size:start.size + (24*.49*k - start.size)*u,
        spin:start.spin + (688-start.spin)*t
      }
    })
    flight.onfinish = () => {
      finish()
      playScene()
    }
  }

  function returnBall(ms, end = ballPosition()) {
    const area = scene.getBoundingClientRect()
    const k = area.width/246
    const pos = rider?.getBoundingClientRect()
    let x = pos ? pos.left+pos.width/2 : area.left+target[0]*k
    let y = pos ? pos.top+pos.height/2 : area.top+target[1]*k
    let size = 24*.49*k, spin = -32
    if (flight) {
      // Interrupt without teleporting to the scene or losing the seam angle.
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
      if (scene) returnBall(560, restingDot)
    } else {
      reveal()
      const end = open ? innerHeight : 0
      const ms = open ? Math.max(180, 405*(1-start/innerHeight)) : 210
      slide = book.animate([
        {transform:'translateY('+start+'px)'}, {transform:'translateY('+end+'px)'}
      ],{duration:ms,fill:'forwards',easing:open ? 'cubic-bezier(.29,.13,.42,1)' : 'ease-out'})
      if (open) {
        body.classList.add('returning')
        if (scene) returnBall(ms+230)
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
    if (body.classList.contains('entering') && !slide && scrollY > 0) finish()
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
    stopScene()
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
