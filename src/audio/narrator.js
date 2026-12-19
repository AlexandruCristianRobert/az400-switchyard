/** One player carries consecutive short segments through a single read. */
export function createNarrator({say,report}) {
  const player=new Audio()
  const base=new URL('./audio/',document.baseURI).href
  let worker,objectURL,serial=0,warm=false,paused=false,step
  function release() {
    if(objectURL) URL.revokeObjectURL(objectURL)
    objectURL=null
  }
  function stopWorker() {
    worker?.terminate()
    worker=null
    warm=false
  }
  function cancel() {
    serial++
    player.onended=player.onerror=null
    paused=false
    step=null
    player.pause()
    player.removeAttribute('src')
    player.load()
    release()
    if(worker) {
      worker.onmessage=worker.onerror=null
      // Terminate an unfinished model request when the learner presses Stop.
      // Keep a fully initialized voice warm between consecutive questions.
      if(warm) worker.postMessage(null)
      else stopWorker()
    }
  }

  function play({clips,quiz}, rate) {
    if(step) cancel()
    const id=++serial
    const queue=clips.map(source=>({source}))
    let playing=false
    let done=!quiz
    let waiting='Preparing narration…'
    let progress=''
    function failed(error) {
      if(serial!==id) return
      console.warn('Narrator playback failed',error)
      cancel()
      say(false)
      report(error?.name==='NotAllowedError'?'Tap play again to allow audio.':
        navigator.onLine?'The voice didn’t start. Try again or choose a device voice if available.':
          'Voice unavailable offline. Save the voice in Settings when you’re online.')
    }
    function start() {
      report(progress)
      player.playbackRate=rate
      player.play().catch(error=>{
        if(error?.name==='AbortError'&&paused) return
        failed(error)
      })
    }
    function next() {
      if(serial!==id||playing||paused) return
      release()
      if(!queue.length) {
        if(done) {
          step=null
          say(false)
          report('')
        } else report(waiting)
        return
      }
      const {source,index,total}=queue.shift()
      if(typeof source==='string') player.src=base+source+'.mp3'
      else {
        objectURL=URL.createObjectURL(source)
        player.src=objectURL
      }
      playing=true
      progress=total?'Playing part '+index+' of '+total:''
      start()
    }
    player.onerror=()=>failed(player.error)
    player.onended=()=>{playing=false;next()}
    step=()=>playing?start():next()
    say(true)
    next()
    if(!quiz) return
    try {
      worker??=new Worker(new URL('./quiz-speech.worker.js',import.meta.url),{type:'module'})
      worker.onerror=event=>{
        if(id!==serial) return
        stopWorker()
        failed(event.message)
      }
      worker.onmessage=({data})=>{
        if(id!==serial||(data.job!=null&&data.job!==id)) return
        if(data.error) return failed(data.error)
        if(data.ready) warm=true
        if(data.status) waiting=data.status
        if(data.source) queue.push(data)
        if(data.done) done=true
        next()
      }
      worker.postMessage({...quiz,base,key:id})
    } catch (error) {failed(error)}
  }

  return {play,cancel,
    pause(){paused=true;player.pause()},
    resume(){if(paused){paused=false;step?.()}},
    dispose(){cancel();stopWorker()}}
}
