import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

// All movement in the app starts here or in the "Motion" section of styles.css.
// - A view that opens from something grows out of it, and shrinks back into it when it closes.
// - Views next to each other slide in the direction of the tab that was clicked.
// - Leaving is quicker than arriving, and nothing makes the person wait.
// - With "reduce motion" on, things fade or simply change.

const OUT = 'cubic-bezier(.16,1,.3,1)'
const GROW = 'cubic-bezier(.32,.72,0,1)'
const IN_OUT = 'cubic-bezier(.3,0,.1,1)'

export function reducedMotion(){
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/* ---------- What was clicked last ---------- */

let clicked = { node: null, at: 0 }
document.addEventListener('click', e => {
  clicked = { node: e.target.closest('button,a'), at: performance.now() }
}, true)

function lastClicked(){
  return performance.now() - clicked.at < 600 && clicked.node?.isConnected ? clicked.node : null
}

/* ---------- Dialogs that grow out of the button that opened them ---------- */

function visibleRect(node){
  if (!node?.isConnected) return null
  const r = node.getBoundingClientRect()
  const onScreen = r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth
  return onScreen ? r : null
}

// The dialog moved over the source and cropped to its shape. The content is never stretched.
function croppedTo(source, rect, panel){
  const x = rect.left + rect.width / 2 - (panel.left + panel.width / 2)
  const y = rect.top + rect.height / 2 - (panel.top + panel.height / 2)
  const insetY = Math.max(0, (panel.height - rect.height) / 2)
  const insetX = Math.max(0, (panel.width - rect.width) / 2)
  const radius = Math.min(parseFloat(getComputedStyle(source).borderTopLeftRadius) || 12, rect.height / 2)
  return { transform: `translate(${x}px, ${y}px)`, clipPath: `inset(${insetY}px ${insetX}px round ${radius}px)` }
}

const OPEN = { transform: 'translate(0px, 0px)', clipPath: 'inset(-48px -48px round 22px)' }

// Covers the dialog with the source's own colour and label, so one turns into the other
function addCover(source, rect, panel){
  const style = getComputedStyle(source)
  const cover = document.createElement('div')
  cover.className = 'modal-cover'
  cover.setAttribute('aria-hidden', 'true')
  if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') cover.style.background = style.backgroundColor
  if (source.matches('.btn,.avatar')) {
    const label = source.cloneNode(true)
    label.inert = true
    Object.assign(label.style, { width: `${rect.width}px`, height: `${rect.height}px`, background: 'none', borderColor: 'transparent' })
    cover.append(label)
  }
  panel.append(cover)
  return cover
}

// Opens the dialog in `overlay` and returns the function that closes it.
// Closing also works after React has removed the dialog: it is put back, inert, for the way out.
export function openDialog(overlay){
  const panel = overlay.firstElementChild
  const source = lastClicked()
  const dim = getComputedStyle(overlay).backgroundColor
  const from = visibleRect(source)
  const running = []
  let hidden = null

  if (reducedMotion()) {
    overlay.animate({ opacity: [0, 1] }, { duration: 120 })
  } else {
    running.push(overlay.animate({ backgroundColor: ['transparent', dim] }, { duration: 260, easing: 'ease-out' }))
    if (from) {
      const start = croppedTo(source, from, panel.getBoundingClientRect())
      const cover = addCover(source, from, panel)
      running.push(panel.animate([start, OPEN], { duration: 440, easing: GROW }))
      cover.animate({ opacity: [1, 0] }, { duration: 170, easing: 'ease-out', fill: 'forwards' }).finished.then(() => cover.remove(), () => {})
      // the source has become the dialog, so it isn't also left behind
      hidden = source.animate({ opacity: [0, 0] }, { duration: 1, fill: 'forwards' })
    } else {
      running.push(panel.animate({ opacity: [0, 1], transform: ['translateY(16px) scale(.97)', 'none'] }, { duration: 260, easing: OUT }))
    }
  }

  return function close(){
    // carry on from wherever the opening had got to
    const style = getComputedStyle(panel)
    const now = { transform: style.transform === 'none' ? OPEN.transform : style.transform, clipPath: style.clipPath === 'none' ? OPEN.clipPath : style.clipPath }
    const scroll = panel.querySelector('.modal-body')?.scrollTop || 0
    running.forEach(a => a.cancel())
    panel.querySelector('.modal-cover')?.remove()

    queueMicrotask(() => {
      if (overlay.isConnected) { hidden?.cancel(); return } // React was only re-running effects
      overlay.inert = true
      overlay.style.pointerEvents = 'none'
      document.body.append(overlay)
      const body = panel.querySelector('.modal-body')
      if (body) body.scrollTop = scroll
      const done = () => { overlay.remove(); hidden?.cancel() }

      if (reducedMotion()) {
        overlay.animate({ opacity: [1, 0] }, { duration: 100, fill: 'forwards' }).finished.then(done, done)
        return
      }
      const to = visibleRect(source)
      const timing = { duration: 240, easing: IN_OUT, fill: 'forwards' }
      overlay.animate({ backgroundColor: [dim, 'transparent'] }, timing)
      if (to) {
        const cover = addCover(source, to, panel)
        cover.animate({ opacity: [0, 1] }, { duration: 130, delay: 60, easing: 'ease-in', fill: 'both' })
        panel.animate([now, croppedTo(source, to, panel.getBoundingClientRect())], timing).finished.then(done, done)
      } else {
        panel.animate({ opacity: [1, 0], transform: ['none', 'translateY(8px) scale(.98)'] }, { ...timing, duration: 170 }).finished.then(done, done)
      }
    })
  }
}

/* ---------- Views that grow out of a tile or button ---------- */

let latest = null
let named = []
function nameOnly(...nodes){
  named.forEach(n => { n.style.viewTransitionName = '' })
  named = nodes.filter(Boolean)
  named.forEach(n => { n.style.viewTransitionName = 'expand' })
}

// The innermost view on the page, or the whole page
export function currentView(){
  return [...document.querySelectorAll('.slide')].pop() || document.querySelector('.shell')
}

// Runs `update` (a state change or navigation) while `source` turns into the view it opens.
// Pass `findTarget` to go the other way, from a view back into the tile it came from.
export function expand(source, update, findTarget = currentView){
  const change = () => {
    flushSync(update)
    window.scrollTo(0, 0)
  }
  if (!document.startViewTransition || reducedMotion()) { change(); return }
  nameOnly(source)
  const root = document.documentElement.style
  root.setProperty('--expand-from', getComputedStyle(source).backgroundColor)
  const transition = document.startViewTransition(() => {
    change()
    document.querySelectorAll('.slide').forEach(n => { n.style.animation = 'none' }) // one movement at a time
    const target = findTarget()
    if (target) root.setProperty('--expand-to', getComputedStyle(target).backgroundColor)
    // going back: the tiles were already there, so they don't arrive again
    if (findTarget !== currentView) target?.closest('.slide')?.classList.add('still')
    nameOnly(target)
  })
  latest = transition
  transition.ready.catch(() => {}) // skipped, for example by a second click
  transition.finished.catch(() => {}).then(() => { if (latest === transition) nameOnly() })
}

// Shows `update` through a circle that opens from the middle of `source`
export function reveal(source, update){
  if (!document.startViewTransition || reducedMotion()) { flushSync(update); return }
  const root = document.documentElement
  const r = source.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  root.classList.add('revealing')
  const transition = document.startViewTransition(() => flushSync(update))
  transition.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 480, easing: IN_OUT, fill: 'both', pseudoElement: '::view-transition-new(root)' }
    )
  }, () => {})
  transition.finished.catch(() => {}).then(() => root.classList.remove('revealing'))
}

/* ---------- Small movements ---------- */

// Sends a copy of `node` to `target`. Never blocks: the real change has already happened.
export function fly(node, target){
  const a = visibleRect(node)
  const b = target?.getBoundingClientRect()
  if (!a || !b || reducedMotion()) return
  const copy = node.cloneNode(true)
  copy.setAttribute('aria-hidden', 'true')
  Object.assign(copy.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, margin: 0, zIndex: 900, pointerEvents: 'none' })
  document.body.append(copy)
  const x = b.left + b.width / 2 - (a.left + a.width / 2)
  const y = b.top + b.height / 2 - (a.top + a.height / 2)
  const lift = Math.min(70, Math.abs(x) / 5 + 20)
  copy.animate([
    { transform: 'none', opacity: 1, easing: 'cubic-bezier(.3,0,.7,.6)' },
    { transform: `translate(${x * .5}px, ${y * .5 - lift}px) scale(.85)`, opacity: 1, easing: 'cubic-bezier(.3,.4,.6,1)' },
    { transform: `translate(${x}px, ${y}px) scale(.35)`, opacity: .2 },
  ], { duration: 420 }).finished.then(() => {
    copy.remove()
    target.animate({ transform: ['scale(1)', 'scale(1.06)', 'scale(1)'] }, { duration: 200, easing: 'ease-out' })
  }, () => copy.remove())
}

// A short "no"
export function shake(node){
  if (!node || reducedMotion()) return
  node.animate({ transform: [0, -6, 5, -3, 2, 0].map(x => `translateX(${x}px)`) }, { duration: 320, easing: 'ease-out' })
}

// Counts from the previous value to the new one. The first value shows at once.
export function useCount(value){
  const [shown, setShown] = useState(value)
  const current = useRef(value)
  useEffect(() => {
    const from = current.current
    if (from === value) return
    const show = v => { current.current = v; setShown(v) }
    if (reducedMotion() || document.hidden) { show(value); return }
    const start = performance.now()
    let frame = requestAnimationFrame(function step(t){
      const p = Math.min(1, Math.max(0, (t - start) / 450))
      show(p === 1 ? value : from + (value - from) * (1 - (1 - p) ** 4))
      if (p < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])
  return shown
}

// Keeps --pill-x and --pill-w on the returned element in line with its active child, so the
// highlight slides between options. styles.css draws the pill.
export function usePill(active){
  const ref = useRef(null)
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const place = () => {
      const on = box.querySelector('.active,[aria-pressed=true]')
      box.style.setProperty('--pill-o', on ? 1 : 0)
      if (!on) return
      box.style.setProperty('--pill-x', `${on.offsetLeft}px`)
      box.style.setProperty('--pill-w', `${on.offsetWidth}px`)
    }
    place()
    const watch = new ResizeObserver(place) // fonts loading, counts changing, the bar appearing
    watch.observe(box)
    ;[...box.children].forEach(n => watch.observe(n))
    const frame = requestAnimationFrame(() => { box.dataset.ready = '' }) // the first position isn't a movement
    return () => { watch.disconnect(); cancelAnimationFrame(frame) }
  }, [active])
  return ref
}

// Animates the children of the returned element when the list changes: what stays glides to its
// new place, what arrives grows in, and (with `exits`) what leaves fades where it was.
// `changes(before, after)` can limit this to some changes. Long lists change at once.
export function useListMotion({ exits = false, changes = () => true } = {}){
  const ref = useRef(null)
  const before = useRef(null)
  useLayoutEffect(() => {
    const list = ref.current
    if (!list) { before.current = null; return }
    const nodes = [...list.children].filter(n => !n.inert)
    if (nodes.length > 80) { before.current = null; return }
    const after = new Map(nodes.map(n => [n, { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }]))
    const old = before.current
    before.current = after
    if (!old || reducedMotion()) return
    const same = old.size === after.size && nodes.every(n => old.has(n))
    if (same && nodes.every(n => old.get(n).x === after.get(n).x && old.get(n).y === after.get(n).y)) return
    if (!changes(old.size, after.size)) return

    nodes.forEach(n => {
      const was = old.get(n), is = after.get(n)
      if (!was) n.animate({ opacity: [0, 1], transform: ['scale(.94)', 'none'] }, { duration: 240, easing: OUT })
      else if (was.x !== is.x || was.y !== is.y) n.animate({ transform: [`translate(${was.x - is.x}px, ${was.y - is.y}px)`, 'none'] }, { duration: 300, easing: OUT })
    })
    if (!exits) return
    old.forEach((was, n) => {
      if (n.isConnected) return
      n.inert = true
      Object.assign(n.style, { position: 'absolute', left: `${was.x}px`, top: `${was.y}px`, width: `${was.w}px`, height: `${was.h}px`, pointerEvents: 'none' })
      list.append(n)
      const gone = () => n.remove()
      n.animate({ opacity: [1, 0], transform: ['none', 'scale(.94)'] }, { duration: 140, easing: 'ease-in', fill: 'forwards' }).finished.then(gone, gone)
    })
  })
  return ref
}
