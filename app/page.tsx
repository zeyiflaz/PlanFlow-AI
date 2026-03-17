"use client"
import React, { useState, useEffect, useRef } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list' 
import interactionPlugin from '@fullcalendar/interaction'
import trLocale from '@fullcalendar/core/locales/tr'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function Home() { // durum katmani
  // --- DURUMLAR (States) ---
  const [events, setEvents] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [dailyTasks, setDailyTasks] = useState<any[]>([])
  const [userContext, setUserContext] = useState('')
  
  // MOBİL MENÜ DURUMU
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // --- MODALLAR ---
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isCatModalOpen, setIsCatModalOpen] = useState(false)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isEditingDesc, setIsEditingDesc] = useState(false)

  // --- YAPAY ZEKA SİSTEMİ ---
  const [isAIModalOpen, setIsAIModalOpen] = useState(false)
  const [aiResponse, setAiResponse] = useState('')
  const [isLoadingAI, setIsLoadingAI] = useState(false)
  const [isAIPending, setIsAIPending] = useState(true)

  // --- FİNANS VE ANTAKYA HAVA DURUMU ---
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [weatherForecast, setWeatherForecast] = useState<any[]>([])
  const [selectedDayWeather, setSelectedDayWeather] = useState<{temp: number | string, desc: string}>({temp: '?', desc: 'Yükleniyor...'})
  
  const [newEvent, setNewEvent] = useState({ title: '', start: '', time: '09:00', color: '#3b82f6', description: '', price: 0 })
  const [newCat, setNewCat] = useState({ name: '', color: '#3b82f6' })
  const [selectedEvent, setSelectedEvent] = useState<any>(null)
  const [tempDescription, setTempDescription] = useState('')

  const calendarRef = useRef<any>(null)
  const router = useRouter()

  // 77 // veriyi cekme,silme,kaydetme islemleri
  useEffect(() => { 
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) router.push('/login')
      else { 
        setUser(user); fetchData(user.id); fetchDailyTasks(user.id); fetchAntakyaWeather();
      }
    }
    init()
  }, [])

  // --- HAVA DURUMU KODLARINI TÜRKÇEYE ÇEVİRME ---
  const getWeatherText = (code: number) => {
    const codes: { [key: number]: string } = {
      0: "Açık Gökyüzü", 1: "Çoğunlukla Açık", 2: "Parçalı Bulutlu", 3: "Bulutlu",
      45: "Sisli", 48: "Kırağı Sis", 51: "Hafif Çisenti", 53: "Orta Çisenti", 55: "Yoğun Çisenti",
      61: "Hafif Yağmurlu", 63: "Yağmurlu", 65: "Şiddetli Yağmurlu", 71: "Hafif Karlı",
      73: "Karlı", 75: "Yoğun Karlı", 80: "Sağanak Yağış", 95: "Fırtına"
    };
    return codes[code] || "Bilinmiyor";
  }

  // --- ANTAKYA ÖZEL HAVA DURUMU ÇEKME ---
  const fetchAntakyaWeather = async () => {
    try {
      const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=36.20&longitude=36.16&daily=temperature_2m_max,weathercode&timezone=auto')
      const data = await res.json()
      const forecast = data.daily.time.map((t: string, i: number) => ({
        date: t,
        temp: data.daily.temperature_2m_max[i],
        desc: getWeatherText(data.daily.weathercode[i])
      }))
      setWeatherForecast(forecast)
      if (forecast.length > 0) setSelectedDayWeather({ temp: forecast[0].temp, desc: forecast[0].desc })
    } catch (e) { console.error("Antakya hava durumu alınamadı.") }
  }

  const fetchData = async (userId: string) => {
    try {
      const { data: cats } = await supabase.from('categories').select('*').eq('user_id', userId)
      if (cats) setCategories(cats)
      const { data: evs } = await supabase.from('events').select('*').eq('user_id', userId).order('start_time', { ascending: true })
      if (evs) {
        setEvents(evs.map(e => ({ 
          id: e.id, title: e.title, start: e.start_time, backgroundColor: e.color || '#3b82f6', borderColor: e.color || '#3b82f6',
          textColor: '#ffffff', extendedProps: { description: e.description, color: e.color, price: e.price } 
        })))
        setTotalRevenue(evs.reduce((acc, curr) => acc + (Number(curr.price) || 0), 0))
      }
    } catch (err: any) { console.error(err.message) }
  }

  const fetchDailyTasks = async (userId: string) => {
    const { data } = await supabase.from('daily_tasks').select('*').eq('user_id', userId).order('created_at', { ascending: true })
    if (data) setDailyTasks(data)
  }

  const toggleTask = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase.from('daily_tasks').update({ is_completed: !currentStatus }).eq('id', id)
    if (!error) fetchDailyTasks(user.id);
  }

  const openAIModal = () => { setAiResponse(''); setIsAIPending(true); setIsAIModalOpen(true); }

  const runGeminiAnalysis = async () => {
    setIsAIPending(false); setIsLoadingAI(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events, userContext, weather: selectedDayWeather })
      })
      const data = await response.json()
      setAiResponse(data.text || data.error)
    } catch (error) { setAiResponse("Hata oluştu.") }
    finally { setIsLoadingAI(false) }
  }

  const saveAITasksToDay = async () => {
    const lines = aiResponse.split('\n').filter(line => line.trim().length > 5);
    const tasksToInsert = lines.map(line => ({ user_id: user.id, task_name: line.replace(/[*#-]/g, '').trim(), is_completed: false }));
    const { error } = await supabase.from('daily_tasks').insert(tasksToInsert)
    if (!error) { setIsAIModalOpen(false); fetchDailyTasks(user.id); setUserContext(''); }
  }

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  }

  const handleJumpToDate = (e: any) => {
    if (e.target.value && calendarRef.current) calendarRef.current.getApi().gotoDate(e.target.value);
  }

  const handleEventClick = (info: any) => {
    const props = info.event.extendedProps;
    setSelectedEvent({ id: info.event.id, title: info.event.title, start: formatDateTime(info.event.startStr), description: props.description, color: info.event.backgroundColor, price: props.price })
    setTempDescription(props.description || ""); setIsEditingDesc(false); setIsDetailModalOpen(true);
  }

  const handleDateClick = (arg: any) => {
    const found = weatherForecast.find(w => w.date === arg.dateStr)
    if (found) setSelectedDayWeather({ temp: found.temp, desc: found.desc })
    else setSelectedDayWeather({ temp: '?', desc: 'Tahmin Yok' })

    setNewEvent({ title: '', start: arg.dateStr, time: '09:00', color: '#3b82f6', description: '', price: 0 })
    setIsModalOpen(true)
  }

  const saveEvent = async () => {
    if(!newEvent.title) return alert("Başlık alanı boş bırakılamaz.")
    const combinedStart = `${newEvent.start}T${newEvent.time}:00`;
    const { error } = await supabase.from('events').insert([{ title: newEvent.title, start_time: combinedStart, color: newEvent.color, description: newEvent.description, user_id: user.id, price: newEvent.price }])
    if (!error) { setIsModalOpen(false); fetchData(user.id); }
  }

  const updateDescription = async () => {
    const { error } = await supabase.from('events').update({ description: tempDescription }).eq('id', selectedEvent.id)
    if (!error) { setIsEditingDesc(false); setSelectedEvent({ ...selectedEvent, description: tempDescription }); fetchData(user.id); }
  }

  const deleteSelectedEvent = async () => {
    if (confirm(`"${selectedEvent.title}" silinecek mi?`)) {
      const { error } = await supabase.from('events').delete().eq('id', selectedEvent.id)
      if (!error) { setIsDetailModalOpen(false); fetchData(user.id); }
    }
  }

  const saveCategory = async () => {
    if(!newCat.name) return alert("İsim zorunludur.")
    const { error } = await supabase.from('categories').insert([{ name: newCat.name, color: newCat.color, user_id: user.id }])
    if (!error) { setIsCatModalOpen(false); setNewCat({ name: '', color: '#3b82f6' }); fetchData(user.id); }
  }

  const deleteCategory = async (id: string) => {
    if (!confirm("Kategori silinecektir?")) return;
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (!error) fetchData(user.id);
  };

  return ( //style bloklari
    <div className="relative flex flex-col md:flex-row min-h-screen overflow-hidden bg-slate-950 text-slate-100 font-sans text-left">
      
      <div className="pointer-events-none absolute -left-20 -top-20 h-[600px] w-[600px] rounded-full bg-blue-600 opacity-20 blur-[150px]"></div>
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-[600px] w-[600px] rounded-full bg-indigo-600 opacity-20 blur-[150px]"></div>

      {/* MOBIL SIDEBAR OVERLAY */}
      {isSidebarOpen && (
        <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[45] md:hidden"></div>
      )}

      {/* SIDEBAR (Responsive Update) */}
      <aside className={`
        fixed inset-y-0 left-0 z-[50] w-72 bg-slate-900/95 backdrop-blur-2xl border-r border-white/10 p-8 flex flex-col transition-transform duration-300
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0 md:w-80 md:bg-white/5
      `}>
        <div className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">PlanFlow</h2>
            <p className="text-[10px] font-bold text-slate-500 uppercase mt-1">Professional Assistant</p>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-2xl text-slate-400">×</button>
        </div>

        <div className="mb-6 p-5 bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-3xl border border-green-500/20">
          <p className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-1">Aylık Toplam Ciro</p>
          <p className="text-2xl font-black text-white">{totalRevenue.toLocaleString('tr-TR')} ₺</p>
        </div>

        <div className="mb-8 p-4 bg-white/5 rounded-3xl border border-white/10">
          <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4">Günün Görevleri</h3>
          <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar pr-2">
            {dailyTasks.length === 0 && <p className="text-[10px] text-slate-500 italic">Henüz bir plan yok.</p>}
            {dailyTasks.map(task => (
              <div key={task.id} className="flex items-start gap-3 group text-left">
                <input type="checkbox" checked={task.is_completed} onChange={() => toggleTask(task.id, task.is_completed)} className="mt-1 w-3.5 h-3.5 rounded border-white/20 bg-transparent text-blue-500 cursor-pointer" />
                <span className={`text-[11px] font-bold leading-tight ${task.is_completed ? 'line-through text-slate-600' : 'text-slate-300'}`}>{task.task_name}</span>
                <button onClick={async () => { await supabase.from('daily_tasks').delete().eq('id', task.id); fetchDailyTasks(user.id); }} className="opacity-0 group-hover:opacity-100 text-red-500 text-[10px] ml-auto">×</button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-center mb-6 px-1">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Kategorilerim</h3>
            <button onClick={() => setIsCatModalOpen(true)} className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500 border border-blue-500/30">+</button>
          </div>
          <div className="space-y-3">
            {categories.map(cat => (
              <div key={cat.id} className="group flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 transition-all text-left">
                <div className="flex items-center gap-3"><span className="w-3 h-3 rounded-full shadow-lg" style={{ backgroundColor: cat.color }}></span><span className="text-sm font-bold text-slate-300">{cat.name}</span></div>
                <button onClick={() => deleteCategory(cat.id)} className="opacity-0 group-hover:opacity-100 text-red-400">×</button>
              </div>
            ))}
          </div>
        </div>
        <button onClick={() => supabase.auth.signOut().then(() => router.push('/login'))} className="mt-auto p-4 text-xs font-black text-red-400 border border-red-500/20 uppercase rounded-2xl">Güvenli Çıkış</button>
      </aside>

      {/* MAIN CONTENT (Responsive Update) */}
      <main className="relative z-10 flex-1 p-4 md:p-10 overflow-y-auto text-left">
        <div className="max-w-6xl mx-auto">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
            <div className="flex items-center gap-4 w-full justify-between md:justify-start">
              <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-3 bg-white/5 rounded-xl border border-white/10 text-blue-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <div>
                <h1 className="text-2xl md:text-4xl font-black tracking-tight text-white mb-1">Operasyon Takvimi</h1>
                <p className="text-slate-400 font-medium text-xs md:text-sm italic">
                  Etkinlik planı. <span className="block md:inline mt-1 md:mt-0 md:ml-4 text-blue-400 not-italic font-bold">📍 Antakya: {weatherForecast[0]?.temp || '?'}°C - {weatherForecast[0]?.desc}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <input type="month" onChange={handleJumpToDate} className="flex-1 md:flex-none bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-blue-400 outline-none [color-scheme:dark]" />
              <button onClick={openAIModal} className="flex-1 md:flex-none px-6 py-3 bg-gradient-to-r from-blue-600/20 to-cyan-500/20 border border-blue-500/30 rounded-2xl text-[10px] md:text-xs font-black text-white uppercase tracking-widest shadow-lg active:scale-95 transition-all">✨ Akıllı Analiz</button>
            </div>
          </header>

          <div className="relative z-30 bg-white/5 backdrop-blur-xl p-4 md:p-8 rounded-[30px] md:rounded-[40px] shadow-2xl border border-white/10">
            <style jsx global>{`
              .fc { --fc-border-color: rgba(255,255,255,0.05); }
              .fc .fc-toolbar-title { font-size: 1.1rem !important; font-weight: 900; color: #fff; text-transform: capitalize; }
              @media (max-width: 768px) { .fc .fc-toolbar { flex-direction: column; gap: 1rem; } }
              .fc .fc-button-primary { background: rgba(255,255,255,0.05) !important; border: 1px solid rgba(255,255,255,0.1) !important; border-radius: 12px !important; padding: 0.4rem 0.8rem !important; font-size: 0.8rem !important; }
              .fc-event { border: none !important; border-radius: 6px !important; font-weight: 700 !important; font-size: 0.7rem !important; }
              .fc-popover { background: #0f172a !important; border: 1px solid rgba(255,255,255,0.1) !important; border-radius: 20px !important; z-index: 100 !important; }
            `}</style>
            <FullCalendar 
              ref={calendarRef} 
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]} 
              initialView="dayGridMonth" 
              locales={[trLocale]} 
              locale="tr" 
              headerToolbar={{ 
                left: 'prev,next today', 
                center: 'title', 
                right: 'dayGridMonth,listWeek' 
              }} 
              events={events} 
              dateClick={handleDateClick} 
              eventClick={handleEventClick} 
              height="auto"
              contentHeight="60vh"
              dayMaxEvents={2} 
              displayEventTime={false} 
            />
          </div>
        </div>
      </main>

      {/* MODALLAR */}
      {(isAIModalOpen || isModalOpen || isDetailModalOpen || isCatModalOpen) && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-[100] p-4 md:p-6 text-left overflow-y-auto">
          
          {isAIModalOpen && (
            <div className="bg-slate-900 border border-blue-500/20 rounded-[30px] md:rounded-[40px] p-6 md:p-12 w-full max-w-2xl shadow-2xl my-auto">
              <h2 className="text-xl md:text-3xl font-black text-white mb-6 md:mb-8">✨ Akıllı Günlük Akış</h2>
              <div className="min-h-[150px] max-h-[300px] overflow-y-auto pr-4 mb-8">
                {isAIPending ? (
                  <div className="space-y-4"><p className="text-sm md:text-slate-300 font-medium text-left">Eklemek istediğin özel bir not var mı?</p><textarea placeholder="Örn: Akşam spora gideceğim..." value={userContext} onChange={(e) => setUserContext(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none h-24 text-sm focus:ring-2 focus:ring-blue-500" /></div>
                ) : isLoadingAI ? <p className="text-center animate-pulse">Analiz ediliyor...</p> : <div className="text-sm md:text-base leading-relaxed">{aiResponse}</div>}
              </div>
              <div className="flex gap-3 md:gap-4">
                <button onClick={() => setIsAIModalOpen(false)} className="flex-1 p-4 md:p-5 border border-white/10 rounded-2xl font-bold text-slate-400 text-xs md:text-base">Vazgeç</button>
                {isAIPending ? <button onClick={runGeminiAnalysis} className="flex-1 p-4 md:p-5 bg-blue-600 text-white rounded-2xl font-black text-xs md:text-base">Planla</button> : <button onClick={saveAITasksToDay} className="flex-1 p-4 md:p-5 bg-green-600 text-white rounded-2xl font-black text-xs md:text-base">Kaydet</button>}
              </div>
            </div>
          )}

          {isModalOpen && (
            <div className="bg-slate-900 border border-white/20 rounded-[30px] p-6 md:p-10 w-full max-w-md shadow-2xl text-left my-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-black text-white">İşlem Kaydı</h2>
                <span className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-xl text-[9px] font-black uppercase">📍 {selectedDayWeather.desc}</span>
              </div>
              <div className="space-y-4">
                <input className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none text-sm" placeholder="Başlık..." onChange={(e) => setNewEvent({...newEvent, title: e.target.value})} />
                <div className="flex gap-3">
                  <input type="time" className="flex-1 p-4 bg-white/5 border border-white/10 rounded-2xl text-white [color-scheme:dark] text-sm" value={newEvent.time} onChange={(e) => setNewEvent({...newEvent, time: e.target.value})} />
                  <input type="number" placeholder="Ücret" className="flex-1 p-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none text-sm" onChange={(e) => setNewEvent({...newEvent, price: Number(e.target.value)})} />
                </div>
                <textarea rows={2} className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-white text-sm" placeholder="Notlar..." onChange={(e) => setNewEvent({...newEvent, description: e.target.value})} />
                <select className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-white text-sm outline-none" onChange={(e) => { const cat = categories.find(c => String(c.id) === String(e.target.value)); setNewEvent({...newEvent, color: cat?.color || '#3b82f6'}); }}>
                  <option value="" className="bg-slate-900">Kategori Seçiniz</option>
                  {categories.map(cat => <option key={cat.id} value={cat.id} className="bg-slate-900">{cat.name}</option>)}
                </select>
                <div className="flex gap-3 pt-4"><button onClick={() => setIsModalOpen(false)} className="flex-1 font-bold text-slate-400 text-xs">İptal</button><button onClick={saveEvent} className="flex-1 p-4 bg-blue-600 text-white rounded-2xl font-black text-xs shadow-lg">Kaydet</button></div>
              </div>
            </div>
          )}

          {isDetailModalOpen && selectedEvent && (
            <div className="bg-slate-900 border border-white/20 rounded-[30px] p-6 md:p-10 w-full max-w-md shadow-2xl text-left my-auto">
              <h2 className="text-xl font-black text-white mb-2">{selectedEvent.title}</h2>
              <div className="flex justify-between items-center mb-6">
                <p className="text-blue-400 font-bold text-xs">{selectedEvent.start}</p>
                <p className="bg-green-500/20 text-green-400 px-3 py-1 rounded-lg font-black text-xs">{selectedEvent.price || 0} ₺</p>
              </div>
              <div className="mb-8">
                {isEditingDesc ? (
                  <textarea className="w-full p-4 bg-white/5 border border-blue-500/30 rounded-2xl text-white text-xs" rows={4} value={tempDescription} onChange={(e) => setTempDescription(e.target.value)} />
                ) : (<p className="text-slate-300 bg-white/5 p-4 rounded-2xl italic text-xs">{selectedEvent.description || "Not yok."}</p>)}
                <button onClick={() => isEditingDesc ? updateDescription() : setIsEditingDesc(true)} className="text-[9px] text-blue-400 mt-2 font-bold uppercase">{isEditingDesc ? "Güncelle" : "Düzenle"}</button>
              </div>
              <div className="flex gap-3 border-t border-white/5 pt-6"><button onClick={() => setIsDetailModalOpen(false)} className="flex-1 font-bold text-slate-400 text-xs">Kapat</button><button onClick={deleteSelectedEvent} className="p-4 px-6 bg-red-500/10 text-red-400 rounded-2xl active:scale-95 text-xs">Sil</button></div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}