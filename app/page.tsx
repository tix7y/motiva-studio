'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Check, ChevronRight, CircleHelp, CloudUpload, Code2, FileArchive, FileCode2, Folder, Github, Globe2, Layers3, LogOut, Menu, MousePointer2, Play, Plus, ScanLine, ShieldCheck, Sparkles, Upload, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type Tab = 'overview' | 'catalog' | 'studio' | 'profile'
type Project = { id: string; name: string; source_type: string; status: string; created_at: string }

const patterns = [
  { id: 'reveal', name: 'Editorial reveal', category: 'Появление', note: 'Точная последовательность для заголовков и контента.', duration: '640 ms', tag: '01' },
  { id: 'magnetic', name: 'Magnetic focus', category: 'Интерактив', note: 'Мягкая реакция элемента на движение курсора.', duration: '280 ms', tag: '02' },
  { id: 'shared', name: 'Shared transition', category: 'Переход', note: 'Связное перемещение между состояниями интерфейса.', duration: '520 ms', tag: '03' },
  { id: 'stack', name: 'Layered stack', category: 'Композиция', note: 'Глубина и порядок без тяжёлого 3D.', duration: '460 ms', tag: '04' },
]

export default function Home() {
  const [tab, setTab] = useState<Tab>('overview')
  const [user, setUser] = useState<any>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [url, setUrl] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [preview, setPreview] = useState('reveal')
  const [mobileNav, setMobileNav] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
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
    if (!supabase || !user) { setProjects([]); return }
    supabase.from('projects').select('id,name,source_type,status,created_at').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) setMessage(error.message)
      else setProjects((data ?? []) as Project[])
    })
  }, [supabase, user])

  const chooseFiles = (list: FileList | null) => {
    if (!list) return
    const allowed = Array.from(list).filter(file => /\.(html?|css|js|mjs|json|zip|png|jpe?g|webp|svg)$/i.test(file.name))
    setFiles(allowed)
    setMessage(allowed.length ? `Выбрано файлов: ${allowed.length}` : 'Поддерживаются HTML, CSS, JS, ZIP и изображения.')
  }

  const saveUrl = async () => {
    setMessage('')
    let parsed: URL
    try { parsed = new URL(url.trim()) } catch { setMessage('Введи корректную HTTPS-ссылку.'); return }
    if (parsed.protocol !== 'https:') { setMessage('Разрешены только HTTPS-ссылки.'); return }
    if (!supabase || !user) { setAuthOpen(true); setMessage('Войди в аккаунт, чтобы сохранить проект.'); return }
    setBusy(true)
    const { error } = await supabase.from('projects').insert({ user_id: user.id, name: parsed.hostname, source_type: 'url', source_url: parsed.toString(), status: 'draft' })
    if (error) setMessage(error.message)
    else { setUrl(''); setMessage('Ссылка сохранена. Автоматический обход и импорт страницы подключаются отдельным серверным модулем.'); const { data } = await supabase.from('projects').select('id,name,source_type,status,created_at').order('created_at', { ascending: false }); setProjects((data ?? []) as Project[]) }
    setBusy(false)
  }

  const uploadFiles = async () => {
    if (!files.length) { fileInput.current?.click(); return }
    if (!supabase || !user) { setAuthOpen(true); setMessage('Войди в аккаунт, чтобы загрузить файлы.'); return }
    setBusy(true); setMessage('')
    const name = files.length === 1 ? files[0].name.replace(/\.[^.]+$/, '') : `Новый проект · ${files.length} файлов`
    const { data: project, error: projectError } = await supabase.from('projects').insert({ user_id: user.id, name, source_type: 'upload', status: 'processing' }).select('id').single()
    if (projectError || !project) { setMessage(projectError?.message ?? 'Не удалось создать проект.'); setBusy(false); return }
    const failures: string[] = []
    for (const file of files) {
      const path = `${user.id}/${project.id}/${file.name.replaceAll('/', '_')}`
      const { error } = await supabase.storage.from('project-files').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false })
      if (error) { failures.push(`${file.name}: ${error.message}`); continue }
      const { error: rowError } = await supabase.from('project_files').insert({ project_id: project.id, user_id: user.id, storage_path: path, file_name: file.name, mime_type: file.type || null, size_bytes: file.size })
      if (rowError) failures.push(`${file.name}: ${rowError.message}`)
    }
    await supabase.from('projects').update({ status: failures.length ? 'failed' : 'ready' }).eq('id', project.id)
    setFiles([]); if (fileInput.current) fileInput.current.value = ''
    setMessage(failures.length ? `Загрузка завершилась с ошибками: ${failures.join(' · ')}` : 'Файлы загружены в приватное хранилище.')
    const { data } = await supabase.from('projects').select('id,name,source_type,status,created_at').order('created_at', { ascending: false }); setProjects((data ?? []) as Project[])
    setBusy(false)
  }

  const signIn = async () => {
    if (!supabase) { setMessage('Сначала добавь переменные Supabase в окружение.'); return }
    setBusy(true); setMessage('')
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    setMessage(result.error?.message ?? (authMode === 'signup' ? 'Проверь почту для подтверждения регистрации.' : 'Вход выполнен.'))
    if (!result.error && authMode === 'signin') setAuthOpen(false)
    setBusy(false)
  }

  const signGoogle = async () => {
    if (!supabase) return setMessage('Сначала добавь переменные Supabase в окружение.')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) setMessage(error.message)
  }

  const navItems: { id: Tab; label: string; icon: typeof Layers3 }[] = [
    { id: 'overview', label: 'Обзор', icon: Layers3 }, { id: 'catalog', label: 'Каталог', icon: Sparkles }, { id: 'studio', label: 'Студия', icon: ScanLine }, { id: 'profile', label: 'Профиль', icon: MousePointer2 },
  ]

  return <main className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#top" onClick={() => setTab('overview')}><span className="brand-mark"><span /></span><span>motiva<span className="brand-dot">.</span><small>STUDIO</small></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">{navItems.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${tab === item.id ? 'active' : ''}`} onClick={() => { setTab(item.id); setMobileNav(false) }}><Icon size={17} strokeWidth={1.7}/>{item.label}{item.id === 'catalog' && <span className="nav-count">04</span>}</button> })}</nav>
      <div className="sidebar-bottom"><div className="storage-card"><div className="storage-icon"><ShieldCheck size={16}/></div><div><strong>Private workspace</strong><span>Файлы доступны только тебе</span></div><span className="online-dot"/></div><a className="github-link" href="https://github.com/tix7y/motiva-studio" target="_blank" rel="noreferrer"><Github size={15}/> GitHub repository <ArrowUpRight size={13}/></a><div className="sidebar-foot">MOTIVA STUDIO <span>v1.0 / EARLY ACCESS</span></div></div>
    </aside>

    <section className="main-area" id="top">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMobileNav(!mobileNav)} aria-label="Открыть меню"><Menu size={19}/></button><div className="breadcrumb">Workspace <ChevronRight size={13}/><span>{navItems.find(x => x.id === tab)?.label}</span></div><div className="top-actions"><span className="system-status"><i/> SYSTEM OPERATIONAL</span>{user ? <button className="user-chip" onClick={() => setTab('profile')}><span className="user-avatar">{(user.email?.[0] ?? 'U').toUpperCase()}</span>{user.email}</button> : <button className="button button-small button-quiet" onClick={() => setAuthOpen(true)}>Войти <ArrowUpRight size={14}/></button>}</div></header>

      <AnimatePresence mode="wait">
        {tab === 'overview' && <motion.div key="overview" className="page-content" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.28}}>
          <div className="eyebrow"><span className="eyebrow-line"/> MOTION DESIGN WORKSPACE <span className="eyebrow-index">01 / 04</span></div>
          <div className="hero-grid"><div><h1>Движение,<br/><em>которое</em> работает.</h1><p className="hero-copy">Анализируй интерфейсы. Собирай анимации. Создавай цифровой опыт с точным характером.</p><div className="hero-ctas"><button className="button button-primary" onClick={() => setTab('studio')}>Открыть студию <ArrowUpRight size={16}/></button><button className="text-button" onClick={() => setTab('catalog')}>Изучить каталог <ChevronRight size={15}/></button></div></div><div className="hero-art" aria-label="Анимированная композиция"><div className="art-grid"/><motion.div className="art-orbit orbit-one" animate={{rotate:360}} transition={{duration:28,repeat:Infinity,ease:'linear'}}/><motion.div className="art-orbit orbit-two" animate={{rotate:-360}} transition={{duration:38,repeat:Infinity,ease:'linear'}}/><motion.div className="art-core" animate={{scale:[1,1.045,1],rotate:[0,5,0]}} transition={{duration:5,repeat:Infinity,ease:'easeInOut'}}><span className="core-cross">+</span></motion.div><div className="art-coordinate">48° 51′ 24.0″ N<br/>02° 21′ 08.0″ E</div><div className="art-caption">MOTION STUDY <b>№ 001</b></div></div></div>
          <div className="section-rule"><span>START HERE</span><span>BUILD WITH INTENTION</span></div>
          <div className="action-grid"><article className="action-card"><div className="card-top"><span className="card-number">01</span><span className="card-icon"><Globe2 size={18}/></span></div><h3>Подключить сайт</h3><p>Добавь HTTPS-ссылку на интерфейс для следующего этапа анализа.</p><div className="url-entry"><Globe2 size={15}/><input value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveUrl()} placeholder="https://yourwebsite.com" aria-label="HTTPS ссылка"/><button onClick={saveUrl} disabled={busy}><ArrowUpRight size={16}/></button></div></article>
            <article className="action-card"><div className="card-top"><span className="card-number">02</span><span className="card-icon"><CloudUpload size={18}/></span></div><h3>Загрузить исходники</h3><p>HTML, CSS, JS, ZIP и изображения. Можно выбрать сразу несколько файлов.</p><input ref={fileInput} className="hidden-input" type="file" multiple accept=".html,.htm,.css,.js,.mjs,.json,.zip,.png,.jpg,.jpeg,.webp,.svg" onChange={e => chooseFiles(e.target.files)}/><button className="upload-zone" onClick={() => fileInput.current?.click()}><Upload size={16}/><span>{files.length ? `${files.length} файлов выбрано` : 'Выбрать файлы'}</span><span className="upload-shortcut">BROWSE</span></button><button className="text-button upload-submit" disabled={busy || !files.length} onClick={uploadFiles}>{busy ? 'Загрузка…' : 'Загрузить в workspace'} <ArrowUpRight size={14}/></button></article>
            <article className="action-card action-card-dark"><div className="card-top"><span className="card-number">03</span><span className="card-icon"><Sparkles size={18}/></span></div><h3>Выбрать движение</h3><p>Библиотека паттернов для интерфейсов: от микроинтеракций до переходов.</p><button className="dark-card-link" onClick={() => setTab('catalog')}>Открыть каталог <ArrowUpRight size={15}/></button><div className="card-watermark">M.</div></article></div>
          <div className="section-heading"><div><span className="micro-label">YOUR WORKSPACE</span><h2>Последние проекты</h2></div><button className="text-button" onClick={() => setTab('studio')}>Все проекты <ArrowUpRight size={14}/></button></div>
          {projects.length ? <div className="project-list">{projects.slice(0,4).map(project => <div className="project-row" key={project.id}><div className="project-file-icon">{project.source_type === 'url' ? <Globe2 size={17}/> : <Folder size={17}/>}</div><div className="project-meta"><strong>{project.name}</strong><span>{project.source_type === 'url' ? 'HTTPS source' : 'Uploaded files'} · {new Date(project.created_at).toLocaleDateString('ru-RU')}</span></div><span className={`status-pill ${project.status}`}>{project.status === 'ready' ? 'READY' : project.status.toUpperCase()}</span><ChevronRight size={16} className="muted-icon"/></div>)}</div> : <div className="empty-state"><Folder size={20}/><span>Здесь появятся твои проекты после первой загрузки.</span></div>}
          {message && <p className="feedback" role="status">{message}</p>}
        </motion.div>}

        {tab === 'catalog' && <motion.div key="catalog" className="page-content" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.28}}><div className="eyebrow"><span className="eyebrow-line"/> MOTION LIBRARY <span className="eyebrow-index">02 / 04</span></div><div className="page-title-row"><div><h1 className="subpage-title">Каталог <em>движения.</em></h1><p className="hero-copy">Набор выразительных паттернов. Каждый эффект решает конкретную задачу интерфейса.</p></div><span className="catalog-total">04 <small>PATTERNS</small></span></div><div className="pattern-grid">{patterns.map((item,index) => <motion.article className={`pattern-card ${preview === item.id ? 'pattern-selected' : ''}`} key={item.id} whileHover={{y:-4}} transition={{duration:.2}}><div className={`pattern-visual visual-${index}`}><motion.div className="visual-shape" animate={preview === item.id ? {rotate:[0,8,-5,0],scale:[1,1.08,1]} : {}} transition={{duration:2,repeat:preview === item.id?Infinity:0}}/><span className="visual-index">{item.tag}</span></div><div className="pattern-info"><div className="pattern-meta"><span>{item.category}</span><span>{item.duration}</span></div><h3>{item.name}</h3><p>{item.note}</p><button className="pattern-action" onClick={() => setPreview(preview === item.id ? '' : item.id)}>{preview === item.id ? 'Остановить' : 'Предпросмотр'} <Play size={12}/></button></div></motion.article>)}</div><div className="note-strip"><CircleHelp size={16}/><span>Каталог сейчас содержит стартовые демонстрационные паттерны. Сохранение пользовательских пресетов доступно после входа.</span></div></motion.div>}

        {tab === 'studio' && <motion.div key="studio" className="page-content" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.28}}><div className="eyebrow"><span className="eyebrow-line"/> PROJECT STUDIO <span className="eyebrow-index">03 / 04</span></div><h1 className="subpage-title">Твоя <em>студия.</em></h1><p className="hero-copy">Проекты, исходники и рабочие материалы в одном пространстве.</p><div className="studio-toolbar"><div><span className="micro-label">PROJECT LIBRARY</span><h2>{projects.length.toString().padStart(2,'0')} проекта</h2></div><button className="button button-primary" onClick={() => setTab('overview')}><Plus size={16}/> Новый проект</button></div>{projects.length ? <div className="project-list project-list-large">{projects.map(project => <div className="project-row" key={project.id}><div className="project-file-icon">{project.source_type === 'url' ? <Globe2 size={17}/> : <Folder size={17}/>}</div><div className="project-meta"><strong>{project.name}</strong><span>{project.source_type} · {new Date(project.created_at).toLocaleString('ru-RU')}</span></div><span className={`status-pill ${project.status}`}>{project.status.toUpperCase()}</span></div>)}</div> : <div className="studio-empty"><div className="empty-graphic"><Folder size={30}/><span/></div><h3>Пока нет проектов</h3><p>Добавь сайт по HTTPS или загрузи исходные файлы — они появятся здесь.</p><button className="button button-primary" onClick={() => setTab('overview')}>Создать первый проект <ArrowUpRight size={15}/></button></div>}{message && <p className="feedback">{message}</p>}</motion.div>}

        {tab === 'profile' && <motion.div key="profile" className="page-content" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.28}}><div className="eyebrow"><span className="eyebrow-line"/> ACCOUNT SETTINGS <span className="eyebrow-index">04 / 04</span></div><h1 className="subpage-title">Твой <em>профиль.</em></h1><div className="profile-card"><div className="profile-avatar">{user ? (user.email?.[0] ?? 'U').toUpperCase() : 'M'}</div><div className="profile-details"><span className="micro-label">ACCOUNT</span><h2>{user?.email ?? 'Гостевой режим'}</h2><p>{user ? 'Аккаунт подключён к Motiva Studio.' : 'Войди, чтобы сохранять проекты и исходники в приватном хранилище.'}</p></div>{user ? <button className="button button-quiet" onClick={async () => { await supabase?.auth.signOut(); setProjects([]); setMessage('Ты вышел из аккаунта.') }}><LogOut size={15}/> Выйти</button> : <button className="button button-primary" onClick={() => setAuthOpen(true)}>Войти в аккаунт <ArrowUpRight size={15}/></button>}</div><div className="settings-list"><div><span>Хранилище</span><strong>Private · Supabase Storage</strong></div><div><span>Регион данных</span><strong>Central Europe · Frankfurt</strong></div><div><span>GitHub</span><a href="https://github.com/tix7y/motiva-studio" target="_blank" rel="noreferrer">tix7y / motiva-studio <ArrowUpRight size={13}/></a></div></div>{message && <p className="feedback">{message}</p>}</motion.div>}
      </AnimatePresence>
      <footer className="page-footer"><span>© 2026 MOTIVA STUDIO</span><span>DESIGNED FOR INTENTIONAL MOTION</span><span>MADE TO MOVE WITH PURPOSE <span className="footer-star">✳</span></span></footer>
    </section>

    <AnimatePresence>{authOpen && <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e => { if (e.target === e.currentTarget) setAuthOpen(false) }}><motion.div className="auth-modal" initial={{opacity:0,y:18,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12,scale:.98}}><button className="modal-close" onClick={() => setAuthOpen(false)} aria-label="Закрыть"><X size={18}/></button><div className="auth-mark"><span className="brand-mark"><span/></span></div><span className="micro-label">MOTIVA ACCOUNT</span><h2>{authMode === 'signin' ? 'С возвращением.' : 'Создай аккаунт.'}</h2><p>Сохраняй проекты и работай с файлами в приватном пространстве.</p><label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com"/></label><label>Пароль<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Минимум 6 символов" minLength={6}/></label><button className="button button-primary auth-submit" disabled={busy || !email || password.length < 6} onClick={signIn}>{busy ? 'Подожди…' : authMode === 'signin' ? 'Войти' : 'Зарегистрироваться'} <ArrowUpRight size={15}/></button><button className="google-button" onClick={signGoogle}><Github size={15}/> Продолжить через Google</button><div className="auth-switch">{authMode === 'signin' ? 'Нет аккаунта?' : 'Уже зарегистрирован?'} <button onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}>{authMode === 'signin' ? 'Создать' : 'Войти'}</button></div>{message && <p className="feedback">{message}</p>}</motion.div></motion.div>}</AnimatePresence>
  </main>
}
