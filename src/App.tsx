import { useState } from 'react'
import { WordPage } from './components/WordPage'
import { AlphabetPage } from './components/AlphabetPage'
import './App.css'

type Page = 'word' | 'alphabet'

export default function App() {
  const [page, setPage] = useState<Page>('word')

  return (
    <div className="app">
      <h1>Phonics Coach</h1>
      <nav className="page-nav">
        <button className={page === 'word' ? 'active' : ''} onClick={() => setPage('word')}>
          Word lookup
        </button>
        <button className={page === 'alphabet' ? 'active' : ''} onClick={() => setPage('alphabet')}>
          Alphabet
        </button>
      </nav>
      {page === 'word' ? <WordPage /> : <AlphabetPage />}
    </div>
  )
}
