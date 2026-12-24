// Track work added by scene construction, including dependencies discovered asynchronously.
const Stream = (() => {
  const panel = document.getElementById('loaderOverlay')
  const label = document.getElementById('loaderPct')
  const bar = document.getElementById('loaderBar')
  const retry = document.getElementById('retryLoad')
  const scripts = new Map()
  let batch, slowTimer, failed = false
  retry.onclick = () => location.reload()

  function progress(value) {
    label.textContent = value + '%'
    bar.style.width = value + '%'
  }
  function fail(reason) {
    if (failed) return
    clearTimeout(slowTimer)
    failed = true
    panel.hidden = false
    label.textContent = reason
    retry.hidden = false
    retry.focus()
  }
  function begin() {
    batch = { total:0, done:0, callbacks:[] }
    panel.hidden = false
    progress(0)
    clearTimeout(slowTimer)
    // A stalled server must never count as a successful load.
    slowTimer=setTimeout(()=>{ retry.hidden=false },20000)
  }
  function track(promise, name) {
    const owner = batch
    if (!owner) {
      promise.catch(error=>{console.error(name,error);fail('Could not load '+name)})
      return promise
    }
    owner.total++
    progress(Math.floor(95 * owner.done / owner.total))
    promise.then(() => {
      if (owner !== batch || failed) return
      owner.done++
      progress(Math.floor(95 * owner.done / owner.total))
    }, error => {
      console.error(name, error)
      if (owner === batch) fail('Could not load ' + name)
    })
    return promise
  }
  function script(file) {
    if (!scripts.has(file)) scripts.set(file, new Promise((resolve,reject) => {
      const s = document.createElement('script')
      s.onload = resolve
      s.onerror = () => reject(Error(file))
      s.src = file
      document.head.append(s)
    }))
    return scripts.get(file)
  }
  function finish() {
    if (!batch || failed || batch.done !== batch.total) return
    const callbacks = batch.callbacks
    clearTimeout(slowTimer)
    retry.hidden=true
    batch = null
    progress(100)
    panel.hidden = true
    callbacks.forEach(fn => fn())
  }
  window.addEventListener('error', e => {
    if (e.target?.tagName === 'SCRIPT' || (e.error && (batch || !document.querySelector('#actions button'))))
      fail('Game files unavailable')
  }, true)
  document.getElementById('world').addEventListener('webglcontextlost', () => fail('Graphics connection lost'))
  return {begin, track, script, finish, fail,
    get busy(){return !!batch || failed},
    get waiting(){return failed || (batch && batch.done < batch.total)},
    after(fn){if (batch) batch.callbacks.push(fn); else fn()}
  }
})()
