import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import './App.css'

const API = 'http://localhost:5001/blogs'
const fallback = [
  { id: '1', title: 'A slower kind of morning', author: 'Maya Chen', content: 'The best mornings are not optimized. They unfold slowly: coffee by the open window, a few pages of a book, and the quiet realization that the day has room to become something unexpected. This small ritual has changed how I think about productivity and rest.', imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900', videoUrl: '', createdAt: '2026-12-14' },
  { id: '2', title: 'Notes from the coastal trail', author: 'Jon Bell', content: 'We followed the shoreline until the path disappeared into tall grass. The wind was sharp, the water silver, and the conversation easy. I came home with a pocket full of smooth stones and a reminder that getting outside can make ordinary worries feel much smaller.', imageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900', videoUrl: '', createdAt: '2026-12-10' },
  { id: '3', title: 'Cooking by instinct', author: 'Priya Nair', content: 'A good weeknight meal is less a recipe than a rhythm. Start with onions, add whatever vegetables need using, and let spices tell you where to go. This is how my family cooks: generously, without a timer, with enough leftovers to make tomorrow easier.', imageUrl: '', videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', createdAt: '2026-12-06' },
  { id: '4', title: 'Make space for the first draft', author: 'Alex Rivera', content: 'Creative work becomes possible when we stop expecting the first attempt to be brilliant. Set a small timer, write the messy paragraph, sketch the lopsided idea, and keep moving. The polish comes later; the courage is showing up at all.', imageUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=900', videoUrl: '', createdAt: '2026-12-02' },
]
const empty = { title: '', author: '', content: '', imageUrl: '', videoUrl: '' }
const countWords = text => text.trim() ? text.trim().split(/\s+/).length : 0

function App() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [opened, setOpened] = useState(null)
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    let active = true
    axios.get(API, { timeout: 2500 }).then(({ data }) => {
      if (!active) return
      setPosts(data); localStorage.setItem('blog-fallback', JSON.stringify(data)); setOffline(false)
    }).catch(() => {
      if (!active) return
      try { setPosts(JSON.parse(localStorage.getItem('blog-fallback')) || fallback) } catch { setPosts(fallback) }
      setOffline(true); setError('Blog API unavailable — using your saved local copy.')
    }).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])
  const visible = useMemo(() => posts.filter(post => `${post.title} ${post.author} ${post.content}`.toLowerCase().includes(query.toLowerCase())), [posts, query])
  const updatePosts = next => { setPosts(next); localStorage.setItem('blog-fallback', JSON.stringify(next)) }
  function reset() { setForm(empty); setEditing(null) }
  async function submit(event) {
    event.preventDefault()
    if (countWords(form.content) > 1000) return
    const payload = { ...form, createdAt: editing?.createdAt || new Date().toISOString().slice(0, 10) }
    try {
      if (offline) throw new Error('offline')
      const { data } = editing ? await axios.put(`${API}/${editing.id}`, payload) : await axios.post(API, payload)
      updatePosts(editing ? posts.map(post => post.id === editing.id ? data : post) : [data, ...posts]); setError('')
    } catch (reason) {
      if (!offline && !reason?.message?.includes('offline')) setError('The blog API could not save this post. Saved locally instead.')
      const localPost = { ...payload, id: editing?.id || String(Date.now()) }
      updatePosts(editing ? posts.map(post => post.id === editing.id ? localPost : post) : [localPost, ...posts]); setOffline(true)
    }
    reset()
  }
  async function remove(post) {
    try { if (!offline) await axios.delete(`${API}/${post.id}`) } catch { setError('API unavailable — deletion saved locally.') }
    updatePosts(posts.filter(item => item.id !== post.id))
  }
  function edit(post) { setEditing(post); setForm({ title: post.title, author: post.author, content: post.content, imageUrl: post.imageUrl || '', videoUrl: post.videoUrl || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return <main className="shell">
    <header className="top"><div><span className="eyebrow">THE NOTEBOOK</span><h1>Stories worth sharing</h1><p>A little corner for ideas, places, and everyday discoveries.</p></div><span className="badge blue">{posts.length} POSTS</span></header>
    {error && <div className="notice">{error}</div>}
    <section className="panel editor"><div><h2>{editing ? 'Edit your story' : 'Write a new story'}</h2><p>Tell the world what you’ve been thinking about.</p></div><form onSubmit={submit}>
      <div className="form-row"><input placeholder="Story title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /><input placeholder="Author name" value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} required /></div>
      <textarea rows="5" placeholder="Your story..." value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} required /><div className={`word-count ${countWords(form.content) > 1000 ? 'over' : ''}`}>{countWords(form.content)} / 1000 words</div>
      <div className="form-row"><input type="url" placeholder="Image URL (optional)" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} /><input type="url" placeholder="Video / YouTube URL (optional)" value={form.videoUrl} onChange={e => setForm({ ...form, videoUrl: e.target.value })} /></div>
      <div className="controls"><button className="button" disabled={countWords(form.content) > 1000}>{editing ? 'Save changes' : 'Publish story'}</button>{editing && <button type="button" className="button secondary" onClick={reset}>Cancel edit</button>}</div>
    </form></section>
    <div className="section-title"><div><h2>Latest stories</h2><p>Thoughts from our community</p></div><input placeholder="Search stories..." value={query} onChange={e => setQuery(e.target.value)} /></div>
    {loading ? <div className="loading">Loading stories…</div> : visible.length === 0 ? <div className="panel empty">No stories yet. Be the first to publish one.</div> : <section className="blog-grid">{visible.map(post => <article className="panel story" key={post.id}>{post.imageUrl && <img className="story-image" src={post.imageUrl} alt="" onError={e => { e.currentTarget.style.display = 'none' }} />}<div className="story-content"><div className="story-meta">{post.author} <span>·</span> {post.createdAt}</div><h3>{post.title}</h3><p>{post.content.slice(0, 160)}{post.content.length > 160 ? '…' : ''}</p>{post.videoUrl && <span className="pill blue">Video included</span>}<div className="story-actions"><button className="text-button" onClick={() => setOpened(post)}>Read story →</button><button className="text-button" onClick={() => edit(post)}>Edit</button><button className="text-button danger" onClick={() => remove(post)}>Delete</button></div></div></article>)}</section>}
    {opened && <div className="modal-backdrop" onClick={() => setOpened(null)}><article className="modal panel" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setOpened(null)}>×</button><div className="story-meta">{opened.author} · {opened.createdAt}</div><h2>{opened.title}</h2>{opened.imageUrl && <img className="modal-image" src={opened.imageUrl} alt="" />}<p className="full-story">{opened.content}</p>{opened.videoUrl && <a href={opened.videoUrl} target="_blank" rel="noreferrer">Watch the related video ↗</a>}</article></div>}
  </main>
}
export default App
