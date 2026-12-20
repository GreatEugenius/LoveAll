import Fuse from './fuse.basic.min.mjs'

export function mount(dialog, pages) {
  const field = dialog.querySelector('input')
  const status = dialog.querySelector('[role=status]')
  const results = dialog.querySelector('.results')
  const fuse = new Fuse(pages, {
    keys: [{name:'title', weight:4}, {name:'terms', weight:2}, 'sections.text'],
    includeMatches:true, ignoreLocation:true, ignoreFieldNorm:true, threshold:.3
  })

  function search(query) {
    if (!query) return pages.filter(page => page.post).slice(0,5).map(page => ({page}))
    const words = query.split(/\s+/)
    const hits = []
    for (const page of pages) {
      const title = page.title.toLowerCase()
      const terms = page.terms.join(' ').toLowerCase()
      const section = page.sections.find(s => words.every(w => s.text.toLowerCase().includes(w)))
      const text = [title, terms, ...page.sections.map(s => s.text)].join(' ').toLowerCase()
      if (!words.every(w => text.includes(w))) continue
      const rank = title.includes(query) ? 0 : terms.includes(query) ? 1 : section ? 2 : 3
      hits.push({page, rank, section:rank > 1 ? section : null})
    }
    if (hits.length) return hits.sort((a,b) => a.rank-b.rank)
    // Keep fuzzy guesses out of exact matches, especially for short CJK queries.
    return fuse.search(query, {limit:10}).map(({item:page,matches}) => {
      const match = matches.find(m => m.key === 'sections.text')
      return {page, section:match && page.sections[match.refIndex]}
    })
  }

  function excerpt(text, words) {
    const lower = text.toLowerCase()
    const offset = Math.min(...words.map(w => lower.indexOf(w)).filter(i => i >= 0))
    const start = Number.isFinite(offset) ? Math.max(0, offset-24) : 0
    return (start ? '…' : '') + text.slice(start,start+105) + (text.length > start+105 ? '…' : '')
  }

  function highlight(parent, text, pattern) {
    if (!pattern) return parent.textContent = text
    text.split(pattern).forEach((piece,index) => {
      if (index%2) {
        const mark = document.createElement('mark')
        mark.textContent = piece
        parent.append(mark)
      } else parent.append(piece)
    })
  }

  function render() {
    const query = field.value.trim().toLowerCase()
    const words = query.split(/\s+/)
    const pattern = query && new RegExp('('+words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','ig')
    const hits = search(query)
    status.textContent = !query ? dialog.dataset.recent : !hits.length ? dialog.dataset.empty :
      (document.documentElement.lang.startsWith('en') ? hits.length+' result'+(hits.length===1?'':'s') : hits.length+' 条结果')
    results.replaceChildren()
    for (const {page,section} of hits) {
      const link = document.createElement('a')
      link.href = page.uri + (section?.id ? '#'+encodeURIComponent(section.id) : '')
      const title = document.createElement('span')
      highlight(title,page.title,pattern)
      link.append(title)
      const text = section?.text || page.sections[0]?.text
      if (query && text) {
        const detail = document.createElement('small')
        highlight(detail,excerpt(text,words),pattern)
        link.append(detail)
      }
      results.append(link)
    }
    results.scrollTop = 0
  }

  field.addEventListener('input', event => { if (!event.isComposing) render() })
  field.addEventListener('compositionend',render)
  dialog.addEventListener('keydown', event => {
    if (event.isComposing) return
    const target = event.target
    if (event.key === 'Escape') {
      event.preventDefault()
      dialog.close()
      return
    }
    if (target === field && event.key === 'Enter') results.firstElementChild?.click()
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    if (target !== field && !results.contains(target)) return
    event.preventDefault()
    const next = target === field ? results.firstElementChild :
      event.key === 'ArrowDown' ? target.nextElementSibling : target.previousElementSibling || field
    next?.focus()
  })
  dialog.addEventListener('click',event => {
    if (event.target.closest('.results a')) dialog.close()
  })
  render()
}
