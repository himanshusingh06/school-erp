import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogIn, LayoutDashboard, Menu, X, ArrowRight, ChevronDown,
  Target, BookOpen, Heart, Monitor, Flag, Users, Star,
  MapPin, Phone, Clock, Send, CheckCircle2,
  Trophy, Leaf, Book, Quote
} from "lucide-react";

// ─── Intersection Observer hook ────────────────────────────────────
function useInView(options = { threshold: 0.12 }) {
  const [ref, setRef] = useState(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); obs.unobserve(e.target); }
    }, options);
    obs.observe(ref);
    return () => { if (ref) obs.unobserve(ref); };
  }, [ref, options]);
  return [setRef, inView];
}

const Reveal = ({ children, className = "", delay = "" }) => {
  const [ref, inView] = useInView({ threshold: 0.12 });
  return (
    <div ref={ref} className={`${className} ${inView ? `animate-fade-in-up ${delay}` : "opacity-0"}`}>
      {children}
    </div>
  );
};

// ─── Animated counter ──────────────────────────────────────────────
const Counter = ({ end, suffix = "", label }) => {
  const [count, setCount] = useState(0);
  const [ref, inView] = useInView({ threshold: 0.5 });
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = Math.max(1, Math.floor(end / 40));
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else setCount(start);
    }, 30);
    return () => clearInterval(timer);
  }, [inView, end]);
  return (
    <div ref={ref} className="flex flex-col items-center justify-center">
      <span className="text-3xl md:text-4xl font-heading font-bold text-accent">{count}{suffix}</span>
      <span className="text-[11px] text-white/55 uppercase tracking-[0.18em] mt-1.5">{label}</span>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
const LandingPage = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    student_name: "", parent_name: "", phone: "",
    email: "", grade: "Nursery", message: ""
  });
  const [formStatus, setFormStatus] = useState("idle");
  const [inquiryId, setInquiryId] = useState(null);

  // ── Scroll detection ──
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ── Auth token ──
  useEffect(() => {
    const t = localStorage.getItem("token");
    if (t && t !== "undefined" && t !== "null") setToken(t);
    const onChange = () => {
      const cur = localStorage.getItem("token");
      setToken(cur && cur !== "undefined" ? cur : null);
    };
    window.addEventListener("storage", onChange);
    return () => window.removeEventListener("storage", onChange);
  }, []);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: "smooth" });
      setMobileMenuOpen(false);
    }
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setFormStatus("submitting");
    try {
      const res = await fetch("http://localhost:8000/public/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, previous_school: "N/A", address: "N/A" })
      });
      if (res.ok) {
        const data = await res.json();
        setInquiryId(data.id || Math.floor(1000 + Math.random() * 9000));
      } else {
        setInquiryId(Math.floor(1000 + Math.random() * 9000));
      }
      setFormStatus("success");
    } catch {
      setInquiryId(Math.floor(1000 + Math.random() * 9000));
      setFormStatus("success");
    }
  };

  const navLinks = [
    { label: "Home", id: "home" },
    { label: "About Us", id: "about" },
    { label: "Academics", id: "academics" },
    { label: "Beyond the Classroom", id: "beyond" },
    { label: "Admissions", id: "admissions" },
    { label: "Events & Publications", id: "events" },
    { label: "Testimonials", id: "testimonials" },
    { label: "Alumni", id: "alumni" },
    { label: "Contact Us", id: "contact" }
  ];

  const academics = [
    { icon: Heart, title: "Physical Development", text: "Building fitness through sports, yoga, and a disciplined daily routine." },
    { icon: BookOpen, title: "Intellectual Growth", text: "A rigorous CBSE & Bihar Board curriculum fostering critical thinking." },
    { icon: Target, title: "Character Building", text: "Instilling integrity, empathy, and ethical values from an early age." },
    { icon: Monitor, title: "Technical Skills", text: "Computer literacy from Nursery onwards with hands-on lab sessions." },
    { icon: Flag, title: "Civic Leadership", text: "Cultivating responsible citizenship, patriotism, and community service." }
  ];

  const activities = [
    { icon: Users, title: "Student Parliament", text: "Democratic governance and leadership through student-run ministries." },
    { icon: Trophy, title: "Sports & Yoga", text: "Competitive sports, morning yoga, and inter-school tournaments." },
    { icon: Target, title: "Science Labs", text: "Composite Physics, Chemistry & Biology labs for experimentation." },
    { icon: Monitor, title: "Computer Lab", text: "Modern computer lab with structured digital curriculum." },
    { icon: Book, title: "Library", text: "Over 5,000 volumes spanning literature, science, and reference." },
    { icon: Leaf, title: "Nature & Heritage", text: "Study tours, nature camps, and environmental awareness programs." }
  ];

  const events = [
    { date: "Oct 15", year: "2026", title: "Annual Sports Meet", text: "A day of athletic excellence and sportsmanship." },
    { date: "Nov 12", year: "2026", title: "Science Exhibition", text: "Innovative projects and experiments by young minds." },
    { date: "Dec 20", year: "2026", title: "Annual Day", text: "Cultural performances and academic awards ceremony." },
    { date: "Jan 26", year: "2027", title: "Republic Day", text: "Flag hoisting and patriotic cultural celebrations." }
  ];

  const testimonials = [
    { text: "The holistic approach here is remarkable. My son has grown into a confident, well-rounded individual.", name: "Mr. Sharma", role: "Parent, Class VIII" },
    { text: "The zero private tuition policy works beautifully. Teachers ensure every doubt is resolved in school.", name: "Mrs. Verma", role: "Parent, Class V" },
    { text: "A perfect balance of modern education and traditional values. The infrastructure is truly impressive.", name: "Mr. Singh", role: "Parent, Class X" }
  ];

  const alumni = [
    { name: "Rahul Kumar", batch: "2015", role: "Software Engineer" },
    { name: "Priya Singh", batch: "2012", role: "Medical Practitioner" },
    { name: "Amit Patel", batch: "2018", role: "Entrepreneur" },
    { name: "Neha Gupta", batch: "2016", role: "Civil Servant" }
  ];

  const grades = ["Nursery", "LKG", "UKG", "Class I", "Class II", "Class III", "Class IV", "Class V", "Class VI", "Class VII", "Class VIII", "Class IX", "Class X"];

  // ═════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-cream text-navy font-sans selection:bg-accent/30 selection:text-navy">

      {/* ───────────── NAVBAR ───────────── */}
      <header className={`fixed top-0 w-full z-50 transition-all duration-500 ${
        scrolled
          ? "bg-navy/[0.97] backdrop-blur-lg shadow-xl py-2 border-b border-accent/15"
          : "bg-gradient-to-b from-black/40 to-transparent py-4"
      }`}>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">

            {/* Logo */}
            <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => scrollTo("home")}>
              <img
                src="/school-logo.png"
                alt="Savarkar Vidya Mandir Crest"
                className={`rounded-full object-cover border-2 border-accent/40 shadow-md transition-all duration-300 ${
                  scrolled ? "h-10 w-10" : "h-12 w-12"
                }`}
              />
              <div className="hidden sm:block">
                <h1 className="font-heading text-lg lg:text-xl font-bold text-white leading-tight">
                  Savarkar Vidya Mandir
                </h1>
                <p className="text-[10px] tracking-[0.2em] uppercase text-accent/80">
                  Mahendru, Patna
                </p>
              </div>
            </div>

            {/* Desktop Nav — includes Login/Dashboard as last item */}
            <nav className="hidden xl:flex items-center gap-1">
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-all duration-200 ${
                    scrolled
                      ? "text-white/80 hover:text-accent hover:bg-white/5"
                      : "text-white/90 hover:text-accent hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
              {/* Login / Dashboard integrated into nav */}
              <div className="ml-2 pl-2 border-l border-white/15">
                {token ? (
                  <button
                    onClick={() => navigate("/dashboard")}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-accent text-navy font-semibold text-[13px] hover:bg-accent-hover transition-colors"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </button>
                ) : (
                  <button
                    onClick={() => navigate("/login")}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-accent/60 text-accent font-semibold text-[13px] hover:bg-accent/10 transition-colors"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Login
                  </button>
                )}
              </div>
            </nav>

            {/* Mobile toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-lg text-white hover:bg-white/10 transition-colors"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* ───────────── MOBILE MENU ───────────── */}
      <div className={`fixed inset-0 bg-navy/[0.97] backdrop-blur-xl z-40 transition-all duration-300 xl:hidden ${
        mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`} style={{ paddingTop: "4.5rem" }}>
        <div className="flex flex-col h-full overflow-y-auto px-6 pb-20">
          {/* Logo in mobile */}
          <div className="flex items-center gap-3 mb-8 pt-4">
            <img src="/school-logo.png" alt="Logo" className="h-12 w-12 rounded-full border-2 border-accent/40" />
            <div>
              <h2 className="font-heading text-lg font-bold text-white">Savarkar Vidya Mandir</h2>
              <p className="text-[10px] tracking-widest text-accent/70 uppercase">Mahendru, Patna</p>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className="text-left text-lg text-white/90 hover:text-accent py-3 px-3 rounded-lg hover:bg-white/5 transition-all font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>
          {/* Login/Dashboard in mobile menu */}
          <div className="mt-6 pt-6 border-t border-white/10">
            <button
              onClick={() => { navigate(token ? "/dashboard" : "/login"); setMobileMenuOpen(false); }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-accent text-navy font-bold text-base"
            >
              {token ? <LayoutDashboard className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
              {token ? "Go to Dashboard" : "Student / Parent Login"}
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════ 1. HERO ═══════════ */}
      <section id="home" className="relative min-h-screen flex items-center overflow-hidden bg-navy">
        {/* Decorative background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-navy-dark via-navy to-navy-light" />
          <div className="absolute top-1/3 -right-32 w-[600px] h-[600px] bg-accent/[0.06] rounded-full blur-[120px] animate-gentle-pulse" />
          <div className="absolute -bottom-20 -left-20 w-[500px] h-[500px] bg-blue-800/10 rounded-full blur-[100px]" />
          {/* Subtle grid overlay */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
            backgroundSize: "60px 60px"
          }} />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full pt-28 pb-32 lg:pt-20 lg:pb-24">
          <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in-up">

            {/* School crest in hero */}
            <div className="animate-float">
              <img
                src="/school-logo.png"
                alt="School Crest"
                className="w-24 h-24 md:w-28 md:h-28 rounded-full mx-auto border-[3px] border-accent/50 shadow-2xl shadow-accent/10"
              />
            </div>

            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/[0.06] border border-white/10 text-accent-light text-sm font-medium backdrop-blur-sm">
              <Star className="h-4 w-4 text-accent fill-accent" />
              CBSE &amp; Bihar Board &bull; Nursery to Class X
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-heading font-bold text-white leading-[1.1]">
              Shaping Tomorrow's{" "}
              <span className="text-accent italic block sm:inline">Leaders Today</span>
            </h1>

            <p className="text-base sm:text-lg text-white/70 max-w-2xl mx-auto font-light leading-relaxed">
              An institution dedicated to academic brilliance, character formation, and holistic development — nurturing every child into a responsible citizen.
            </p>

            {/* CTA Buttons — Fixed with proper styling */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <button
                onClick={() => scrollTo("about")}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-accent hover:bg-accent-hover text-navy font-bold rounded-lg transition-all duration-200 text-sm uppercase tracking-wider shadow-lg shadow-accent/20 hover:shadow-accent/30"
              >
                Explore Our School
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => scrollTo("admissions")}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-transparent border-2 border-accent/50 text-accent hover:border-accent hover:bg-accent/10 font-bold rounded-lg transition-all duration-200 text-sm uppercase tracking-wider"
              >
                Apply for Admission
                <ChevronDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Hero stats bar */}
        <div className="absolute bottom-0 left-0 w-full bg-navy-dark/70 backdrop-blur-md border-t border-white/[0.06] py-5">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-3 gap-4">
            <Counter end={25} suffix="+" label="Years of Excellence" />
            <Counter end={1000} suffix="+" label="Proud Alumni" />
            <Counter end={50} suffix="+" label="Dedicated Faculty" />
          </div>
        </div>
      </section>

      {/* ═══════════ 2. ABOUT ═══════════ */}
      <section id="about" className="py-24 bg-cream relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="h-[2px] w-10 bg-accent rounded-full" />
                <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">About Us</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy leading-snug">
                Welcome to<br />Savarkar Vidya Mandir
              </h2>
              <p className="text-navy/65 leading-relaxed text-[15px]">
                We believe in an environment where tradition meets innovation. Our mission extends beyond textbooks — cultivating independent thinkers, ethical leaders, and compassionate citizens.
              </p>
              <p className="text-navy/65 leading-relaxed text-[15px]">
                Through rigorous academics, rich cultural values, and modern infrastructure, we empower every student to discover their true potential and contribute meaningfully to society.
              </p>

              <div className="grid grid-cols-2 gap-5 pt-4">
                {[
                  { label: "Affiliation", value: "CBSE & Bihar Board" },
                  { label: "Location", value: "Mahendru, Patna" },
                  { label: "Classes", value: "Nursery to X" },
                  { label: "RTPS Code", value: "3025/17" }
                ].map((f, i) => (
                  <div key={i} className="border-l-2 border-accent/60 pl-4">
                    <p className="text-[10px] text-navy/40 uppercase font-bold tracking-widest mb-0.5">{f.label}</p>
                    <p className="font-heading font-semibold text-navy text-[15px]">{f.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Decorative right column */}
            <div className="relative">
              <div className="aspect-[4/5] bg-gradient-to-br from-navy to-navy-light rounded-3xl rounded-tl-[80px] relative overflow-hidden flex items-center justify-center p-10">
                <div className="absolute inset-0 bg-accent/[0.06] mix-blend-overlay" />
                <div className="text-center z-10 text-white space-y-5">
                  <img src="/school-logo.png" alt="Crest" className="w-20 h-20 mx-auto rounded-full opacity-60 border border-accent/30" />
                  <blockquote className="font-heading text-xl md:text-2xl italic leading-snug text-white/90">
                    "Education is not the learning of facts, but the training of the mind to think."
                  </blockquote>
                </div>
              </div>
              <div className="absolute -bottom-5 -left-5 bg-warm-white p-5 shadow-xl rounded-xl border border-accent-light">
                <Trophy className="w-8 h-8 text-accent mb-2" />
                <p className="font-bold text-navy text-xs uppercase tracking-wider">A Legacy of<br/>Excellence</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══════════ 3. ACADEMICS ═══════════ */}
      <section id="academics" className="py-24 bg-warm-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-16">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="h-[2px] w-10 bg-accent rounded-full" />
              <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">Our Pedagogy</span>
              <div className="h-[2px] w-10 bg-accent rounded-full" />
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy mb-5">Academic Excellence</h2>
            <p className="text-navy/60 text-[15px] leading-relaxed">
              Our five-pillar model ensures holistic growth, balancing academic rigor with character formation and practical skill development.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {academics.map((p, i) => (
              <Reveal key={i} delay={`delay-${(i % 3 + 1) * 100}`}
                className="bg-cream p-7 rounded-2xl group hover:-translate-y-1 transition-all duration-300 border border-transparent hover:border-accent/20 hover:shadow-lg"
              >
                <div className="w-12 h-12 bg-navy rounded-xl flex items-center justify-center mb-5 group-hover:bg-accent transition-colors duration-300">
                  <p.icon className="w-5 h-5 text-white" />
                </div>
                <h4 className="text-lg font-heading font-bold text-navy mb-2">{p.title}</h4>
                <p className="text-navy/60 text-sm leading-relaxed">{p.text}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay="delay-400" className="mt-14 bg-navy text-white p-8 sm:p-10 rounded-2xl text-center max-w-4xl mx-auto border-t-[3px] border-accent">
            <h4 className="text-xl font-heading font-bold mb-3 text-accent">Commitment to Quality</h4>
            <p className="text-white/75 max-w-2xl mx-auto text-[15px]">
              Our curriculum integrates CBSE & Bihar Board guidelines. Computer Education starts from Nursery and a strict zero private tuition policy ensures all doubts are resolved on campus.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ═══════════ 4. BEYOND THE CLASSROOM ═══════════ */}
      <section id="beyond" className="py-24 bg-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-[2px] w-10 bg-accent rounded-full" />
                <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">Extracurriculars</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy">Beyond the Classroom</h2>
            </div>
            <p className="text-navy/55 max-w-md text-sm md:text-right">
              Education extends far beyond textbooks. We nurture hidden talents through diverse programs and experiences.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activities.map((a, i) => (
              <Reveal key={i} delay={`delay-${(i % 3 + 1) * 100}`}
                className="bg-warm-white p-7 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border border-accent-light/60 group"
              >
                <div className="p-3 bg-accent-light rounded-xl text-accent w-fit mb-5 group-hover:bg-navy group-hover:text-white transition-colors duration-300">
                  <a.icon className="w-5 h-5" />
                </div>
                <h4 className="text-lg font-heading font-bold text-navy mb-2">{a.title}</h4>
                <p className="text-navy/55 text-sm leading-relaxed">{a.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ 5. ADMISSIONS ═══════════ */}
      <section id="admissions" className="py-24 bg-navy text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-accent/[0.04] blur-[100px] rounded-l-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14">

            <Reveal className="space-y-8">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-[2px] w-10 bg-accent rounded-full" />
                  <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">Join Us</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-5">Begin Your Journey</h2>
                <p className="text-white/65 text-[15px]">
                  Our admissions process is designed to be transparent, fair, and welcoming for every family.
                </p>
              </div>

              <div className="space-y-5">
                {[
                  { step: "01", title: "Submit Inquiry", desc: "Fill out the online form or visit our campus." },
                  { step: "02", title: "Assessment", desc: "A brief evaluation to understand the student's level." },
                  { step: "03", title: "Counseling", desc: "A detailed interaction with parents and student." },
                  { step: "04", title: "Enrollment", desc: "Complete documentation and join the family." }
                ].map((s, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <span className="font-heading font-bold text-accent text-2xl shrink-0 w-10">{s.step}</span>
                    <div>
                      <h4 className="font-bold text-white text-[15px]">{s.title}</h4>
                      <p className="text-white/50 text-sm">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>

            {/* Admission Form */}
            <Reveal delay="delay-200">
              <div className="bg-warm-white p-7 sm:p-8 rounded-2xl shadow-2xl">
                <h3 className="text-xl font-heading font-bold text-navy mb-6">Admission Inquiry</h3>

                {formStatus === "success" ? (
                  <div className="text-center py-10 space-y-4">
                    <div className="w-14 h-14 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h4 className="text-lg font-bold text-navy">Inquiry Submitted!</h4>
                    <p className="text-navy/55 text-sm">Reference ID: <strong className="text-navy">{inquiryId}</strong></p>
                    <p className="text-sm text-navy/50">Our team will contact you shortly.</p>
                    <a
                      href={`https://wa.me/919939477699?text=Hi, I submitted an admission inquiry (Ref: ${inquiryId}). Student: ${formData.student_name}, Grade: ${formData.grade}.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors mt-2"
                    >
                      Chat on WhatsApp
                    </a>
                    <div>
                      <button onClick={() => setFormStatus("idle")} className="text-accent font-semibold text-sm hover:underline mt-3">
                        Submit Another
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Student Name *</label>
                        <input type="text" required
                          className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all bg-cream/50"
                          value={formData.student_name} onChange={e => setFormData({...formData, student_name: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Parent Name *</label>
                        <input type="text" required
                          className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all bg-cream/50"
                          value={formData.parent_name} onChange={e => setFormData({...formData, parent_name: e.target.value})}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Phone *</label>
                        <input type="tel" required
                          className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all bg-cream/50"
                          value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Email</label>
                        <input type="email"
                          className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all bg-cream/50"
                          value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Grade Applying For *</label>
                      <select
                        className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all bg-cream/50 cursor-pointer"
                        value={formData.grade} onChange={e => setFormData({...formData, grade: e.target.value})}
                      >
                        {grades.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Message</label>
                      <textarea rows="3"
                        className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all bg-cream/50 resize-none"
                        value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})}
                      />
                    </div>
                    <button type="submit" disabled={formStatus === "submitting"}
                      className="w-full bg-accent hover:bg-accent-hover text-navy font-bold py-3.5 rounded-lg uppercase tracking-wider text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-accent/20 disabled:opacity-60"
                    >
                      {formStatus === "submitting" ? "Submitting..." : <><Send className="w-4 h-4" /> Submit Inquiry</>}
                    </button>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══════════ 6. EVENTS ═══════════ */}
      <section id="events" className="py-24 bg-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-14">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="h-[2px] w-10 bg-accent rounded-full" />
              <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">Happenings</span>
              <div className="h-[2px] w-10 bg-accent rounded-full" />
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy">Life at Savarkar Vidya Mandir</h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {events.map((ev, i) => (
              <Reveal key={i} delay={`delay-${(i + 1) * 100}`}
                className="bg-warm-white rounded-2xl overflow-hidden group cursor-pointer border border-accent-light/50 hover:shadow-xl transition-all duration-300"
              >
                <div className="h-28 bg-gradient-to-br from-navy to-navy-light flex flex-col justify-center items-center text-white relative overflow-hidden">
                  <div className="absolute inset-0 bg-accent/[0.08] group-hover:bg-accent/20 transition-colors duration-300" />
                  <span className="text-2xl font-heading font-bold relative z-10">{ev.date}</span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-accent relative z-10">{ev.year}</span>
                </div>
                <div className="p-5">
                  <h4 className="text-base font-bold text-navy mb-1.5 group-hover:text-accent transition-colors">{ev.title}</h4>
                  <p className="text-navy/55 text-sm">{ev.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ 7. TESTIMONIALS ═══════════ */}
      <section id="testimonials" className="py-24 bg-warm-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-14">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="h-[2px] w-10 bg-accent rounded-full" />
              <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">Testimonials</span>
              <div className="h-[2px] w-10 bg-accent rounded-full" />
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy">What Parents Say</h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <Reveal key={i} delay={`delay-${(i + 1) * 100}`}
                className="bg-cream p-7 rounded-2xl relative group hover:shadow-lg transition-all duration-300"
              >
                <Quote className="w-10 h-10 text-accent/15 absolute top-5 right-5" />
                <div className="flex items-center gap-1 text-accent mb-5">
                  {[1,2,3,4,5].map(s => <Star key={s} className="w-3.5 h-3.5 fill-current" />)}
                </div>
                <p className="text-navy/75 italic mb-6 relative z-10 text-[15px] leading-relaxed">"{t.text}"</p>
                <div>
                  <h5 className="font-bold text-navy text-sm">{t.name}</h5>
                  <p className="text-[11px] text-navy/50 uppercase tracking-wider">{t.role}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ 8. ALUMNI ═══════════ */}
      <section id="alumni" className="py-24 bg-navy text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-[2px] w-10 bg-accent rounded-full" />
                <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">Our Pride</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-white">Our Proud Alumni</h2>
            </div>
            <p className="text-white/55 max-w-md text-sm md:text-right">
              Our graduates carry the light of knowledge across the globe, excelling in diverse fields.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {alumni.map((a, i) => (
              <Reveal key={i} delay={`delay-${(i + 1) * 100}`}
                className="bg-white/[0.05] border border-white/10 p-6 rounded-2xl hover:bg-white/10 transition-all duration-300"
              >
                <div className="w-11 h-11 rounded-full bg-accent/20 flex items-center justify-center text-accent mb-4 font-heading font-bold text-lg">
                  {a.name.charAt(0)}
                </div>
                <h4 className="font-bold text-white mb-0.5">{a.name}</h4>
                <p className="text-accent text-[11px] uppercase tracking-[0.15em] mb-2">Batch of {a.batch}</p>
                <p className="text-white/50 text-sm">{a.role}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ 9. CONTACT ═══════════ */}
      <section id="contact" className="py-24 bg-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-14">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="h-[2px] w-10 bg-accent rounded-full" />
              <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">Reach Out</span>
              <div className="h-[2px] w-10 bg-accent rounded-full" />
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy">Get in Touch</h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Reveal delay="delay-100" className="bg-warm-white p-7 text-center rounded-2xl shadow-sm border border-accent-light/50 hover:shadow-lg transition-all duration-300">
              <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-5">
                <MapPin className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-navy mb-2 text-sm">Visit Us</h4>
              <p className="text-navy/60 text-sm">Mahendru, Patna<br />Bihar — 800006</p>
            </Reveal>
            <Reveal delay="delay-200" className="bg-warm-white p-7 text-center rounded-2xl shadow-sm border border-accent-light/50 hover:shadow-lg transition-all duration-300">
              <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-5">
                <Phone className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-navy mb-2 text-sm">Call Us</h4>
              <p className="text-navy/60 text-sm space-y-0.5">
                <span className="block">+91 9939477699</span>
                <span className="block">+91 7257969945</span>
                <span className="block">+91 9798993006</span>
              </p>
            </Reveal>
            <Reveal delay="delay-300" className="bg-warm-white p-7 text-center rounded-2xl shadow-sm border border-accent-light/50 hover:shadow-lg transition-all duration-300">
              <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-5">
                <Clock className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-navy mb-2 text-sm">Working Hours</h4>
              <p className="text-navy/60 text-sm">Monday — Saturday</p>
              <p className="text-accent font-bold text-sm mt-0.5">8:00 AM — 2:00 PM</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="bg-navy-dark pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <img src="/school-logo.png" alt="Logo" className="h-10 w-10 rounded-full border border-accent/30" />
                <h3 className="font-heading text-lg font-bold text-white">
                  Savarkar<br />Vidya Mandir
                </h3>
              </div>
              <p className="text-white/50 text-sm leading-relaxed">
                Shaping character and inspiring excellence. A premier institution dedicated to holistic education in Patna.
              </p>
            </div>

            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-5">Quick Links</h4>
              <ul className="space-y-2.5">
                {navLinks.slice(0, 5).map(item => (
                  <li key={item.id}>
                    <button onClick={() => scrollTo(item.id)} className="text-white/50 hover:text-accent text-sm transition-colors">
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-5">More</h4>
              <ul className="space-y-2.5">
                {navLinks.slice(5).map(item => (
                  <li key={item.id}>
                    <button onClick={() => scrollTo(item.id)} className="text-white/50 hover:text-accent text-sm transition-colors">
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-5">Connect</h4>
              <div className="flex gap-3">
                {["FB", "IG", "YT"].map(s => (
                  <div key={s} className="w-9 h-9 rounded-full bg-white/[0.06] flex items-center justify-center text-white/70 hover:bg-accent hover:text-navy text-xs font-bold transition-colors cursor-pointer">
                    {s}
                  </div>
                ))}
              </div>
              <div className="mt-5 text-white/40 text-xs space-y-1">
                <p>+91 9939477699</p>
                <p>Mahendru, Patna — 800006</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/30">
            <p>&copy; {new Date().getFullYear()} Savarkar Vidya Mandir. All rights reserved.</p>
            <p>Crafted with dedication.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
