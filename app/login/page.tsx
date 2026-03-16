"use client"
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      alert("Giriş başarısız: E-posta veya şifre hatalı.")
      setLoading(false)
    } else {
      router.push('/')
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-950 font-sans">
      
      {/* ARKA PLAN EFEKTLERİ (Mesh Gradient Blobs) */}
      <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-600 opacity-40 blur-[120px] mix-blend-screen"></div>
      <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-indigo-600 opacity-40 blur-[120px] mix-blend-screen"></div>
      <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500 opacity-20 blur-[150px] mix-blend-screen"></div>

      {/* GİRİŞ KARTI (Glassmorphism) */}
      <div className="relative z-10 w-full max-w-md rounded-[40px] bg-white/90 p-10 shadow-[0_0_50px_rgba(0,0,0,0.3)] backdrop-blur-2xl border border-white/40">
        
        {/* LOGO KISMI */}
        <div className="mb-10 text-center">
          <h1 className="mb-1 text-5xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-700 drop-shadow-sm">
            PlanFlow
          </h1>
          <p className="font-semibold text-slate-500 tracking-wide text-sm uppercase">
            Stüdyo Yönetim Sistemi
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-400 uppercase ml-2 tracking-wider">E-Posta</label>
            <input 
              type="email" placeholder="isim@ornek.com" required
              className="w-full p-4 bg-white/70 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-800 transition-all placeholder:text-slate-300 shadow-inner"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-400 uppercase ml-2 tracking-wider">Şifre</label>
            <input 
              type="password" placeholder="••••••••" required
              className="w-full p-4 bg-white/70 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-800 transition-all placeholder:text-slate-300 shadow-inner"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          
          <button 
            type="submit" disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 rounded-2xl font-bold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-0.5 transition-all active:scale-95 active:translate-y-0 mt-4 disabled:opacity-70"
          >
            {loading ? "Sisteme Giriliyor..." : "Giriş Yap"}
          </button>
        </form>
        
      </div>
    </div>
  )
}