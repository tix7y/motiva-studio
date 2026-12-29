'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronRight,
  FileArchive, FileCode2, FileText, Folder, FolderOpen, Globe2, Grid2X2,
  Home, Layers3, LogOut, MousePointer2, ScanLine, Settings2, ShieldCheck,
  SlidersHorizontal, Upload, UserRound, X
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

type Tab = 'home' | 'catalog' | 'choose' | 'profile'
type Project = { id: string; name: string; source_type: string; status: string; created_at: string }
type Pattern = { id: string; name: string; category: string; description: string; duration: string; use: string }

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'catalog', label: 'Каталог', icon: Grid2X2 },
  { id: 'choose', label: 'Выбор', icon: Layers3 },
  { id: 'profile', label: 'Профиль', icon: UserRound },
]

const patterns: Pattern[] = [
  { id: 'reveal', name: 'Появление по слоям', category: 'Появление', description: 'Последовательное проявление заголовка и содержимого без резких скачков.', duration: '220 мс', use: 'Для первого экрана и длинных страниц' },
  { id: 'shared', name: 'Связанный переход', category: 'Переход', description: 'Карточка сохраняет визуальную связь при переходе к подробному виду.', duration: '220 мс', use: 'Для каталога и карточек проектов' },
  { id: 'press', name: 'Тактильный отклик', category: 'Взаимодействие', description: 'Короткий отклик на нажатие с небольшим смещением и уменьшением.', duration: '120 мс', use: 'Для кнопок и элементов управления' },
  { id: 'stack', name: 'Стопка карточек', category: 'Композиция', description: 'Переключение вариантов свайпом с сохранением контекста.', duration: '220 мс', use: 'Для выбора подходящего решения' },
  { id: 'sheet', name: 'Нижняя панель', category: 'Навигация', description: 'Панель появляется снизу и закрывается свайпом или нажатием вне области.', duration: '260 мс', use: 'Для фильтров и быстрого просмотра' },
  { id: 'compare', name: 'Сравнение состояний', category: 'Предпросмотр', description: 'Интерактивное сравнение исходного и обновлённого интерфейса.', duration: '180 мс', use: 'Для проверки результата' },
]

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]
const screenDuration = 0.22
const formatBytes = (bytes: number) => {
  if (bytes < 1024) return bytes + ' Б'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ'
  return (bytes / (1024 * 1024)).toFixed(2) + ' МБ'
}

export default function HomePage() {
  const [tab, setTab] = useState<Tab>('home')
  const [direction, setDirection] = useState(1)
  const [user, setUser] = useState<User | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [url, setUrl] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [sourceMode, setSourceMode] = useState<'url' | 'files'>('url')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sheet, setSheet] = useState<'filters' | 'pattern' | 'settings' | null>(null)
  const [selectedPattern, setSelectedPattern] = useState<Pattern>(patterns[0])
  const [category, setCategory] = useState('Все')
  const [stackIndex, setStackIndex] = useState(0)
  const [compare, setCompare] = useState(52)
  const [motionOn, setMotionOn] = useState(true)
  const [hoverOn, setHoverOn] = useState(true)
  const [studioOpen, setStudioOpen] = useState(false)
  const [introOpen, setIntroOpen] = useState(false)
  const [introSeen, setIntroSeen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const reduceMotion = useReducedMotion()
  const supabase = useMemo(() => {
    try { return createClient() } catch { return null }
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
    return () => listener.subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!supabase || !user) return
    supabase.from('projects').select('id,name,source_type,status,created_at').order('created_at', { ascending: false })
      .then(({ data, error }) => { if (error) setMessage(error.message); else setProjects((data ?? []) as Project[]) })
  }, [supabase, user])

  useEffect(() => {
    if (introSeen || reduceMotion) return
    const timer = window.setTimeout(() => { setIntroOpen(true); setIntroSeen(true) }, 250)
    return () => window.clearTimeout(timer)
  }, [introSeen, reduceMotion])

  useEffect(() => {
    if (!sheet && !authOpen && !introOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setSheet(null); setAuthOpen(false); setIntroOpen(false) } }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey) }
  }, [sheet, authOpen, introOpen])

  const changeTab = (next: Tab) => {
    if (next === tab) return
    setDirection(tabs.findIndex(x => x.id === next) >= tabs.findIndex(x => x.id === tab) ? 1 : -1)
    setStudioOpen(false)
    setTab(next)
    setMessage('')
  }

  const acceptFiles = (list: FileList | File[]) => {
    const allowed = Array.from(list).filter(file => /\.(html?|css|js|zip)$/i.test(file.name))
    setFiles(allowed)
    setMessage(allowed.length ? 'Добавлено файлов: ' + allowed.length : 'Выбери файлы HTML, CSS, JS или ZIP.')
  }

  const fileTree = useMemo(() => {
    return [...files].sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name))
  }, [files])
  const totalSize = files.reduce((sum, file) => sum + file.size, 0)

  const saveUrl = async () => {
    setMessage('')
    let parsed: URL
    try { parsed = new URL(url.trim()) } catch { setMessage('Проверь адрес сайта. Нужна полная ссылка.'); return }
    if (parsed.protocol !== 'https:') { setMessage('Поддерживаются только ссылки с HTTPS.'); return }
    if (!supabase || !user) { setAuthOpen(true); setMessage('Войди, чтобы сохранить сайт в проектах.'); return }
    setBusy(true)
    const { error } = await supabase.from('projects').insert({
      user_id: user.id, name: parsed.hostname, source_type: 'url',
      source_url: parsed.toString(), status: 'draft'
    })
    if (error) setMessage(error.message)
    else {
      setUrl('')
      setMessage('Ссылка добавлена в проекты. Для реального анализа содержимого нужен серверный модуль импорта.')
      const { data } = await supabase.from('projects').select('id,name,source_type,status,created_at').order('created_at', { ascending: false })
      setProjects((data ?? []) as Project[])
    }
    setBusy(false)
  }

  const uploadFiles = async () => {
    if (!files.length) { fileInput.current?.click(); return }
    if (!supabase || !user) { setAuthOpen(true); setMessage('Войди, чтобы сохранить исходники.'); return }
    setBusy(true); setMessage('')
    const name = files.length === 1 ? files[0].name.replace(/\.[^.]+$/, '') : 'Проект · ' + files.length + ' файлов'
    const { data: project, error: projectError } = await supabase.from('projects')
      .insert({ user_id: user.id, name, source_type: 'upload', status: 'processing' }).select('id').single()
    if (projectError || !project) { setMessage(projectError?.message ?? 'Не удалось создать проект.'); setBusy(false); return }
    const failures: string[] = []
    for (const file of files) {
      const relative = file.webkitRelativePath || file.name
      const path = user.id + '/' + project.id + '/' + relative.replaceAll('..', '_').replace(/^\/+/, '')
      const { error } = await supabase.storage.from('project-files').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false })
      if (error) { failures.push(file.name + ': ' + error.message); continue }
      const { error: rowError } = await supabase.from('project_files').insert({
        project_id: project.id, user_id: user.id, storage_path: path,
        file_name: relative, mime_type: file.type || null, size_bytes: file.size
      })
      if (rowError) failures.push(file.name + ': ' + rowError.message)
    }
    await supabase.from('projects').update({ status: failures.length ? 'failed' : 'ready' }).eq('id', project.id)
    setFiles([])
    if (fileInput.current) fileInput.current.value = ''
    if (folderInput.current) folderInput.current.value = ''
    setMessage(failures.length ? 'Часть файлов не загрузилась: ' + failures.join(' · ') : 'Исходники сохранены в приватном хранилище.')
    const { data } = await supabase.from('projects').select('id,name,source_type,status,created_at').order('created_at', { ascending: false })
    setProjects((data ?? []) as Project[])
    setBusy(false)
  }

  const signIn = async () => {
    if (!supabase) { setMessage('Переменные Supabase пока не настроены.'); return }
    setBusy(true); setMessage('')
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    setMessage(result.error?.message ?? (authMode === 'signup' ? 'Проверь почту для подтверждения регистрации.' : 'Вход выполнен.'))
    if (!result.error && authMode === 'signin') setAuthOpen(false)
    setBusy(false)
  }

  const signGoogle = async () => {
    if (!supabase) { setMessage('Переменные Supabase пока не настроены.'); return }
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) setMessage(error.message)
  }

  const openPattern = (pattern: Pattern) => { setSelectedPattern(pattern); setSheet('pattern') }
  const nextPattern = (step: number) => setStackIndex(index => (index + step + patterns.length) % patterns.length)
  const filteredPatterns = category === 'Все' ? patterns : patterns.filter(item => item.category === category)
  const categories = ['Все', ...Array.from(new Set(patterns.map(item => item.category)))]

  const renderProjectList = (items: Project[]) => items.length ? (
    <div className="project-list">{items.map(project => (
      <button className="project-row" key={project.id} onClick={() => setStudioOpen(true)}>
        <span className="project-type">{project.source_type === 'url' ? <Globe2 size={18}/> : <Folder size={18}/>}</span>
        <span className="project-copy"><strong>{project.name}</strong><small>{project.source_type === 'url' ? 'Сайт по ссылке' : 'Загруженные исходники'} · {new Date(project.created_at).toLocaleDateString('ru-RU')}</small></span>
        <span className={'project-state ' + project.status}>{project.status === 'ready' ? 'Готово' : project.status === 'failed' ? 'Ошибка' : 'Черновик'}</span>
        <ChevronRight size={17}/>
      </button>
    ))}</div>
  ) : <div className="empty-projects"><FolderOpen size={22}/><span>Здесь появятся добавленные сайты и исходники.</span></div>

  const pageVariants = reduceMotion ? {
    initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }
  } : {
    initial: (d: number) => ({ opacity: 0, x: d * 12 }),
    animate: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: d * -8 }),
  }

  return <main className="app-shell">
    <header className="topbar">
      <button className="wordmark" onClick={() => { setStudioOpen(false); changeTab('home') }} aria-label="На главную">
        <motion.span layoutId="motiva-mark" className="brand-symbol"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 24V8l11 10L27 8v16" /></svg></motion.span>
        <span>Motiva</span>
      </button>
      <nav className="desktop-nav" aria-label="Основная навигация">
        {tabs.map(item => { const Icon = item.icon; return <button key={item.id} className={'desktop-nav-item ' + (tab === item.id ? 'active' : '')} onClick={() => changeTab(item.id)}><Icon size={16}/>{item.label}{tab === item.id && <motion.i layoutId="desktop-indicator"/>}</button> })}
      </nav>
      <div className="topbar-right">
        <span className="secure-note"><ShieldCheck size={15}/> Личное пространство</span>
        {user ? <button className="avatar-button" onClick={() => changeTab('profile')} aria-label="Профиль">{(user.email?.[0] ?? 'П').toUpperCase()}</button> : <button className="button button-secondary button-compact" onClick={() => setAuthOpen(true)}>Войти</button>}
      </div>
    </header>

    <AnimatePresence mode="wait" custom={direction}>
      {studioOpen ? <motion.section key="studio" className="page-wrap" custom={direction} variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: reduceMotion ? .01 : screenDuration, ease }}>
        <button className="back-link" onClick={() => setStudioOpen(false)}><ArrowLeft size={16}/> Назад к проектам</button>
        <div className="page-heading"><div><span className="kicker">Предпросмотр проекта</span><h1>Сравнение <span>интерфейса</span></h1><p>Сравни исходное состояние с обновлённой композицией.</p></div><button className="button button-secondary" onClick={() => setSheet('settings')}><Settings2 size={16}/> Настройки</button></div>
        <div className="compare-panel">
          <div className="compare-labels"><span>Исходный вид</span><span>Обновлённый вид</span></div>
          <div className="compare-stage">
            <div className="compare-after">
              <div className="demo-site demo-after">
                <div className="demo-site-nav"><span className="demo-logo">atelier<span>.</span></span><span>Коллекция　 О студии　 Контакты</span><span className="demo-nav-dot"/></div>
                <div className="demo-site-body"><div><small>НОВАЯ КОЛЛЕКЦИЯ · 2026</small><h2>Форма<br/>и <i>материал.</i></h2><p>Предметы, в которых простота становится характером.</p><button className={hoverOn ? 'is-hovered' : ''}>Смотреть коллекцию <ArrowUpRight size={14}/></button></div><div className="demo-product"><div className="product-arch"/><div className="product-vase"/></div></div>
              </div>
            </div>
            <div className="compare-before" style={{ clipPath: 'inset(0 ' + (100 - compare) + '% 0 0)' }}>
              <div className="demo-site demo-before">
                <div className="demo-site-nav"><span className="demo-logo">atelier</span><span>Главная　 Каталог　 О нас</span><span className="demo-nav-dot"/></div>
                <div className="demo-site-body"><div><small>Добро пожаловать</small><h2>Красивые<br/>вещи для <i>дома</i></h2><p>Большой выбор товаров для вашего интерьера и уюта.</p><button>Подробнее <ArrowUpRight size={14}/></button></div><div className="product-basic"><div/><span/></div></div>
              </div>
            </div>
            <div className="compare-divider" style={{ left: compare + '%' }}><span><ArrowLeft size={12}/><ArrowRight size={12}/></span></div>
            <input aria-label="Положение сравнения" className="compare-range" type="range" min="0" max="100" value={compare} onChange={event => setCompare(Number(event.target.value))}/>
          </div>
          <div className="compare-foot"><span>Перемести ползунок, чтобы сравнить два состояния</span><strong className="tabular">{compare}%</strong></div>
        </div>
        <div className="motion-settings">
          <div><span className="kicker">Поведение</span><h2>Управление движением</h2><p>Включай только те эффекты, которые помогают понять интерфейс.</p></div>
          <label className="switch-row"><span><strong>Переходы между состояниями</strong><small>Короткое смещение и проявление</small></span><input type="checkbox" checked={motionOn} onChange={e => setMotionOn(e.target.checked)}/><i/></label>
          <label className="switch-row"><span><strong>Отклик при наведении</strong><small>Подсветка интерактивных элементов</small></span><input type="checkbox" checked={hoverOn} onChange={e => setHoverOn(e.target.checked)}/><i/></label>
          <div className="motion-sample"><motion.div animate={motionOn && !reduceMotion ? { opacity: [0.5, 1], x: [8, 0] } : { opacity: 1, x: 0 }} transition={{ duration: .22, ease }}>Пример перехода</motion.div><button className="button button-secondary" onClick={() => { setCompare(52); setMotionOn(true); setHoverOn(true) }}>Сбросить</button></div>
        </div>
      </motion.section> : tab === 'home' ? <motion.section key="home" className="page-wrap" custom={direction} variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: .22, ease }}>
        <div className="hero-layout">
          <div className="hero-copy-block">
            <span className="kicker">Рабочее пространство для интерфейсов</span>
            <h1>Сайт. <span>Новый ритм.</span></h1>
            <p>Добавь ссылку или исходники. Подготовь интерфейс к точным переходам, аккуратным состояниям и продуманному движению.</p>
            <div className="hero-actions"><button className="button button-primary" onClick={() => document.getElementById('connect-site')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })}>Добавить сайт <ArrowUpRight size={16}/></button><button className="button button-text" onClick={() => changeTab('catalog')}>Открыть каталог <ArrowRight size={16}/></button></div>
            <div className="hero-proof"><span><Check size={14}/> Приватное хранение</span><span><Check size={14}/> Контроль анимаций</span></div>
          </div>
          <div className="hero-preview">
            <div className="preview-topline"><span>Предпросмотр интерфейса</span><span className="preview-live"><i/> Живое состояние</span></div>
            <div className="preview-browser">
              <div className="browser-bar"><span/><span/><span/><div>atelier-studio.site</div><ChevronDown size={13}/></div>
              <motion.div className="browser-content" layout>
                <div className="browser-nav"><strong>atelier<span>.</span></strong><span>Коллекция　 О студии　 Контакты</span><button onClick={() => setHoverOn(!hoverOn)} aria-label="Переключить состояние наведения"><MousePointer2 size={15}/></button></div>
                <div className="browser-hero">
                  <div><small>Предметный дизайн · 2026</small><h2>Простота<br/>в каждой <i>линии.</i></h2><p>Форма, материал и пространство в едином языке.</p><motion.button whileTap={reduceMotion ? {} : { scale: .97, y: 1 }} className={hoverOn ? 'preview-cta is-hovered' : 'preview-cta'} onClick={() => setHoverOn(!hoverOn)}>Открыть коллекцию <ArrowUpRight size={13}/></motion.button></div>
                  <div className="preview-object"><div className="object-oval"/><div className="object-vase"/></div>
                </div>
                <div className="browser-bottom"><span>01 / 04</span><span>Коллекция предметов</span><span>2026</span></div>
              </motion.div>
            </div>
            <div className="preview-caption"><span>Карточка сайта · интерактивное состояние</span><button onClick={() => setStudioOpen(true)}>Сравнить вид <ArrowUpRight size={14}/></button></div>
          </div>
        </div>

        <section className="connect-section" id="connect-site">
          <div className="section-title"><div><span className="kicker">Первый шаг</span><h2>Добавить свой сайт</h2><p>Выбери способ передачи исходных материалов.</p></div><span className="section-number">01</span></div>
          <div className="source-card">
            <div className="source-tabs"><button className={sourceMode === 'url' ? 'selected' : ''} onClick={() => setSourceMode('url')}><Globe2 size={16}/> По ссылке</button><button className={sourceMode === 'files' ? 'selected' : ''} onClick={() => setSourceMode('files')}><FolderOpen size={16}/> Файлы / папка</button></div>
            {sourceMode === 'url' ? <div className="source-content">
              <label className="field-label" htmlFor="site-url">Адрес сайта</label>
              <div className="url-field"><Globe2 size={17}/><input id="site-url" type="url" value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveUrl()} placeholder="https://example.com"/><button className="button button-primary" disabled={busy || !url.trim()} onClick={saveUrl}>{busy ? 'Сохранение…' : 'Добавить сайт'} <ArrowUpRight size={15}/></button></div>
              <div className="url-hint"><ShieldCheck size={14}/> Поддерживается защищённое соединение HTTPS</div>
              {url.trim() && <div className="analysis-card"><div className="analysis-icon"><ScanLine size={18}/></div><div><strong>Карточка анализа</strong><span>{url.trim()}</span><small>Адрес будет сохранён в твоих проектах</small></div><span className="analysis-state">{url.trim().startsWith('https://') ? 'Готова к добавлению' : 'Нужен HTTPS'}</span></div>}
            </div> : <div className="source-content">
              <input ref={fileInput} className="visually-hidden" type="file" multiple accept=".html,.htm,.css,.js,.zip" onChange={e => e.target.files && acceptFiles(e.target.files)}/>
              <input ref={folderInput} className="visually-hidden" type="file" multiple onChange={e => e.target.files && acceptFiles(e.target.files)} {...({ webkitdirectory: '' } as unknown as import('react').InputHTMLAttributes<HTMLInputElement>)}/>
              <div className={'drop-zone ' + (dragging ? 'is-dragging' : '')} onDragOver={e => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); acceptFiles(e.dataTransfer.files) }}>
                <div className="drop-icon"><Upload size={21}/></div><strong>Перетащи файлы сюда</strong><span>HTML, CSS, JS или ZIP · можно выбрать несколько</span>
                <div className="drop-actions"><button className="button button-secondary" onClick={() => fileInput.current?.click()}>Выбрать файлы</button><button className="button button-secondary" onClick={() => folderInput.current?.click()}>Выбрать папку</button></div>
              </div>
              {files.length > 0 && <div className="file-summary"><div className="file-summary-head"><div><strong>Состав проекта</strong><span>{files.length} файлов · {formatBytes(totalSize)}</span></div><button className="clear-files" onClick={() => setFiles([])}>Очистить</button></div><div className="file-tree">{fileTree.slice(0, 8).map((file, index) => <div className="file-tree-row" key={file.name + index}><span className="file-tree-icon">{file.name.endsWith('.zip') ? <FileArchive size={15}/> : file.name.endsWith('.html') || file.name.endsWith('.htm') ? <FileCode2 size={15}/> : <FileText size={15}/>}</span><span>{file.webkitRelativePath || file.name}</span><small>{formatBytes(file.size)}</small></div>)}{files.length > 8 && <div className="file-tree-more">И ещё {files.length - 8} файлов</div>}</div><button className="button button-primary upload-button" disabled={busy} onClick={uploadFiles}>{busy ? 'Загрузка…' : 'Загрузить исходники'} <ArrowUpRight size={15}/></button></div>}
            </div>}
            {message && <p className="feedback" role="status">{message}</p>}
          </div>
        </section>

        <section className="projects-section"><div className="section-title"><div><span className="kicker">Рабочее пространство</span><h2>Твои проекты</h2></div><button className="button button-text" onClick={() => setStudioOpen(true)}>Предпросмотр <ArrowUpRight size={15}/></button></div>{renderProjectList(projects.slice(0, 4))}</section>
      </motion.section> : tab === 'catalog' ? <motion.section key="catalog" className="page-wrap" custom={direction} variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: .22, ease }}>
        <div className="page-heading"><div><span className="kicker">Библиотека решений</span><h1>Каталог <span>движения</span></h1><p>Паттерны для переходов, состояний и взаимодействий.</p></div><button className="button button-secondary" onClick={() => setSheet('filters')}><SlidersHorizontal size={16}/> Фильтры</button></div>
        <div className="filter-row">{categories.map(item => <button key={item} className={category === item ? 'filter-chip active' : 'filter-chip'} onClick={() => setCategory(item)}>{item}</button>)}</div>
        <div className="pattern-grid">{filteredPatterns.map((item, index) => <motion.button key={item.id} layoutId={'pattern-' + item.id} className="pattern-card" onClick={() => openPattern(item)} whileTap={reduceMotion ? {} : { scale: .97, y: 1 }} transition={{ duration: .18, ease }}>
          <div className={'pattern-art art-' + item.id}><div className="art-frame"><span/><span/><span/><span/></div><div className="pattern-demo">{item.id === 'reveal' ? <><i/><i/><i/></> : item.id === 'shared' ? <><b/><b/></> : item.id === 'press' ? <><b>↗</b></> : item.id === 'stack' ? <><b/><b/><b/></> : item.id === 'sheet' ? <><b/><i/></> : <><b/><i/></>}</div><span className="pattern-art-number">{String(index + 1).padStart(2, '0')}</span></div>
          <div className="pattern-card-copy"><span>{item.category} · {item.duration}</span><h3>{item.name}</h3><p>{item.description}</p><div>Подробнее <ArrowUpRight size={14}/></div></div>
        </motion.button>)}</div>
      </motion.section> : tab === 'choose' ? <motion.section key="choose" className="page-wrap" custom={direction} variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: .22, ease }}>
        <div className="page-heading"><div><span className="kicker">Подбор решения</span><h1>Выбери <span>направление</span></h1><p>Листай варианты и открывай подходящий паттерн.</p></div><span className="step-count tabular">{String(stackIndex + 1).padStart(2, '0')} / {String(patterns.length).padStart(2, '0')}</span></div>
        <div className="stack-area">
          <div className="stack-counter">{String(stackIndex + 1).padStart(2, '0')} <span>из {String(patterns.length).padStart(2, '0')}</span></div>
          <div className="stack-cards">{[2,1,0].map(offset => { const index = (stackIndex + offset) % patterns.length; const item = patterns[index]; return <motion.div key={item.id} className={'stack-card stack-card-' + offset} style={{ zIndex: 3 - offset }} drag={offset === 0 && !reduceMotion ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={.22} onDragEnd={(_, info) => { if (info.offset.x < -70 || info.velocity.x < -450) nextPattern(1); if (info.offset.x > 70 || info.velocity.x > 450) nextPattern(-1) }}><div className={'stack-visual art-' + item.id}><div className="stack-visual-mark"><div/><div/><div/></div></div><div className="stack-card-content"><span>{item.category}</span><h2>{item.name}</h2><p>{item.description}</p><div className="stack-use"><span>Подходит для</span><strong>{item.use}</strong></div></div></motion.div> })}</div>
          <div className="stack-controls"><button className="round-control" onClick={() => nextPattern(-1)} aria-label="Предыдущий вариант"><ArrowLeft size={18}/></button><button className="button button-primary" onClick={() => openPattern(patterns[stackIndex])}>Посмотреть решение <ArrowUpRight size={15}/></button><button className="round-control" onClick={() => nextPattern(1)} aria-label="Следующий вариант"><ArrowRight size={18}/></button></div>
          <span className="stack-hint">Также можно листать карточки свайпом</span>
        </div>
      </motion.section> : <motion.section key="profile" className="page-wrap" custom={direction} variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: .22, ease }}>
        <div className="page-heading"><div><span className="kicker">Настройки пространства</span><h1>Твой <span>профиль</span></h1><p>Управление аккаунтом и параметрами приложения.</p></div></div>
        <div className="profile-card"><div className="profile-avatar">{user ? (user.email?.[0] ?? 'П').toUpperCase() : 'Г'}</div><div className="profile-info"><span className="kicker">Аккаунт</span><h2>{user?.email ?? 'Гостевой режим'}</h2><p>{user ? 'Аккаунт подключён. Проекты сохраняются в твоём пространстве.' : 'Войди, чтобы хранить проекты и исходные файлы.'}</p></div>{user ? <button className="button button-secondary" onClick={async () => { await supabase?.auth.signOut(); setProjects([]); setMessage('Ты вышел из аккаунта.') }}><LogOut size={15}/> Выйти</button> : <button className="button button-primary" onClick={() => setAuthOpen(true)}>Войти <ArrowUpRight size={15}/></button>}</div>
        <div className="settings-list"><button onClick={() => setIntroOpen(true)}><span><strong>Повторить интро</strong><small>Показать анимацию логотипа и названия</small></span><ArrowUpRight size={16}/></button><button onClick={() => setSheet('settings')}><span><strong>Настройки движения</strong><small>Параметры анимаций и интерфейса</small></span><ArrowUpRight size={16}/></button><div><span><strong>Хранилище</strong><small>Приватное хранилище Supabase</small></span><ShieldCheck size={17}/></div><a href="https://github.com/tix7y/motiva-studio" target="_blank" rel="noreferrer"><span><strong>Исходный код</strong><small>Репозиторий проекта на GitHub</small></span><ArrowUpRight size={16}/></a></div>
        {message && <p className="feedback">{message}</p>}
      </motion.section>}
    </AnimatePresence>

    <nav className="mobile-tabbar" aria-label="Основные разделы">{tabs.map(item => { const Icon = item.icon; return <button key={item.id} className={'mobile-tab ' + (tab === item.id && !studioOpen ? 'active' : '')} onClick={() => changeTab(item.id)}><span className="mobile-tab-icon"><Icon size={19} strokeWidth={1.7}/>{tab === item.id && !studioOpen && <motion.i layoutId="mobile-tab-indicator" transition={{ duration: .22, ease }}/>}</span><span>{item.label}</span></button> })}</nav>

    <AnimatePresence>{sheet && <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(null)}>
      <motion.section className="bottom-sheet" role="dialog" aria-modal="true" drag="y" dragDirectionLock dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .35 }} onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 650) setSheet(null) }} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: reduceMotion ? .01 : .26, ease }} onClick={e => e.stopPropagation()}>
        <div className="sheet-handle-wrap"><span className="sheet-handle"/></div>
        <div className="sheet-header"><div><span className="kicker">{sheet === 'filters' ? 'Каталог' : sheet === 'settings' ? 'Параметры' : 'Библиотека решений'}</span><h2>{sheet === 'filters' ? 'Фильтры каталога' : sheet === 'settings' ? 'Настройки движения' : selectedPattern.name}</h2></div><button className="icon-button" onClick={() => setSheet(null)} aria-label="Закрыть"><X size={18}/></button></div>
        {sheet === 'filters' ? <div className="sheet-content"><p>Показывать паттерны по назначению.</p><div className="sheet-options">{categories.map(item => <button key={item} className={category === item ? 'sheet-option active' : 'sheet-option'} onClick={() => { setCategory(item); setSheet(null) }}>{item}{category === item && <Check size={16}/>}</button>)}</div></div> : sheet === 'settings' ? <div className="sheet-content"><p>Настрой движение интерфейса под свои предпочтения.</p><label className="switch-row"><span><strong>Переходы между экранами</strong><small>Направленное появление и исчезновение</small></span><input type="checkbox" checked={motionOn} onChange={e => setMotionOn(e.target.checked)}/><i/></label><label className="switch-row"><span><strong>Отклик при наведении</strong><small>Изменение состояния интерактивных элементов</small></span><input type="checkbox" checked={hoverOn} onChange={e => setHoverOn(e.target.checked)}/><i/></label></div> : <div className="sheet-content"><motion.div layoutId={'pattern-' + selectedPattern.id} className={'sheet-pattern-art art-' + selectedPattern.id}><div className="stack-visual-mark"><div/><div/><div/></div></motion.div><p>{selectedPattern.description}</p><div className="pattern-detail"><span>Длительность</span><strong>{selectedPattern.duration}</strong></div><div className="pattern-detail"><span>Применение</span><strong>{selectedPattern.use}</strong></div><button className="button button-primary sheet-primary" onClick={() => { setSheet(null); setStudioOpen(true) }}>Открыть в предпросмотре <ArrowUpRight size={15}/></button></div>}
      </motion.section>
    </motion.div>}</AnimatePresence>

    <AnimatePresence>{introOpen && <motion.div className="intro-overlay" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? .01 : .32 }}>
      <button className="intro-skip" onClick={() => setIntroOpen(false)}>Пропустить <ArrowUpRight size={14}/></button>
      <div className="intro-lockup"><motion.svg layoutId={reduceMotion ? undefined : 'motiva-mark'} viewBox="0 0 100 100" className="intro-logo"><motion.path d="M15 78V22L50 56L85 22V78" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: reduceMotion ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduceMotion ? .01 : .95, ease }}/></motion.svg><motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduceMotion ? 0 : .8, duration: reduceMotion ? .01 : .45, ease }}><span>Motiva</span><small>Пространство для движения интерфейсов</small></motion.div></div>
      <motion.div className="intro-progress" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reduceMotion ? .01 : 2.15, ease: 'linear' }} onAnimationComplete={() => setIntroOpen(false)}/>
    </motion.div>}</AnimatePresence>

    <AnimatePresence>{authOpen && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={e => { if (e.target === e.currentTarget) setAuthOpen(false) }}><motion.div className="auth-modal" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: .22, ease }}><button className="modal-close" onClick={() => setAuthOpen(false)} aria-label="Закрыть"><X size={18}/></button><span className="kicker">Аккаунт Motiva</span><h2>{authMode === 'signin' ? 'С возвращением' : 'Создать аккаунт'}</h2><p>Сохраняй проекты и исходные материалы в личном пространстве.</p><label>Электронная почта<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com"/></label><label>Пароль<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Не менее 6 символов"/></label><button className="button button-primary auth-submit" disabled={busy || !email || password.length < 6} onClick={signIn}>{busy ? 'Подожди…' : authMode === 'signin' ? 'Войти' : 'Зарегистрироваться'} <ArrowUpRight size={15}/></button><button className="google-button" onClick={signGoogle}>Продолжить через Google</button><div className="auth-switch">{authMode === 'signin' ? 'Нет аккаунта?' : 'Уже зарегистрирован?'} <button onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}>{authMode === 'signin' ? 'Создать' : 'Войти'}</button></div>{message && <p className="feedback">{message}</p>}</motion.div></motion.div>}</AnimatePresence>
  </main>
}
