window.__ModuleLoader__.load({
  id: 'dsh-kgma-to-mp3',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const useCallback = React.useCallback
    const useEffect = React.useEffect
    const useRef = React.useRef
    const useState = React.useState

    const CSS = "\n.kgm-root {\n  display: flex; flex-direction: column; align-items: center; gap: 4px;\n  min-width: 0; max-width: min(100%, 560px);\n  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);\n  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));\n  color: var(--dsw-alias-label-secondary);\n}\n.kgm-hint {\n  display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box;\n  min-width: 0; max-width: 100%; min-height: 26px; padding: 2px 10px; margin: 0;\n  border: 1px dashed var(--dsw-alias-border-l2-darkmode-thin, rgba(128,128,128,.35));\n  border-radius: 999px; background: transparent; color: var(--dsw-alias-label-tertiary);\n  font: inherit; line-height: inherit; white-space: nowrap; cursor: pointer;\n  transition: background-color .15s ease, border-color .15s ease, color .15s ease;\n}\n.kgm-hint:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-secondary); }\n.kgm-hint:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.kgm-hint svg { width: 14px; height: 14px; flex: none; }\n.kgm-hint strong { font-weight: 600; color: var(--dsw-alias-label-secondary); }\n.kgm-hint-extra { color: var(--dsw-alias-label-tertiary); }\n.kgm-location { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px 6px; max-width: 100%; min-width: 0; color: var(--dsw-alias-label-tertiary); }\n.kgm-location-label { font-weight: 600; color: var(--dsw-alias-label-secondary); }\n.kgm-location-path { max-width: min(52vw, 340px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }\n.kgm-location-placeholder { color: var(--dsw-alias-label-tertiary); }\n.kgm-location-btn { box-sizing: border-box; padding: 1px 6px; border: 1px solid transparent; border-radius: 5px; background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; line-height: inherit; cursor: pointer; white-space: nowrap; }\n.kgm-location-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }\n.kgm-location-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }\n.kgm-location-btn:disabled { opacity: .55; cursor: default; }\n.kgm-location-problem { flex-basis: 100%; text-align: center; color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }\n.kgm-jobs { display: flex; flex-direction: column; gap: 4px; width: 100%; min-width: 0; }\n.kgm-job {\n  box-sizing: border-box; display: flex; align-items: flex-start; gap: 8px;\n  width: 100%; padding: 6px 8px; border-radius: 10px; text-align: start;\n  border: 1px solid var(--dsw-alias-border-l2-darkmode-thin, rgba(128,128,128,.35));\n  background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary);\n}\n.kgm-job-error { border-color: var(--dsw-alias-state-error-primary); }\n.kgm-job-icon { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; flex: none; color: var(--dsw-alias-brand-primary); }\n.kgm-job-icon svg { width: 16px; height: 16px; }\n.kgm-spinner { display: inline-block; box-sizing: border-box; width: 15px; height: 15px; margin: 2px 0 0 1px; border: 2px solid currentColor; border-top-color: transparent; border-radius: 50%; animation: kgm-spin .8s linear infinite; }\n.kgm-ok { color: var(--dsw-alias-state-success-primary, var(--dsw-alias-brand-primary)); }\n.kgm-warn { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; width: 16px; height: 16px; border: 1px solid currentColor; border-radius: 50%; font-size: 11px; font-weight: 700; line-height: 1; color: var(--dsw-alias-state-error-primary); }\n.kgm-job-body { flex: 1 1 auto; min-width: 0; }\n.kgm-job-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.kgm-job-detail { color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }\n.kgm-job-path { color: var(--dsw-alias-label-tertiary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.kgm-job-actions { display: flex; align-items: center; gap: 4px; flex: none; }\n.kgm-action { box-sizing: border-box; padding: 2px 8px; border: 1px solid var(--dsw-alias-border-l2-darkmode-thin, rgba(128,128,128,.35)); border-radius: var(--dsw-radius-sm, 6px); background: var(--dsw-alias-button-contrast-fill); color: var(--dsw-alias-label-primary-inverted); font: inherit; cursor: pointer; white-space: nowrap; }\n.kgm-action:hover { opacity: .85; }\n.kgm-action:focus-visible, .kgm-close:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.kgm-close { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; width: 26px; height: 26px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-tertiary); font: inherit; font-size: 17px; line-height: 1; cursor: pointer; }\n.kgm-close:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }\n.kgm-bar { width: 100%; height: 3px; margin-top: 3px; border-radius: 2px; overflow: hidden; background: var(--dsw-specific-file-upload-track, rgba(128,128,128,.25)); }\n.kgm-bar > span { display: block; width: var(--kgm-progress, 0%); height: 100%; border-radius: inherit; background: var(--dsw-alias-brand-primary); transition: width .12s linear; }\n.kgm-bar-indeterminate > span { width: 35%; animation: kgm-indeterminate 1.2s ease-in-out infinite alternate; }\n@keyframes kgm-spin { to { transform: rotate(360deg); } }\n@keyframes kgm-indeterminate { from { transform: translateX(-70%); } to { transform: translateX(220%); } }\n@media (max-width: 560px) { .kgm-hint { white-space: normal; text-align: start; } }\n@media (pointer: coarse) { .kgm-hint { min-height: 36px; padding: 4px 12px; } .kgm-close { width: 32px; height: 32px; } .kgm-action { padding: 6px 10px; } .kgm-location-btn { padding: 5px 8px; } }\n.kgm-sr-only { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }\n@media (prefers-reduced-motion: reduce) { .kgm-spinner, .kgm-bar-indeterminate > span { animation: none; } }\n"
    const SUPPORTED = /\.(?:kgma?|kgg)(?:\.(?:flac|mp3|m4a|ogg|wav|ape|wv|wma|aiff?))?$/i
    const handledDrops = new WeakSet()
    let seq = 0

    function nextId() {
      seq += 1
      return Date.now().toString(36) + '-' + seq
    }

    function displayName(name) {
      const base = String(name || 'audio').replace(SUPPORTED, '').trim() || 'audio'
      return base + '.mp3'
    }

    function formatBytes(n) {
      if (!Number.isFinite(n)) return ''
      if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(2) + ' MB'
      if (n >= 1024) return (n / 1024).toFixed(1) + ' KB'
      return String(n) + ' B'
    }

    function startDownload(url, name) {
      const a = document.createElement('a')
      a.href = url
      a.download = name || 'audio.mp3'
      a.rel = 'noopener'
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      a.remove()
    }

    function readMeta(xhr) {
      try {
        const raw = xhr.getResponseHeader('x-kgma-meta')
        return raw ? JSON.parse(decodeURIComponent(raw)) : null
      } catch {
        return null
      }
    }

    function uploadOne(file, sessionId, onProgress, onStage) {
      let xhr = null
      const promise = new Promise((resolve, reject) => {
        xhr = new XMLHttpRequest()
        const url = new URL('api/kgma-to-mp3/convert', document.baseURI)
        url.searchParams.set('name', file.name)
        if (sessionId) url.searchParams.set('sessionId', String(sessionId))
        xhr.open('POST', url.href, true)
        xhr.responseType = 'blob'
        xhr.timeout = 600000
        xhr.setRequestHeader('content-type', 'application/octet-stream')
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            onProgress(Math.min(100, Math.round(event.loaded / event.total * 100)))
          }
        }
        xhr.upload.onload = () => onStage('processing')
        xhr.onload = async () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve({ blob: xhr.response, meta: readMeta(xhr) })
            return
          }
          let message = '转换服务返回错误（HTTP ' + xhr.status + '）。'
          try {
            const body = await xhr.response.text()
            const parsed = JSON.parse(body)
            if (parsed && parsed.error && parsed.error.message) message = parsed.error.message
          } catch {}
          const error = new Error(message)
          error.status = xhr.status
          reject(error)
        }
        xhr.onerror = () => reject(new Error('无法连接本地转换服务，请确认 DSH 正在运行后重试。'))
        xhr.ontimeout = () => reject(new Error('转换超时。文件可能过大，请稍后重试。'))
        xhr.onabort = () => {
          const error = new Error('转换已取消。')
          error.cancelled = true
          reject(error)
        }
        xhr.send(file)
      })
      return { promise, abort() { try { if (xhr) xhr.abort() } catch {} } }
    }

    function checkIcon() {
      return h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M3 8.4l3.1 3.1L13 4.7', stroke: 'currentColor', strokeWidth: '1.7', strokeLinecap: 'round', strokeLinejoin: 'round' })
      )
    }

    function dropIcon() {
      return h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M8 2.3v7.3M5.1 7 8 9.9 10.9 7M2.8 13.1h10.4', stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round', strokeLinejoin: 'round' })
      )
    }

    const SOURCE_QUALITY = 'MP3 · 320 kbps CBR'

    function renderJob(job, onRemove, onAgain, onRetry) {
      const busy = job.stage === 'uploading' || job.stage === 'processing'
      let icon = null
      if (busy) icon = h('span', { className: 'kgm-job-icon', 'aria-hidden': 'true' }, h('span', { className: 'kgm-spinner' }))
      else if (job.stage === 'success') icon = h('span', { className: 'kgm-job-icon kgm-ok' }, checkIcon())
      else icon = h('span', { className: 'kgm-job-icon' }, h('span', { className: 'kgm-warn', 'aria-hidden': 'true' }, '!'))

      let detail = job.message || ''
      if (job.stage === 'uploading') detail = '正在上传… ' + String(job.progress || 0) + '%'
      else if (job.stage === 'processing') detail = '正在解密并转码为 MP3，请稍候…'

      return h('div', { key: job.id, className: 'kgm-job' + (job.stage === 'error' ? ' kgm-job-error' : ''), 'data-stage': job.stage },
        icon,
        h('div', { className: 'kgm-job-body' },
          h('div', { className: 'kgm-job-title', title: job.title || job.name }, job.title || job.name),
          h('div', { className: 'kgm-job-detail' }, detail),
          job.stage === 'uploading' ? h('div', { className: 'kgm-bar', role: 'progressbar', 'aria-label': '上传进度', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': job.progress || 0 },
            h('span', { style: { '--kgm-progress': String(job.progress || 0) + '%' } })
          ) : null,
          job.stage === 'processing' ? h('div', { className: 'kgm-bar kgm-bar-indeterminate', role: 'progressbar', 'aria-label': '正在转换' }, h('span')) : null,
          job.stage === 'success' && job.meta && job.meta.savedPath
            ? h('div', { className: 'kgm-job-path', title: job.meta.savedPath }, (job.meta.saveMode === 'custom' ? '已保存到：' : '已保存到工作区：') + job.meta.savedPath)
            : null
        ),
        h('div', { className: 'kgm-job-actions' },
          job.stage === 'success'
            ? h('button', { type: 'button', className: 'kgm-action', onClick: () => onAgain(job) }, job.meta && job.meta.saveMode === 'custom' ? '浏览器下载' : '再次下载')
            : null,
          job.stage === 'error' && job.file
            ? h('button', { type: 'button', className: 'kgm-action', onClick: () => onRetry(job) }, '重试')
            : null,
          h('button', { type: 'button', className: 'kgm-close', title: busy ? '取消转换' : '移除状态', 'aria-label': busy ? '取消转换' : '移除状态', onClick: () => onRemove(job.id) }, '×')
        )
      )
    }

    function KgmaDropZone(props) {
      const sessionId = props.sessionId
      const [jobs, setJobs] = useState([])
      const [announcement, setAnnouncement] = useState('')
      const [saveLocation, setSaveLocation] = useState({ saveDirectory: null, available: true, loaded: false })
      const [saveBusy, setSaveBusy] = useState(false)
      const [locationError, setLocationError] = useState('')
      const inputRef = useRef(null)
      const jobsRef = useRef(jobs)
      const queueRef = useRef(Promise.resolve())
      const requestRef = useRef(new Map())
      jobsRef.current = jobs

      useEffect(() => {
        let alive = true
        const endpoint = new URL('api/kgma-to-mp3/save-location', document.baseURI).href
        fetch(endpoint, { headers: { accept: 'application/json' } })
          .then(async (response) => {
            const body = await response.json().catch(() => null)
            if (!response.ok || !body || !body.ok) throw new Error((body && body.error && body.error.message) || ('HTTP ' + response.status))
            return body
          })
          .then((body) => {
            if (alive) setSaveLocation({ saveDirectory: body.saveDirectory || null, available: body.available !== false, loaded: true })
          })
          .catch((error) => {
            if (alive) {
              setSaveLocation((previous) => Object.assign({}, previous, { loaded: true }))
              setLocationError('暂时读取不到保存位置：' + (error && error.message ? error.message : '未知错误'))
            }
          })
        return () => { alive = false }
      }, [])

      async function saveLocationRequest(payload) {
        setSaveBusy(true)
        setLocationError('')
        try {
          const response = await fetch(new URL('api/kgma-to-mp3/save-location', document.baseURI).href, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
          })
          const body = await response.json().catch(() => null)
          if (!response.ok || !body || !body.ok) throw new Error((body && body.error && body.error.message) || ('HTTP ' + response.status))
          if (!body.cancelled) {
            setSaveLocation({ saveDirectory: body.saveDirectory || null, available: body.available !== false, loaded: true })
          }
          return body
        } catch (error) {
          setLocationError(error && error.message ? error.message : '保存位置操作失败，请重试。')
          throw error
        } finally {
          setSaveBusy(false)
        }
      }

      async function chooseSaveFolder() {
        try {
          const body = await saveLocationRequest({ action: 'choose' })
          if (body.cancelled) setAnnouncement('没有更改保存位置。')
          else setAnnouncement('保存位置已设为：' + body.saveDirectory)
        } catch {}
      }

      async function clearSaveFolder() {
        try {
          await saveLocationRequest({ action: 'clear' })
          setAnnouncement('已恢复默认保存位置：浏览器下载和工作区 kgma-mp3 文件夹。')
        } catch {}
      }

      async function manualSaveFolder() {
        let input
        try { input = window.prompt('请输入要保存转换后 MP3 的文件夹绝对路径：', saveLocation.saveDirectory || '') } catch { return }
        if (input === null) return
        try {
          const body = await saveLocationRequest({ action: 'set', directory: input })
          setAnnouncement('保存位置已设为：' + body.saveDirectory)
        } catch {}
      }

      const patchJob = useCallback((id, changes) => {
        setJobs((prev) => prev.map((job) => job.id === id ? Object.assign({}, job, changes) : job))
      }, [])

      const removeJob = useCallback((id) => {
        const abort = requestRef.current.get(id)
        if (abort) {
          requestRef.current.delete(id)
          try { abort() } catch {}
          const victim = jobsRef.current.find((job) => job.id === id)
          if (victim) setAnnouncement('已取消转换：' + victim.name)
        }
        setJobs((prev) => {
          const victim = prev.find((job) => job.id === id)
          if (victim && victim.downloadUrl) {
            try { URL.revokeObjectURL(victim.downloadUrl) } catch {}
          }
          return prev.filter((job) => job.id !== id)
        })
      }, [])

      const again = useCallback((job) => {
        if (job.downloadUrl) startDownload(job.downloadUrl, job.fileName || job.name)
      }, [])

      const convertFile = useCallback(async (file) => {
        const id = nextId()
        setAnnouncement('开始转换：' + file.name)
        setJobs((prev) => [...prev, { id, name: file.name, title: file.name, file, stage: 'uploading', progress: 0 }])
        const request = uploadOne(
          file,
          sessionId,
          (progress) => patchJob(id, { progress }),
          (stage) => {
            patchJob(id, { stage })
            if (stage === 'processing') setAnnouncement('正在解密并转码：' + file.name)
          },
        )
        requestRef.current.set(id, request.abort)
        try {
          const result = await request.promise
          const meta = result.meta || {}
          const fileName = meta.fileName || displayName(file.name)
          const url = URL.createObjectURL(result.blob)
          const source = String(meta.sourceFormat || 'audio').toUpperCase()
          const savedToChoice = meta.saveMode === 'custom'
          const savedNote = savedToChoice ? '已保存到所选文件夹' : '已请求浏览器下载'
          const detail = (meta.transcoded === false
            ? '原本是 MP3，已原样保留（未重新编码）'
            : source + ' → ' + SOURCE_QUALITY) + ' · ' + formatBytes(result.blob.size) + ' · ' + savedNote
          patchJob(id, { stage: 'success', fileName, downloadUrl: url, meta, title: fileName, message: detail, file: null })
          setAnnouncement('转换完成：' + fileName + '。' + (savedToChoice ? '已保存到所选保存位置。' : '已请求浏览器下载。'))
          if (!savedToChoice) startDownload(url, fileName)
        } catch (error) {
          if (error && error.cancelled) return
          const message = error && error.message ? error.message : '转换失败，请重试。'
          patchJob(id, { stage: 'error', message })
          setAnnouncement('转换失败：' + file.name + '，' + message)
        } finally {
          requestRef.current.delete(id)
        }
      }, [sessionId, patchJob])

      const retryJob = useCallback((job) => {
        if (!job.file) return
        setJobs((prev) => prev.filter((item) => item.id !== job.id))
        queueRef.current = queueRef.current.then(async () => {
          await convertFile(job.file)
        }).catch(() => {})
      }, [convertFile])

      const acceptFiles = useCallback((fileList) => {
        const files = Array.from(fileList || [])
        const valid = files.filter((file) => SUPPORTED.test(file.name))
        if (valid.length === 0) {
          const id = nextId()
          setJobs((prev) => [...prev, { id, name: files[0] ? files[0].name : '未选择文件', title: files[0] ? files[0].name : '未选择文件', stage: 'error', message: '只支持 .kgma、.kgm 或 .kgg 酷狗加密音频。' }])
          setAnnouncement('不支持的文件类型。')
          return
        }
        const usable = valid.filter((file) => file.size <= 512 * 1024 * 1024)
        if (usable.length !== valid.length) {
          const big = valid.find((file) => file.size > 512 * 1024 * 1024)
          const id = nextId()
          setJobs((prev) => [...prev, { id, name: big.name, title: big.name, stage: 'error', message: '文件超过 512 MiB 上限，未上传。' }])
          setAnnouncement('文件过大：' + big.name)
        }
        if (usable.length === 0) return
        queueRef.current = queueRef.current.then(async () => {
          for (const file of usable) await convertFile(file)
        }).catch(() => {})
      }, [convertFile])

      useEffect(() => {
        function onDrop(event) {
          if (handledDrops.has(event)) return
          if (document.querySelector('[role="dialog"][aria-modal="true"]') !== null) return
          const dt = event.dataTransfer
          if (!dt || !dt.files || dt.files.length === 0) return
          const valid = Array.from(dt.files).filter((file) => SUPPORTED.test(file.name))
          if (valid.length === 0) return
          handledDrops.add(event)
          event.preventDefault()
          event.stopImmediatePropagation()
          // The built-in attachment view owns a window dragend reset; releasing the
          // drag here without a native drop lets us skip the generic upload path.
          window.dispatchEvent(new Event('dragend'))
          acceptFiles(valid)
        }
        document.addEventListener('drop', onDrop, true)
        return () => document.removeEventListener('drop', onDrop, true)
      }, [acceptFiles])

      useEffect(() => () => {
        for (const job of jobsRef.current) {
          if (job.downloadUrl) { try { URL.revokeObjectURL(job.downloadUrl) } catch {} }
        }
      }, [])

      function pickFiles(event) {
        const list = event.target.files
        acceptFiles(list)
        event.target.value = ''
      }

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'kgm-root', 'data-kgma-mp3-root': '' },
          h('button', {
            type: 'button',
            className: 'kgm-hint',
            title: '把 .kgma / .kgm / .kgg 文件拖到窗口任意位置即可转成 MP3；点击可选择文件。全程在本机离线处理。单文件上限 512 MiB。',
            onClick: () => { if (inputRef.current) inputRef.current.click() },
          },
          dropIcon(),
          h('span', null, h('strong', null, '拖入 KGMA'), ' 即可转 MP3'),
          h('span', { className: 'kgm-hint-extra' }, '· 或点此选择')),
          h('div', { className: 'kgm-location' },
            h('span', { className: 'kgm-location-label' }, '保存位置：'),
            !saveLocation.loaded
              ? h('span', { className: 'kgm-location-placeholder' }, '正在读取…')
              : saveLocation.saveDirectory
                ? h('span', { className: 'kgm-location-path', title: saveLocation.saveDirectory }, saveLocation.saveDirectory)
                : h('span', { className: 'kgm-location-placeholder' }, '默认（浏览器下载 + 工作区 kgma-mp3/）'),
            h('button', { type: 'button', className: 'kgm-location-btn', disabled: saveBusy, onClick: chooseSaveFolder, title: '打开系统文件夹选择窗口；以后转换成功的 MP3 会直接保存到所选目录' }, saveBusy ? '请稍候…' : saveLocation.saveDirectory ? '更改…' : '选择位置…'),
            saveLocation.saveDirectory ? h('button', { type: 'button', className: 'kgm-location-btn', disabled: saveBusy, onClick: clearSaveFolder, title: '不再使用固定文件夹，恢复浏览器下载 + 工作区 kgma-mp3' }, '恢复默认') : null,
            h('button', { type: 'button', className: 'kgm-location-btn', disabled: saveBusy, onClick: manualSaveFolder, title: '手动填写保存文件夹的绝对路径' }, '手动输入'),
            saveLocation.loaded && saveLocation.saveDirectory && saveLocation.available === false && !locationError
              ? h('div', { className: 'kgm-location-problem' }, '所选保存文件夹当前不可用，请重新选择。')
              : null,
            locationError ? h('div', { className: 'kgm-location-problem', role: 'alert' }, locationError) : null
          ),
          jobs.length > 0
            ? h('div', { className: 'kgm-jobs' }, jobs.map((job) => renderJob(job, removeJob, again, retryJob)))
            : null,
          h('div', { className: 'kgm-sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' }, announcement),
          h('input', {
            ref: inputRef,
            type: 'file',
            multiple: true,
            style: { display: 'none' },
            tabIndex: -1,
            'aria-hidden': 'true',
            onChange: pickFiles,
          })
        )
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'kgma-to-mp3',
          order: 80,
          label: 'KGMA → MP3',
        }, KgmaDropZone))
      },
    }
  },
})
