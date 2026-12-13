import { useEffect, useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, MapPin, Ticket, Search, LogOut, Plus, X, Sparkles, Clock3 } from "lucide-react";
import { api, EventItem, User } from "./api";

type Booking = { id: string; tickets: number; totalPrice: number; status: string; bookedAt: string; event: EventItem };

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("user"); return raw ? JSON.parse(raw) : null;
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState<"events" | "bookings" | "admin">("events");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showAuth, setShowAuth] = useState(!localStorage.getItem("token"));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticketCounts, setTicketCounts] = useState<Record<string, number>>({});
  const [eventForm, setEventForm] = useState({ code: "", name: "", venue: "", category: "Concert", startsAt: "", price: 0, seats: 100 });
  const navigate = useNavigate();

  async function loadEvents() {
    try { const r = await api.get("/events"); setEvents(r.data); }
    catch (e: any) { setNotice(e.response?.data?.message || "Could not load events."); }
  }
  async function loadBookings() {
    try { const r = await api.get("/bookings/me"); setBookings(r.data); }
    catch { setNotice("Could not load bookings."); }
  }
  useEffect(() => { if (user) { loadEvents(); loadBookings(); } }, [user]);

  async function authenticateUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setNotice("");
    const data = new FormData(e.currentTarget);
    try {
      const path = authMode === "login" ? "/auth/login" : "/auth/register";
      const body = authMode === "login"
        ? { email: data.get("email"), password: data.get("password") }
        : { name: data.get("name"), email: data.get("email"), password: data.get("password") };
      const r = await api.post(path, body);
      localStorage.setItem("token", r.data.token); localStorage.setItem("user", JSON.stringify(r.data.user));
      setUser(r.data.user); setShowAuth(false); setNotice(`Welcome, ${r.data.user.name}!`);
    } catch (e: any) { setNotice(e.response?.data?.message || "Authentication failed."); }
    finally { setBusy(false); }
  }
  function logout() {
    localStorage.removeItem("token"); localStorage.removeItem("user"); setUser(null); setShowAuth(true); setPage("events");
  }
  async function book(event: EventItem) {
    const tickets = ticketCounts[event.id] || 1;
    setNotice("");
    try { await api.post(`/events/${event.id}/book`, { tickets }); setNotice(`${tickets} ticket(s) booked successfully.`); await loadEvents(); await loadBookings(); }
    catch (e: any) { setNotice(e.response?.data?.message || "Booking failed."); }
  }
  async function cancelBooking(id: string) {
    try { await api.post(`/bookings/${id}/cancel`); setNotice("Booking cancelled and seats restored."); await loadEvents(); await loadBookings(); }
    catch (e: any) { setNotice(e.response?.data?.message || "Cancellation failed."); }
  }
  async function searchEvents(e?: FormEvent) {
    e?.preventDefault();
    try {
      const params: any = {};
      if (query) params.q = query;
      if (category !== "All") params.category = category;
      const r = await api.get("/events/search", { params }); setEvents(r.data);
    } catch { setNotice("Search failed."); }
  }
  async function createEvent(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post("/events", { ...eventForm, startsAt: new Date(eventForm.startsAt).toISOString(), price: Number(eventForm.price), seats: Number(eventForm.seats) });
      setNotice("Event created."); setEventForm({ code: "", name: "", venue: "", category: "Concert", startsAt: "", price: 0, seats: 100 }); await loadEvents();
    } catch (e: any) { setNotice(e.response?.data?.message || "Could not create event."); }
  }
  async function deleteEvent(id: string) {
    if (!confirm("Delete this event?")) return;
    try { await api.delete(`/events/${id}`); setNotice("Event deleted."); await loadEvents(); }
    catch (e: any) { setNotice(e.response?.data?.message || "Could not delete event."); }
  }
  async function addSeats(id: string) {
    const raw = prompt("How many seats should be added?");
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats <= 0) return;
    try { await api.post(`/events/${id}/add-seats`, { seats }); setNotice("Seats added."); await loadEvents(); }
    catch (e: any) { setNotice(e.response?.data?.message || "Could not add seats."); }
  }

  const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const isFuture = (date: string) => new Date(date).getTime() > Date.now();

  if (showAuth || !user) return (
    <main className="auth-shell">
      <section className="auth-art"><div className="brand"><span className="brand-mark"><Sparkles size={20}/></span> evently</div><div className="auth-copy"><p className="eyebrow">MAKE EVERY MOMENT COUNT</p><h1>Find your next<br/><em>great experience.</em></h1><p>Discover live music, ideas, sport and culture happening around you.</p></div><div className="auth-foot">Your city. Your people. Your moments.</div></section>
      <section className="auth-panel"><div className="auth-card"><div className="mobile-brand">✦ evently</div><p className="eyebrow">WELCOME {authMode === "login" ? "BACK" : "ABOARD"}</p><h2>{authMode === "login" ? "Sign in to Evently" : "Create your account"}</h2><p className="muted">Your next memorable experience is one click away.</p>
        <form onSubmit={authenticateUser} className="stack-form">
          {authMode === "register" && <label>Full name<input name="name" placeholder="Your name" required minLength={2}/></label>}
          <label>Email address<input name="email" type="email" placeholder="you@example.com" required/></label>
          <label>Password<input name="password" type="password" placeholder="At least 8 characters" minLength={8} required/></label>
          <button className="primary full" disabled={busy}>{busy ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"} <span>→</span></button>
        </form>
        <p className="switch-auth">{authMode === "login" ? "New to Evently?" : "Already have an account?"} <button onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p>
        {notice && <p className="notice">{notice}</p>}
      </div></section>
    </main>
  );

  return (
    <div className="app-shell">
      <header className="topbar"><Link to="/" className="brand"><span className="brand-mark"><Sparkles size={18}/></span> evently</Link><nav><button className={page === "events" ? "nav-active" : ""} onClick={() => setPage("events")}>Explore events</button><button className={page === "bookings" ? "nav-active" : ""} onClick={() => { setPage("bookings"); loadBookings(); }}>My bookings</button>{user.role === "ADMIN" && <button className={page === "admin" ? "nav-active" : ""} onClick={() => setPage("admin")}>Admin</button>}</nav><div className="profile"><span className="avatar">{user.name.charAt(0).toUpperCase()}</span><span>{user.name}</span><button className="icon-button" onClick={logout} title="Sign out"><LogOut size={17}/></button></div></header>
      <main className="main-content">
        {notice && <div className="notice-banner">{notice}<button onClick={() => setNotice("")}><X size={16}/></button></div>}
        {page === "events" && <>
          <section className="hero"><div><p className="eyebrow">EXPERIENCES, CURATED FOR YOU</p><h1>Make plans.<br/><em>Make memories.</em></h1><p className="hero-sub">The best moments happen when you show up.</p></div><div className="hero-stamp"><span>✳</span><small>LIVE MORE<br/>WONDER MORE</small></div></section>
          <section className="search-row"><form onSubmit={searchEvents} className="search-box"><Search size={19}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search events, artists, venues…"/><button>Search</button></form><select value={category} onChange={e => { setCategory(e.target.value); }}><option>All</option>{["Concert","Conference","Sports","Theatre","Workshop"].map(c => <option key={c}>{c}</option>)}</select><button className="filter-button" onClick={() => { setQuery(""); setCategory("All"); loadEvents(); }}>Clear</button></section>
          <div className="section-heading"><div><p className="eyebrow">DON'T MISS OUT</p><h2>Upcoming events</h2></div><span className="result-count">{events.length} experiences</span></div>
          {events.length === 0 ? <div className="empty"><CalendarDays size={32}/><h3>No upcoming events found</h3><p>Try a different search or check back soon.</p></div> : <div className="event-grid">{events.map((event, i) => <article className="event-card" key={event.id}><div className={`event-art art-${i % 4}`}><span className="category-pill">{event.category}</span><span className="art-number">0{i + 1}</span><div className="art-symbol">{["✳","♫","◈","✦"][i % 4]}</div></div><div className="event-info"><div className="event-date"><CalendarDays size={14}/>{new Date(event.startsAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</div><h3>{event.name}</h3><p className="venue"><MapPin size={15}/>{event.venue}</p><div className="event-bottom"><div><strong>{money(event.price)}</strong><small>{event.seats} seats left</small></div><div className="book-controls"><input aria-label="Ticket quantity" type="number" min="1" max={event.seats} disabled={!event.seats || !isFuture(event.startsAt)} value={ticketCounts[event.id] || 1} onChange={e => setTicketCounts(v => ({ ...v, [event.id]: Math.max(1, Number(e.target.value)) }))}/><button className="primary" disabled={!event.seats || !isFuture(event.startsAt)} onClick={() => book(event)}>{!isFuture(event.startsAt) ? "Started" : event.seats ? "Book" : "Sold out"} <Ticket size={15}/></button></div></div></div>{user.role === "ADMIN" && <div className="admin-actions"><button onClick={() => addSeats(event.id)}>+ Add seats</button><button onClick={() => deleteEvent(event.id)}>Delete</button></div>}</article>)}</div>}
        </>}
        {page === "bookings" && <><div className="page-title"><p className="eyebrow">YOUR PLANS</p><h1>My bookings</h1><p className="muted">All your tickets, together in one place.</p></div>{bookings.length === 0 ? <div className="empty"><Ticket size={32}/><h3>No bookings yet</h3><p>Find an event and book your first experience.</p><button className="primary" onClick={() => setPage("events")}>Explore events</button></div> : <div className="booking-list">{bookings.map(b => <article className="booking-card" key={b.id}><div className="booking-icon"><Ticket size={24}/></div><div className="booking-details"><span className={`status ${b.status.toLowerCase()}`}>{b.status}</span><h3>{b.event.name}</h3><p><CalendarDays size={14}/>{new Date(b.event.startsAt).toLocaleString()}</p><p><MapPin size={14}/>{b.event.venue}</p><small>{b.tickets} ticket(s) · {money(b.totalPrice)}</small></div>{b.status === "CONFIRMED" && isFuture(b.event.startsAt) && <button className="cancel-button" onClick={() => cancelBooking(b.id)}>Cancel booking</button>}</article>)}</div>}</>}
        {page === "admin" && user.role === "ADMIN" && <><div className="page-title"><p className="eyebrow">CONTROL ROOM</p><h1>Manage events</h1><p className="muted">Create and maintain the experiences people love.</p></div><form className="admin-form" onSubmit={createEvent}><h3><Plus size={18}/> Add a new event</h3><div className="form-grid">{([["code","Event code"],["name","Event name"],["venue","Venue"]] as const).map(([key,label]) => <label key={key}>{label}<input required value={(eventForm as any)[key]} onChange={e => setEventForm(v => ({ ...v, [key]: e.target.value }))}/></label>)}<label>Category<select value={eventForm.category} onChange={e => setEventForm(v => ({ ...v, category: e.target.value }))}>{["Concert","Conference","Sports","Theatre","Workshop"].map(c => <option key={c}>{c}</option>)}</select></label><label>Date & time<input type="datetime-local" required value={eventForm.startsAt} onChange={e => setEventForm(v => ({ ...v, startsAt: e.target.value }))}/></label><label>Ticket price (₹)<input type="number" min="0" required value={eventForm.price} onChange={e => setEventForm(v => ({ ...v, price: Number(e.target.value) }))}/></label><label>Available seats<input type="number" min="0" required value={eventForm.seats} onChange={e => setEventForm(v => ({ ...v, seats: Number(e.target.value) }))}/></label></div><button className="primary">Create event <Plus size={16}/></button></form><p className="admin-note">To edit an event, use the API endpoint PUT /api/events/:id. The admin UI currently supports creation, deletion, and adding seats.</p></>}
      </main>
      <footer className="footer"><span>✳ evently</span><span>Find your people. Find your moment.</span><span>© 2026 Evently</span></footer>
    </div>
  );
}
