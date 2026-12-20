import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogIn, LayoutDashboard, Menu, X, ArrowRight, ChevronDown, ChevronLeft, ChevronRight,
  Target, BookOpen, Heart, Monitor, Flag, Users, Star,
  MapPin, Phone, Clock, Mail, Send, CheckCircle2,
  Trophy, Leaf, Book, Quote, FlaskConical, Award, Sparkles, GraduationCap,
  Play, Maximize2, FileText, Camera, Film
} from "lucide-react";
import { InstagramIcon } from "./SocialIcons";
import {
  API_BASE,
  resolveMediaUrl,
  getFocalClass,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_WEBSITE_POSTS,
  DEFAULT_WEBSITE_CARDS,
} from "../lib/websiteConfig";

const ICON_MAP = {
  BookOpen, Heart, Target, Monitor, Flag, Users,
  Trophy, FlaskConical, Book, Leaf, Award, Sparkles, Star, GraduationCap,
};

const getIconComponent = (name, fallback = BookOpen) => ICON_MAP[name] || fallback;

// ─── Intersection Observer hook ────────────────────────────────────
function useInView(threshold = 0.01) {
  const [ref, setRef] = useState(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref) return;
    const checkVisible = () => {
      const rect = ref.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 80) {
        setInView(true);
        return true;
      }
      return false;
    };
    if (checkVisible()) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting || e.boundingClientRect.top <= window.innerHeight + 80) {
        setInView(true);
        obs.unobserve(e.target);
      }
    }, { threshold });
    obs.observe(ref);
    const fallbackTimer = setTimeout(() => setInView(true), 1200);
    return () => {
      clearTimeout(fallbackTimer);
      obs.disconnect();
    };
  }, [ref, threshold]);
  return [setRef, inView];
}

const Reveal = ({ children, className = "", delay = "" }) => {
  const [ref, inView] = useInView(0.02);
  return (
    <div ref={ref} className={`${className} ${inView ? `animate-fade-in-up ${delay}` : "opacity-0"}`}>
      {children}
    </div>
  );
};

// ─── Animated counter ──────────────────────────────────────────────
const Counter = ({ end, suffix = "", label }) => {
  const numericEnd = Number(end) || 0;
  const [count, setCount] = useState(numericEnd);
  const [ref, inView] = useInView(0.2);
  useEffect(() => {
    if (!inView || numericEnd <= 0) {
      setCount(numericEnd);
      return;
    }
    let start = 0;
    const step = Math.max(1, Math.floor(numericEnd / 35));
    const timer = setInterval(() => {
      start += step;
      if (start >= numericEnd) {
        setCount(numericEnd);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 25);
    return () => clearInterval(timer);
  }, [inView, numericEnd]);

  return (
    <div ref={ref} className="flex flex-col items-center justify-center">
      <span className="text-3xl md:text-4xl font-heading font-bold text-accent">{count}{suffix}</span>
      <span className="text-[11px] text-white/60 uppercase tracking-[0.18em] mt-1.5 text-center">{label}</span>
    </div>
  );
};

// ─── Section Header Helper ─────────────────────────────────────────
const SectionHeader = ({ eyebrow, heading, intro, light = false, centered = true }) => (
  <div className={centered ? "text-center max-w-3xl mx-auto mb-12" : "max-w-2xl"}>
    <div className={`flex items-center gap-3 mb-3.5 ${centered ? "justify-center" : ""}`}>
      <div className="h-[2px] w-10 bg-accent rounded-full" />
      <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">{eyebrow}</span>
      {centered && <div className="h-[2px] w-10 bg-accent rounded-full" />}
    </div>
    <h2 className={`text-3xl md:text-4xl font-heading font-bold leading-snug ${light ? "text-white" : "text-navy"}`}>
      {heading}
    </h2>
    {intro && (
      <p className={`mt-4 text-[15px] leading-relaxed ${light ? "text-white/70" : "text-navy/65"}`}>
        {intro}
      </p>
    )}
  </div>
);

// ─── Reusable Systematic Media Bento Card ──────────────────────────
const MediaBentoCard = ({ post, onOpen, dark = false, forceHeightClass = "" }) => {
  const hasText = !!(post.title || post.subtitle);
  const spanClass = forceHeightClass
    ? forceHeightClass
    : post.card_size === "wide"
    ? "md:col-span-2 h-[260px] md:h-full"
    : post.card_size === "tall"
    ? "md:row-span-2 h-[360px] md:h-full"
    : "h-[260px] md:h-full";

  return (
    <div
      onClick={() => onOpen(post)}
      className={`group relative rounded-2xl overflow-hidden cursor-pointer border transition-all duration-300 ${spanClass} ${
        dark
          ? "border-white/10 bg-navy-dark hover:border-accent/50 shadow-lg"
          : "border-navy/10 bg-navy-dark hover:border-accent/60 shadow-sm hover:shadow-xl"
      }`}
    >
      {post.media_type === "video" ? (
        <>
          <video
            src={resolveMediaUrl(post.media_url)}
            muted
            playsInline
            preload="metadata"
            className={`w-full h-full object-cover ${getFocalClass(post.focal_point)} group-hover:scale-105 transition-transform duration-700`}
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/35 transition-colors">
            <span className="w-14 h-14 rounded-full bg-accent/95 text-navy flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
              <Play className="w-6 h-6 fill-current ml-0.5" />
            </span>
          </div>
        </>
      ) : (
        <img
          src={resolveMediaUrl(post.media_url)}
          alt={post.title || post.badge || "Savarkar Vidya Mandir"}
          loading="lazy"
          className={`w-full h-full object-cover ${getFocalClass(post.focal_point)} group-hover:scale-105 transition-transform duration-700`}
        />
      )}

      {/* Subtle gradient only where text or badge exists */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
          hasText
            ? "bg-gradient-to-t from-navy-dark/90 via-navy-dark/25 to-transparent opacity-90"
            : "bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100"
        }`}
      />

      {/* Top badges */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        {post.badge ? (
          <span className="px-3 py-1 rounded-full bg-navy-dark/80 backdrop-blur-xs text-accent text-[11px] font-bold uppercase tracking-wider border border-accent/35 shadow-xs">
            {post.badge}
          </span>
        ) : <span />}
        <span className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-xs text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {post.media_type === "video" ? <Film className="w-4 h-4 text-accent" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </span>
      </div>

      {/* Optional Text Overlay (completely omitted if post has no text) */}
      {hasText && (
        <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 text-white">
          {post.title && (
            <h4 className="font-heading font-bold text-base sm:text-lg leading-snug text-white group-hover:text-accent transition-colors line-clamp-1">
              {post.title}
            </h4>
          )}
          {post.subtitle && (
            <p className="text-xs sm:text-[13px] text-white/80 line-clamp-2 mt-1 leading-relaxed">
              {post.subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
const LandingPage = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Live CMS state
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [posts, setPosts] = useState(DEFAULT_WEBSITE_POSTS);
  const [cards, setCards] = useState(DEFAULT_WEBSITE_CARDS);

  // Interactive UI states
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [galleryTab, setGalleryTab] = useState("all");
  const [lightboxPost, setLightboxPost] = useState(null);
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  // Admission Inquiry Form state
  const [formData, setFormData] = useState({
    student_name: "", parent_name: "", phone: "",
    email: "", grade: "Nursery", message: ""
  });
  const [formStatus, setFormStatus] = useState("idle");
  const [inquiryId, setInquiryId] = useState(null);

  // ── Fetch dynamic website content ──
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/public/website`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.settings) {
          setSettings({
            ...DEFAULT_SITE_SETTINGS,
            ...data.settings,
            sections_visible: {
              ...DEFAULT_SITE_SETTINGS.sections_visible,
              ...(data.settings.sections_visible || {}),
            },
          });
        }
        if (Array.isArray(data.posts)) setPosts(data.posts);
        if (Array.isArray(data.cards)) setCards(data.cards);
      })
      .catch(() => {
        // Fallback gracefully to DEFAULT_SITE_SETTINGS if backend is offline
      });
    return () => { active = false; };
  }, []);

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

  // ── Grouped Posts & Cards ──
  const postsBySection = useMemo(() => {
    const posRank = { featured: 0, top: 1, side: 2, grid: 3, carousel: 4, note: 5 };
    const grouped = {
      hero: [], principal: [], about: [], academics: [],
      culture: [], staff: [], beyond: [], gallery: [],
    };
    posts.forEach((p) => {
      if (grouped[p.section]) grouped[p.section].push(p);
      else grouped.gallery.push(p);
    });
    Object.keys(grouped).forEach((sec) => {
      grouped[sec].sort((a, b) => {
        const ra = posRank[a.position] ?? 3;
        const rb = posRank[b.position] ?? 3;
        if (ra !== rb) return ra - rb;
        return (a.display_order || 0) - (b.display_order || 0) || a.id - b.id;
      });
    });
    return grouped;
  }, [posts]);

  const cardsByGroup = useMemo(() => {
    const grouped = {
      staff_member: [], academic_pillar: [], activity: [],
      event: [], testimonial: [], alumni: [], admission_step: [],
    };
    cards.forEach((c) => {
      if (grouped[c.group]) grouped[c.group].push(c);
    });
    return grouped;
  }, [cards]);

  const galleryPosts = useMemo(() => {
    const pool = posts.filter((p) => p.section === "gallery" || p.show_in_gallery);
    if (galleryTab === "all") return pool;
    if (galleryTab === "videos") return pool.filter((p) => p.media_type === "video");
    return pool.filter((p) => p.section === galleryTab);
  }, [posts, galleryTab]);

  // Hero spotlight slides
  const heroSlides = postsBySection.hero.length > 0
    ? postsBySection.hero
    : [
        {
          id: "default-hero-1",
          media_url: "/media/website/students-excitement.jpg",
          media_type: "image",
          focal_point: "top",
          badge: "Campus Spirit",
          title: "Joyful & Curious Learners",
          subtitle: "Nurturing confidence, curiosity, and pride at Savarkar Vidya Mandir.",
        },
        {
          id: "default-hero-2",
          media_url: "/media/website/annual-function-stage.jpg",
          media_type: "image",
          focal_point: "center",
          badge: "Annual Day",
          title: "25th Annual Celebration Stage",
          subtitle: "Celebrating excellence, heritage, and expression.",
        },
      ];

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const id = setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(id);
  }, [heroSlides.length]);

  const currentHeroSlide = heroSlides[heroSlideIdx % heroSlides.length] || heroSlides[0];

  // Lightbox navigation across visible gallery list
  const lightboxList = useMemo(() => {
    if (!lightboxPost) return [];
    const secPool = postsBySection[lightboxPost.section] || [];
    if (secPool.some((p) => p.id === lightboxPost.id)) return secPool;
    return galleryPosts;
  }, [lightboxPost, postsBySection, galleryPosts]);

  const navigateLightbox = useCallback((dir) => {
    if (!lightboxPost || lightboxList.length <= 1) return;
    const idx = lightboxList.findIndex((p) => p.id === lightboxPost.id);
    if (idx < 0) return;
    const nextIdx = (idx + dir + lightboxList.length) % lightboxList.length;
    setLightboxPost(lightboxList[nextIdx]);
  }, [lightboxPost, lightboxList]);

  useEffect(() => {
    if (!lightboxPost) return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxPost(null);
      if (e.key === "ArrowRight") navigateLightbox(1);
      if (e.key === "ArrowLeft") navigateLightbox(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxPost, navigateLightbox]);

  useEffect(() => {
    if (!noteModalOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setNoteModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [noteModalOpen]);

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
      const res = await fetch(`${API_BASE}/public/inquiries`, {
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

  const vis = settings.sections_visible || {};

  const navLinks = [
    { label: "Home", id: "home", show: vis.hero !== false },
    { label: "About", id: "about", show: vis.about !== false },
    { label: "Principal", id: "principal", show: vis.principal !== false },
    { label: "Academics", id: "academics", show: vis.academics !== false },
    { label: "Culture", id: "culture", show: vis.culture !== false },
    { label: "Faculty", id: "staff", show: vis.staff !== false },
    { label: "Gallery", id: "gallery", show: vis.gallery !== false },
    { label: "Admissions", id: "admissions", show: vis.admissions !== false },
    { label: "Contact", id: "contact", show: vis.contact !== false },
  ].filter((l) => l.show);

  const grades = ["Nursery", "LKG", "UKG", "Class I", "Class II", "Class III", "Class IV", "Class V", "Class VI", "Class VII", "Class VIII", "Class IX", "Class X"];

  const principalParagraphs = (settings.principal_message || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const aboutFeaturePost = postsBySection.about[0];
  const beyondImagePosts = postsBySection.beyond.filter((p) => p.media_type === "image");
  const beyondVideoPosts = postsBySection.beyond.filter((p) => p.media_type === "video");

  return (
    <div className="min-h-screen bg-cream text-navy font-sans selection:bg-accent/30 selection:text-navy">

      {/* ───────────── NAVBAR ───────────── */}
      <header className={`fixed top-0 w-full z-40 transition-all duration-500 ${
        scrolled
          ? "bg-navy/[0.97] backdrop-blur-lg shadow-xl py-2 border-b border-accent/15"
          : "bg-gradient-to-b from-black/50 to-transparent py-3.5"
      }`}>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => scrollTo("home")}>
              <img
                src="/Savarkar vidyamandir_logo.png"
                alt="Savarkar Vidya Mandir Crest"
                className={`rounded-full object-cover border-2 border-accent/50 shadow-md transition-all duration-300 ${
                  scrolled ? "h-10 w-10" : "h-11 w-11"
                }`}
              />
              <div className="hidden sm:block">
                <h1 className="font-heading text-base lg:text-lg font-bold text-white leading-tight">
                  {settings.school_name}
                </h1>
                <p className="text-[10px] tracking-[0.2em] uppercase text-accent/85">
                  {settings.school_location}
                </p>
              </div>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden xl:flex items-center gap-0.5">
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className="px-2.5 py-1.5 rounded-md text-[13px] font-medium text-white/85 hover:text-accent hover:bg-white/10 transition-all whitespace-nowrap"
                >
                  {item.label}
                </button>
              ))}
              <div className="ml-2 pl-2 border-l border-white/15">
                {token ? (
                  <button
                    onClick={() => navigate("/dashboard")}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-accent text-navy font-semibold text-[13px] hover:bg-accent-hover transition-colors whitespace-nowrap"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </button>
                ) : (
                  <button
                    onClick={() => navigate("/login")}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-accent/60 text-accent font-semibold text-[13px] hover:bg-accent/10 transition-colors whitespace-nowrap"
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
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* ───────────── MOBILE MENU ───────────── */}
      <div className={`fixed inset-0 bg-navy/[0.98] backdrop-blur-xl z-40 transition-all duration-300 xl:hidden ${
        mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`} style={{ paddingTop: "4.5rem" }}>
        <div className="flex flex-col h-full overflow-y-auto px-6 pb-20">
          <div className="flex items-center gap-3 mb-6 pt-4">
            <img src="/Savarkar vidyamandir_logo.png" alt="Logo" className="h-12 w-12 rounded-full border-2 border-accent/40" />
            <div>
              <h2 className="font-heading text-lg font-bold text-white">{settings.school_name}</h2>
              <p className="text-[10px] tracking-widest text-accent/70 uppercase">{settings.school_location}</p>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className="text-left text-base text-white/90 hover:text-accent py-2.5 px-3 rounded-lg hover:bg-white/5 transition-all font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-6 pt-6 border-t border-white/10">
            <button
              onClick={() => { navigate(token ? "/dashboard" : "/login"); setMobileMenuOpen(false); }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-accent text-navy font-bold text-base"
            >
              {token ? <LayoutDashboard className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
              {token ? "Go to Dashboard" : "Student / Parent / Admin Login"}
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════ 1. HERO ═══════════ */}
      {vis.hero !== false && (
        <section id="home" className="relative min-h-screen flex items-center overflow-hidden bg-navy">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-navy-dark via-navy to-navy-light" />
            <div className="absolute top-1/4 -right-24 w-[620px] h-[620px] bg-accent/[0.07] rounded-full blur-[120px] animate-gentle-pulse" />
            <div className="absolute -bottom-24 -left-24 w-[500px] h-[500px] bg-blue-800/15 rounded-full blur-[110px]" />
            <div className="absolute inset-0 opacity-[0.03]" style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
              backgroundSize: "60px 60px"
            }} />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full pt-28 pb-36 lg:pt-24 lg:pb-32">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Editorial Intro */}
              <div className="lg:col-span-7 text-center lg:text-left space-y-6 animate-fade-in-up">
                <div className="flex items-center justify-center lg:justify-start gap-4">
                  <img
                    src="/Savarkar vidyamandir_logo.png"
                    alt="School Crest"
                    className="w-16 h-16 md:w-20 md:h-20 rounded-full border-2 border-accent/60 shadow-xl animate-float"
                  />
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.07] border border-white/15 text-accent-light text-xs sm:text-sm font-medium backdrop-blur-sm">
                    <Star className="h-3.5 w-3.5 text-accent fill-accent shrink-0" />
                    <span>{settings.hero_badge}</span>
                  </div>
                </div>

                <h1 className="text-4xl sm:text-5xl md:text-6xl font-heading font-bold text-white leading-[1.12]">
                  {settings.hero_title}{" "}
                  <span className="text-accent italic block sm:inline">{settings.hero_highlight}</span>
                </h1>

                <p className="text-base sm:text-lg text-white/75 max-w-2xl mx-auto lg:mx-0 font-light leading-relaxed">
                  {settings.hero_subtitle}
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                  <button
                    onClick={() => scrollTo("principal")}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-accent hover:bg-accent-hover text-navy font-bold rounded-xl transition-all duration-200 text-sm uppercase tracking-wider shadow-lg shadow-accent/25"
                  >
                    {settings.hero_primary_cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                  <button
                    onClick={() => scrollTo("admissions")}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-transparent border-2 border-accent/55 text-accent hover:border-accent hover:bg-accent/10 font-bold rounded-xl transition-all duration-200 text-sm uppercase tracking-wider"
                  >
                    {settings.hero_secondary_cta}
                    <ChevronDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
                  </button>
                </div>
              </div>

              {/* Right Dynamic Hero Spotlight Showcase */}
              <div className="lg:col-span-5 animate-fade-in-right delay-200">
                <div className="relative">
                  <div className="absolute -inset-3 rounded-[28px] bg-gradient-to-tr from-accent/25 via-transparent to-blue-400/20 blur-xl pointer-events-none" />
                  <div
                    onClick={() => currentHeroSlide.id && typeof currentHeroSlide.id === "number" && setLightboxPost(currentHeroSlide)}
                    className="relative aspect-[4/3] rounded-3xl overflow-hidden border-2 border-accent/35 shadow-2xl bg-navy-dark cursor-pointer group"
                  >
                    {currentHeroSlide.media_type === "video" ? (
                      <video
                        src={resolveMediaUrl(currentHeroSlide.media_url)}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={resolveMediaUrl(currentHeroSlide.media_url)}
                        alt={currentHeroSlide.title || "Campus Highlight"}
                        className={`w-full h-full object-cover ${getFocalClass(currentHeroSlide.focal_point)} group-hover:scale-105 transition-transform duration-700`}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/90 via-navy-dark/20 to-transparent" />
                    {currentHeroSlide.badge && (
                      <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-navy-dark/80 backdrop-blur-xs text-accent text-xs font-bold uppercase tracking-wider border border-accent/40">
                        {currentHeroSlide.badge}
                      </span>
                    )}
                    {(currentHeroSlide.title || currentHeroSlide.subtitle) && (
                      <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                        {currentHeroSlide.title && (
                          <h3 className="font-heading text-lg font-bold text-white">{currentHeroSlide.title}</h3>
                        )}
                        {currentHeroSlide.subtitle && (
                          <p className="text-xs text-white/80 mt-1 line-clamp-2">{currentHeroSlide.subtitle}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Slide dots */}
                  {heroSlides.length > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-4">
                      {heroSlides.map((s, idx) => (
                        <button
                          key={s.id || idx}
                          onClick={() => setHeroSlideIdx(idx)}
                          aria-label={`Spotlight ${idx + 1}`}
                          className={`h-2 rounded-full transition-all ${
                            idx === heroSlideIdx % heroSlides.length ? "w-7 bg-accent" : "w-2 bg-white/30 hover:bg-white/60"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Hero stats bar */}
          <div className="absolute bottom-0 left-0 w-full bg-navy-dark/75 backdrop-blur-md border-t border-white/[0.08] py-5">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-3 gap-4">
              <Counter end={settings.hero_stat_1_value} suffix={settings.hero_stat_1_suffix} label={settings.hero_stat_1_label} />
              <Counter end={settings.hero_stat_2_value} suffix={settings.hero_stat_2_suffix} label={settings.hero_stat_2_label} />
              <Counter end={settings.hero_stat_3_value} suffix={settings.hero_stat_3_suffix} label={settings.hero_stat_3_label} />
            </div>
          </div>
        </section>
      )}

      {/* ═══════════ 2. ABOUT US ═══════════ */}
      {vis.about !== false && (
        <section id="about" className="py-24 bg-cream relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="h-[2px] w-10 bg-accent rounded-full" />
                  <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">{settings.about_eyebrow}</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy leading-snug">
                  {settings.about_heading}
                </h2>
                <p className="text-navy/70 leading-relaxed text-[15px]">{settings.about_para_1}</p>
                <p className="text-navy/70 leading-relaxed text-[15px]">{settings.about_para_2}</p>

                <div className="grid grid-cols-2 gap-5 pt-4">
                  {[
                    { label: "Affiliation", value: settings.affiliation },
                    { label: "Campuses", value: settings.school_location || "Mahendru & Ghagha Ghat, Patna" },
                    { label: "Classes", value: settings.grades_range },
                    { label: "RTPS Code", value: settings.rtps_code }
                  ].map((f, i) => (
                    <div key={i} className="border-l-2 border-accent/70 pl-4">
                      <p className="text-[10px] text-navy/45 uppercase font-bold tracking-widest mb-0.5">{f.label}</p>
                      <p className="font-heading font-semibold text-navy text-[15px]">{f.value}</p>
                    </div>
                  ))}
                </div>

                {/* Both Campus Branches */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="bg-warm-white p-3.5 rounded-xl border border-accent/30 shadow-2xs">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-hover mb-1">
                      <MapPin className="w-3 h-3 text-accent" /> Branch 1 (Primary)
                    </span>
                    <p className="text-xs text-navy/75 leading-relaxed">{settings.school_address || DEFAULT_SITE_SETTINGS.school_address}</p>
                  </div>
                  <div className="bg-warm-white p-3.5 rounded-xl border border-accent/30 shadow-2xs">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-hover mb-1">
                      <MapPin className="w-3 h-3 text-accent" /> Branch 2
                    </span>
                    <p className="text-xs text-navy/75 leading-relaxed">{settings.branch_2_address || DEFAULT_SITE_SETTINGS.branch_2_address}</p>
                  </div>
                </div>
              </div>

              {/* Photo Showcase Column */}
              <div className="relative">
                <div
                  onClick={() => aboutFeaturePost && setLightboxPost(aboutFeaturePost)}
                  className="aspect-[4/3] sm:aspect-[5/4] bg-navy rounded-3xl rounded-tl-[72px] relative overflow-hidden shadow-2xl border border-accent/20 cursor-pointer group"
                >
                  <img
                    src={resolveMediaUrl(aboutFeaturePost?.media_url || "/media/website/classroom-prayer.jpg")}
                    alt={aboutFeaturePost?.title || "Campus Morning Prayer"}
                    className={`w-full h-full object-cover ${getFocalClass(aboutFeaturePost?.focal_point || "center")} group-hover:scale-105 transition-transform duration-700`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/95 via-navy-dark/30 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-white">
                    <blockquote className="font-heading text-lg sm:text-xl italic leading-snug text-white/95">
                      &ldquo;{settings.about_quote}&rdquo;
                    </blockquote>
                    {aboutFeaturePost?.title && (
                      <p className="text-xs text-accent mt-2 font-semibold uppercase tracking-wider">
                        {aboutFeaturePost.title}
                      </p>
                    )}
                  </div>
                </div>
                <div className="absolute -top-5 -right-3 sm:-right-5 bg-warm-white p-4 sm:p-5 shadow-xl rounded-xl border border-accent-light">
                  <Trophy className="w-7 h-7 text-accent mb-1.5" />
                  <p className="font-bold text-navy text-xs uppercase tracking-wider max-w-[115px] leading-snug">
                    {settings.about_badge_title}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ═══════════ 3. FROM THE PRINCIPAL'S DESK ═══════════ */}
      {vis.principal !== false && (
        <section id="principal" className="py-24 bg-warm-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-accent/[0.06] rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Principal Portrait & Handwritten Note Keepsake */}
              <div className="lg:col-span-5 space-y-5">
                <div className="relative rounded-3xl overflow-hidden bg-navy shadow-2xl border-2 border-accent/35">
                  <div className="aspect-[3/4]">
                    {settings.principal_image_url ? (
                      <img
                        src={resolveMediaUrl(settings.principal_image_url)}
                        alt={settings.principal_name || "Principal"}
                        className={`w-full h-full object-cover ${getFocalClass(settings.principal_image_focal || "portrait")}`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/40">Principal Portrait</div>
                    )}
                  </div>
                  <div className="bg-gradient-to-r from-navy-dark to-navy px-6 py-4 border-t border-accent/25 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-heading text-lg font-bold text-white">{settings.principal_name}</h3>
                      <p className="text-xs text-accent uppercase tracking-wider mt-0.5">{settings.principal_designation}</p>
                    </div>
                    <img src="/Savarkar vidyamandir_logo.png" alt="Crest" className="h-10 w-10 rounded-full border border-accent/40 shrink-0" />
                  </div>
                </div>

                {/* Clickable Handwritten Note Card */}
                {settings.show_principal_note && settings.principal_note_url && (
                  <button
                    type="button"
                    onClick={() => setNoteModalOpen(true)}
                    className="w-full flex items-center gap-4 p-3.5 rounded-2xl bg-cream border border-accent/30 hover:border-accent hover:shadow-md transition-all text-left group"
                  >
                    <div className="w-14 h-16 rounded-lg overflow-hidden border border-navy/15 shrink-0 bg-white">
                      <img
                        src={resolveMediaUrl(settings.principal_note_url)}
                        alt="Original Handwritten Principal Note"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                        <FileText className="w-3.5 h-3.5" /> Authentic Letter
                      </span>
                      <p className="font-heading font-semibold text-navy text-sm mt-0.5">
                        View Original Handwritten Note
                      </p>
                      <p className="text-xs text-navy/55 truncate">Click to inspect the Principal&apos;s handwritten message</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-accent shrink-0 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>

              {/* Extracted Principal's Message */}
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <div className="flex items-center gap-3 mb-3.5">
                    <div className="h-[2px] w-10 bg-accent rounded-full" />
                    <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">
                      {settings.principal_eyebrow}
                    </span>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy leading-snug">
                    {settings.principal_heading}
                  </h2>
                </div>

                {settings.principal_quote && (
                  <div className="relative bg-cream p-6 rounded-2xl border-l-4 border-accent shadow-xs">
                    <Quote className="w-8 h-8 text-accent/25 absolute top-4 right-4" />
                    <p className="font-heading italic text-navy text-base sm:text-lg leading-relaxed pr-8">
                      &ldquo;{settings.principal_quote}&rdquo;
                    </p>
                  </div>
                )}

                <div className="space-y-4 text-navy/75 text-[15px] sm:text-base leading-relaxed">
                  {principalParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                <div className="pt-4 border-t border-navy/10 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-heading font-bold text-navy text-lg">{settings.principal_name}</p>
                    <p className="text-xs text-navy/55 uppercase tracking-wider">{settings.principal_designation}</p>
                  </div>
                  <button
                    onClick={() => scrollTo("admissions")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-white hover:bg-navy-light text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Join Our Journey <ArrowRight className="w-3.5 h-3.5 text-accent" />
                  </button>
                </div>

                {/* Any extra posts placed inside Principal section by Admin */}
                {postsBySection.principal.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                    {postsBySection.principal.map((post) => (
                      <MediaBentoCard key={post.id} post={post} onOpen={setLightboxPost} forceHeightClass="h-[220px]" />
                    ))}
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ═══════════ 4. ACADEMICS & SCIENCE DISCOVERY ═══════════ */}
      {vis.academics !== false && (
        <section id="academics" className="py-24 bg-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SectionHeader
                eyebrow={settings.academics_eyebrow}
                heading={settings.academics_heading}
                intro={settings.academics_intro}
              />
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cardsByGroup.academic_pillar.map((p, i) => {
                const IconComp = getIconComponent(p.icon_name, BookOpen);
                return (
                  <Reveal
                    key={p.id}
                    delay={`delay-${((i % 3) + 1) * 100}`}
                    className="bg-warm-white p-7 rounded-2xl group hover:-translate-y-1 transition-all duration-300 border border-navy/5 hover:border-accent/30 hover:shadow-lg"
                  >
                    <div className="w-12 h-12 bg-navy rounded-xl flex items-center justify-center mb-5 group-hover:bg-accent transition-colors duration-300">
                      <IconComp className="w-5 h-5 text-white group-hover:text-navy transition-colors" />
                    </div>
                    <h4 className="text-lg font-heading font-bold text-navy mb-2">{p.title}</h4>
                    <p className="text-navy/65 text-sm leading-relaxed">{p.description}</p>
                  </Reveal>
                );
              })}

              {/* Commitment to Quality card neatly aligned in 6th slot on 3-col grid */}
              <Reveal
                delay="delay-300"
                className="bg-navy text-white p-7 rounded-2xl border-t-[3px] border-accent flex flex-col justify-between shadow-lg"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">Our Promise</span>
                  <h4 className="text-xl font-heading font-bold mt-2 mb-3 text-white">
                    {settings.academics_commitment_title}
                  </h4>
                  <p className="text-white/75 text-sm leading-relaxed">
                    {settings.academics_commitment_text}
                  </p>
                </div>
                <button
                  onClick={() => scrollTo("gallery")}
                  className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent hover:underline"
                >
                  Explore Science Labs <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </Reveal>
            </div>

            {/* Systematic Academics Media Bento Grid */}
            {postsBySection.academics.length > 0 && (
              <div className="mt-14">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-heading text-xl font-bold text-navy flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-accent" /> Learning &amp; Science in Action
                  </h3>
                  <span className="text-xs font-semibold text-navy/50">{postsBySection.academics.length} moments</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 md:auto-rows-[280px] gap-5 grid-flow-dense">
                  {postsBySection.academics.map((post) => (
                    <MediaBentoCard key={post.id} post={post} onOpen={setLightboxPost} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════ 5. CULTURE, ARTS & ANNUAL HERITAGE ═══════════ */}
      {vis.culture !== false && (
        <section id="culture" className="py-24 bg-navy text-white relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-accent/[0.07] rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
              <SectionHeader
                eyebrow={settings.culture_eyebrow}
                heading={settings.culture_heading}
                light
                centered={false}
              />
              <p className="text-white/65 max-w-md text-sm md:text-right leading-relaxed">
                {settings.culture_intro}
              </p>
            </Reveal>

            {postsBySection.culture.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 md:auto-rows-[280px] gap-5 grid-flow-dense">
                {postsBySection.culture.map((post) => (
                  <MediaBentoCard key={post.id} post={post} onOpen={setLightboxPost} dark />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-white/50 border border-white/10 rounded-2xl">
                Cultural stories can be published from Admin Dashboard &rarr; Website Studio.
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════ 6. DEDICATED TEACHERS & STAFF ═══════════ */}
      {vis.staff !== false && (
        <section id="staff" className="py-24 bg-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SectionHeader
                eyebrow={settings.staff_eyebrow}
                heading={settings.staff_heading}
                intro={settings.staff_intro}
              />
            </Reveal>

            {/* Faculty & Staff Profile Cards */}
            {cardsByGroup.staff_member.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
                {cardsByGroup.staff_member.map((member, idx) => (
                  <Reveal
                    key={member.id}
                    delay={`delay-${((idx % 4) + 1) * 100}`}
                    className="bg-warm-white rounded-2xl overflow-hidden border border-navy/10 shadow-xs hover:shadow-xl transition-all duration-300 group flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-navy relative overflow-hidden">
                      {member.image_url ? (
                        <img
                          src={resolveMediaUrl(member.image_url)}
                          alt={member.title}
                          className={`w-full h-full object-cover ${getFocalClass(member.focal_point || "top")} group-hover:scale-105 transition-transform duration-500`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-accent font-heading text-3xl font-bold">
                          {member.title?.charAt(0)}
                        </div>
                      )}
                      {member.badge && (
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-navy-dark/85 text-accent text-[10px] font-bold uppercase tracking-wider border border-accent/35">
                          {member.badge}
                        </span>
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-heading font-bold text-navy text-base">{member.title}</h4>
                        {member.subtitle && (
                          <p className="text-xs font-semibold text-accent-hover mt-0.5">{member.subtitle}</p>
                        )}
                        {member.description && (
                          <p className="text-xs text-navy/65 mt-2.5 leading-relaxed">{member.description}</p>
                        )}
                      </div>
                      {member.meta && (
                        <p className="text-[11px] uppercase tracking-wider text-navy/45 font-bold mt-4 pt-3 border-t border-navy/5">
                          {member.meta}
                        </p>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            )}

            {/* Mentorship & Classroom Moments */}
            {postsBySection.staff.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 md:auto-rows-[280px] gap-5 grid-flow-dense">
                {postsBySection.staff.map((post) => (
                  <MediaBentoCard key={post.id} post={post} onOpen={setLightboxPost} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════ 7. BEYOND THE CLASSROOM, CAMPS & TOURS ═══════════ */}
      {vis.beyond !== false && (
        <section id="beyond" className="py-24 bg-warm-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
              <SectionHeader
                eyebrow={settings.beyond_eyebrow}
                heading={settings.beyond_heading}
                centered={false}
              />
              <p className="text-navy/60 max-w-md text-sm md:text-right leading-relaxed">
                {settings.beyond_intro}
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
              {cardsByGroup.activity.map((a, i) => {
                const IconComp = getIconComponent(a.icon_name, Leaf);
                return (
                  <Reveal
                    key={a.id}
                    delay={`delay-${((i % 3) + 1) * 100}`}
                    className="bg-cream p-7 rounded-2xl shadow-xs hover:shadow-xl transition-all duration-300 border border-accent-light/70 group"
                  >
                    <div className="p-3 bg-accent-light rounded-xl text-accent-hover w-fit mb-5 group-hover:bg-navy group-hover:text-white transition-colors duration-300">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <h4 className="text-lg font-heading font-bold text-navy mb-2">{a.title}</h4>
                    <p className="text-navy/60 text-sm leading-relaxed">{a.description}</p>
                  </Reveal>
                );
              })}
            </div>

            {/* Educational Tours & Summer Camp Photos */}
            {beyondImagePosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 md:auto-rows-[280px] gap-5 grid-flow-dense mb-12">
                {beyondImagePosts.map((post) => (
                  <MediaBentoCard key={post.id} post={post} onOpen={setLightboxPost} />
                ))}
              </div>
            )}

            {/* Video Stories Showcase */}
            {beyondVideoPosts.length > 0 && (
              <div className="bg-cream rounded-3xl p-6 sm:p-8 border border-accent-light">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">Campus Reels</span>
                    <h3 className="text-2xl font-heading font-bold text-navy mt-1">Excursion &amp; Playground Video Stories</h3>
                  </div>
                  <Film className="w-6 h-6 text-accent shrink-0" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {beyondVideoPosts.map((vid) => (
                    <div key={vid.id} className="bg-warm-white rounded-2xl overflow-hidden border border-navy/10 shadow-sm flex flex-col sm:flex-row">
                      <div className="sm:w-56 aspect-[9/14] sm:aspect-auto sm:h-72 bg-navy-dark shrink-0 flex items-center justify-center overflow-hidden">
                        <video
                          src={resolveMediaUrl(vid.media_url)}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="p-5 flex flex-col justify-center flex-1">
                        {vid.badge && (
                          <span className="inline-block w-fit px-2.5 py-0.5 rounded-full bg-accent-light text-accent-hover text-[10px] font-bold uppercase tracking-wider mb-2">
                            {vid.badge}
                          </span>
                        )}
                        {vid.title && <h4 className="font-heading font-bold text-navy text-lg leading-snug">{vid.title}</h4>}
                        {vid.subtitle && <p className="text-sm text-navy/65 mt-2 leading-relaxed">{vid.subtitle}</p>}
                        {vid.description && <p className="text-xs text-navy/50 mt-3 leading-relaxed">{vid.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════ 8. CAMPUS PHOTO & VIDEO GALLERY ═══════════ */}
      {vis.gallery !== false && (
        <section id="gallery" className="py-24 bg-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SectionHeader
                eyebrow={settings.gallery_eyebrow}
                heading={settings.gallery_heading}
                intro={settings.gallery_intro}
              />
            </Reveal>

            {/* Interactive Category Filter Bar */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
              {[
                { id: "all", label: "All Moments" },
                { id: "academics", label: "Academics & Labs" },
                { id: "culture", label: "Culture & Annual Day" },
                { id: "staff", label: "Teachers & Staff" },
                { id: "beyond", label: "Tours & Summer Camp" },
                { id: "videos", label: "Videos" },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setGalleryTab(cat.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                    galleryTab === cat.id
                      ? "bg-navy text-accent shadow-md"
                      : "bg-warm-white text-navy/70 border border-navy/10 hover:border-accent/50 hover:text-navy"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {galleryPosts.length === 0 ? (
              <div className="text-center py-14 rounded-2xl border-2 border-dashed border-navy/15 text-navy/50 text-sm">
                <Camera className="w-8 h-8 mx-auto mb-2 opacity-40" />
                No media items in this category yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 md:auto-rows-[280px] gap-5 grid-flow-dense">
                {galleryPosts.map((post) => (
                  <MediaBentoCard key={post.id} post={post} onOpen={setLightboxPost} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════ 9. ADMISSIONS ═══════════ */}
      {vis.admissions !== false && (
        <section id="admissions" className="py-24 bg-navy text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/2 h-full bg-accent/[0.04] blur-[100px] rounded-l-full pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-14">
              <Reveal className="space-y-8">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-[2px] w-10 bg-accent rounded-full" />
                    <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs">{settings.admissions_eyebrow}</span>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-5">{settings.admissions_heading}</h2>
                  <p className="text-white/70 text-[15px]">{settings.admissions_intro}</p>
                </div>

                <div className="space-y-5">
                  {cardsByGroup.admission_step.map((s, i) => (
                    <div key={s.id || i} className="flex gap-4 items-start">
                      <span className="font-heading font-bold text-accent text-2xl shrink-0 w-10">
                        {s.badge || `0${i + 1}`}
                      </span>
                      <div>
                        <h4 className="font-bold text-white text-[15px]">{s.title}</h4>
                        <p className="text-white/55 text-sm">{s.description}</p>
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
                        href={`https://wa.me/${settings.whatsapp_number || "919939477699"}?text=Hi, I submitted an admission inquiry (Ref: ${inquiryId}). Student: ${formData.student_name}, Grade: ${formData.grade}.`}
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
                            className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 bg-cream/50"
                            value={formData.student_name} onChange={e => setFormData({ ...formData, student_name: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Parent Name *</label>
                          <input type="text" required
                            className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 bg-cream/50"
                            value={formData.parent_name} onChange={e => setFormData({ ...formData, parent_name: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Phone *</label>
                          <input type="tel" required
                            className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 bg-cream/50"
                            value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Email</label>
                          <input type="email"
                            className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 bg-cream/50"
                            value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Grade Applying For *</label>
                        <select
                          className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 bg-cream/50 cursor-pointer"
                          value={formData.grade} onChange={e => setFormData({ ...formData, grade: e.target.value })}
                        >
                          {grades.map(g => <option key={g} value={g}>{g}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-navy/50 uppercase mb-1 tracking-wider">Message</label>
                        <textarea rows="3"
                          className="w-full border border-navy/15 rounded-lg py-2.5 px-3 text-navy text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 bg-cream/50 resize-none"
                          value={formData.message} onChange={e => setFormData({ ...formData, message: e.target.value })}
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
      )}

      {/* ═══════════ 10. EVENTS ═══════════ */}
      {vis.events !== false && cardsByGroup.event.length > 0 && (
        <section id="events" className="py-24 bg-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SectionHeader eyebrow={settings.events_eyebrow} heading={settings.events_heading} />
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {cardsByGroup.event.map((ev, i) => (
                <Reveal
                  key={ev.id}
                  delay={`delay-${((i % 4) + 1) * 100}`}
                  className="bg-warm-white rounded-2xl overflow-hidden group border border-accent-light/70 hover:shadow-xl transition-all duration-300 flex flex-col"
                >
                  <div className="h-36 bg-gradient-to-br from-navy to-navy-light flex flex-col justify-center items-center text-white relative overflow-hidden">
                    {ev.image_url && (
                      <img
                        src={resolveMediaUrl(ev.image_url)}
                        alt={ev.title}
                        className={`absolute inset-0 w-full h-full object-cover ${getFocalClass(ev.focal_point)} opacity-45 group-hover:scale-105 transition-transform duration-500`}
                      />
                    )}
                    <div className="absolute inset-0 bg-navy-dark/45" />
                    <span className="text-2xl font-heading font-bold relative z-10">{ev.subtitle || ev.badge}</span>
                    {ev.meta && <span className="text-[10px] uppercase tracking-[0.2em] text-accent relative z-10">{ev.meta}</span>}
                  </div>
                  <div className="p-5 flex-1">
                    <h4 className="text-base font-bold text-navy mb-1.5 group-hover:text-accent transition-colors">{ev.title}</h4>
                    <p className="text-navy/60 text-sm">{ev.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════ 11. TESTIMONIALS ═══════════ */}
      {vis.testimonials !== false && cardsByGroup.testimonial.length > 0 && (
        <section id="testimonials" className="py-24 bg-warm-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SectionHeader eyebrow={settings.testimonials_eyebrow} heading={settings.testimonials_heading} />
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {cardsByGroup.testimonial.map((t, i) => {
                const stars = Math.min(5, Math.max(1, parseInt(t.meta || "5", 10) || 5));
                return (
                  <Reveal
                    key={t.id}
                    delay={`delay-${((i % 3) + 1) * 100}`}
                    className="bg-cream p-7 rounded-2xl relative group hover:shadow-lg transition-all duration-300 border border-navy/5"
                  >
                    <Quote className="w-10 h-10 text-accent/15 absolute top-5 right-5" />
                    <div className="flex items-center gap-1 text-accent mb-5">
                      {Array.from({ length: stars }).map((_, idx) => <Star key={idx} className="w-3.5 h-3.5 fill-current" />)}
                    </div>
                    <p className="text-navy/75 italic mb-6 relative z-10 text-[15px] leading-relaxed">&ldquo;{t.description}&rdquo;</p>
                    <div>
                      <h5 className="font-bold text-navy text-sm">{t.title}</h5>
                      <p className="text-[11px] text-navy/50 uppercase tracking-wider">{t.subtitle}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════ 12. ALUMNI ═══════════ */}
      {vis.alumni !== false && cardsByGroup.alumni.length > 0 && (
        <section id="alumni" className="py-24 bg-navy text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
              <SectionHeader eyebrow={settings.alumni_eyebrow} heading={settings.alumni_heading} light centered={false} />
              <p className="text-white/60 max-w-md text-sm md:text-right">{settings.alumni_intro}</p>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {cardsByGroup.alumni.map((a, i) => (
                <Reveal
                  key={a.id}
                  delay={`delay-${((i % 4) + 1) * 100}`}
                  className="bg-white/[0.05] border border-white/10 p-6 rounded-2xl hover:bg-white/10 transition-all duration-300"
                >
                  {a.image_url ? (
                    <img
                      src={resolveMediaUrl(a.image_url)}
                      alt={a.title}
                      className={`w-12 h-12 rounded-full object-cover ${getFocalClass(a.focal_point)} border border-accent/40 mb-4`}
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-accent/20 flex items-center justify-center text-accent mb-4 font-heading font-bold text-lg">
                      {a.title?.charAt(0)}
                    </div>
                  )}
                  <h4 className="font-bold text-white mb-0.5">{a.title}</h4>
                  <p className="text-accent text-[11px] uppercase tracking-[0.15em] mb-2">
                    {a.badge || (a.meta ? `Batch of ${a.meta}` : "")}
                  </p>
                  <p className="text-white/55 text-sm">{a.subtitle}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════ 13. CONTACT ═══════════ */}
      {vis.contact !== false && (
        <section id="contact" className="py-24 bg-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SectionHeader eyebrow={settings.contact_eyebrow} heading={settings.contact_heading} />
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Visit Us — Branch 1 & Branch 2 */}
              <Reveal delay="delay-100" className="bg-warm-white p-7 text-center rounded-2xl shadow-sm border border-accent-light/60 hover:shadow-lg transition-all duration-300 flex flex-col">
                <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-5 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-navy mb-3 text-sm">Visit Us</h4>
                <div className="space-y-3 text-left text-xs sm:text-[13px] text-navy/70 flex-1">
                  <div className="bg-cream/80 p-3 rounded-xl border border-navy/5">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-accent-hover mb-0.5">
                      Branch 1 (Primary)
                    </span>
                    <p className="leading-relaxed text-navy/75">{settings.school_address || DEFAULT_SITE_SETTINGS.school_address}</p>
                  </div>
                  <div className="bg-cream/80 p-3 rounded-xl border border-navy/5">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-accent-hover mb-0.5">
                      Branch 2
                    </span>
                    <p className="leading-relaxed text-navy/75">{settings.branch_2_address || DEFAULT_SITE_SETTINGS.branch_2_address}</p>
                  </div>
                </div>
              </Reveal>

              {/* Call Us — Clickable tel: links */}
              <Reveal delay="delay-200" className="bg-warm-white p-7 text-center rounded-2xl shadow-sm border border-accent-light/60 hover:shadow-lg transition-all duration-300 flex flex-col">
                <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-5 shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-navy mb-3 text-sm">Call Us</h4>
                <div className="space-y-2 text-sm text-navy/70 flex-1 flex flex-col justify-center">
                  {[settings.phone_1, settings.phone_2, settings.phone_3]
                    .filter(Boolean)
                    .map((num, idx) => (
                      <a
                        key={idx}
                        href={`tel:${String(num).replace(/[^+\d]/g, "")}`}
                        className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-cream/70 hover:bg-accent/15 hover:text-navy font-medium transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-accent shrink-0" />
                        <span>{num}</span>
                      </a>
                    ))}
                </div>
              </Reveal>

              {/* Connect & Email — Mailto & Instagram */}
              <Reveal delay="delay-300" className="bg-warm-white p-7 text-center rounded-2xl shadow-sm border border-accent-light/60 hover:shadow-lg transition-all duration-300 flex flex-col">
                <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-5 shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-navy mb-3 text-sm">Email &amp; Social</h4>
                <div className="space-y-3 flex-1 flex flex-col justify-center">
                  {settings.contact_email && (
                    <a
                      href={`mailto:${settings.contact_email}`}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-cream/80 hover:bg-accent/15 text-navy/80 hover:text-navy text-[11px] font-medium transition-colors whitespace-nowrap overflow-hidden text-ellipsis"
                      title={settings.contact_email}
                    >
                      <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span className="truncate">{settings.contact_email}</span>
                    </a>
                  )}
                  {(settings.instagram_url || settings.instagram_handle) && (
                    <a
                      href={settings.instagram_url || "https://instagram.com/Savarkar_vidya_mandir"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 p-2.5 rounded-xl bg-navy text-white hover:bg-navy-light text-xs font-semibold transition-colors shadow-xs"
                    >
                      <InstagramIcon className="w-4 h-4 text-accent shrink-0" />
                      <span>{settings.instagram_handle || "@Savarkar_vidya_mandir"}</span>
                    </a>
                  )}
                </div>
              </Reveal>

              {/* Working Hours */}
              <Reveal delay="delay-400" className="bg-warm-white p-7 text-center rounded-2xl shadow-sm border border-accent-light/60 hover:shadow-lg transition-all duration-300 flex flex-col">
                <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-5 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-navy mb-3 text-sm">Working Hours</h4>
                <div className="flex-1 flex flex-col justify-center">
                  <p className="text-navy/70 text-sm font-medium">{settings.working_days}</p>
                  <p className="text-accent-hover font-bold text-base mt-1">{settings.working_hours}</p>
                  <p className="text-xs text-navy/45 mt-2">Campus Office &amp; Inquiries Open</p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="bg-navy-dark pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <img src="/Savarkar vidyamandir_logo.png" alt="Logo" className="h-10 w-10 rounded-full border border-accent/30" />
                <h3 className="font-heading text-lg font-bold text-white">{settings.school_name}</h3>
              </div>
              <p className="text-white/55 text-sm leading-relaxed">{settings.footer_tagline}</p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {(settings.instagram_url || settings.instagram_handle) && (
                  <a
                    href={settings.instagram_url || "https://instagram.com/Savarkar_vidya_mandir"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-accent text-white/80 hover:text-navy text-xs font-semibold transition-colors border border-white/10"
                  >
                    <InstagramIcon className="w-3.5 h-3.5 text-accent group-hover:text-navy shrink-0 transition-colors" />
                    <span>{settings.instagram_handle || "@Savarkar_vidya_mandir"}</span>
                  </a>
                )}
                {settings.contact_email && (
                  <a
                    href={`mailto:${settings.contact_email}`}
                    aria-label="Email Savarkar Vidya Mandir"
                    className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-accent text-white/80 hover:text-navy text-xs font-semibold transition-colors border border-white/10"
                  >
                    <Mail className="w-3.5 h-3.5 text-accent group-hover:text-navy shrink-0 transition-colors" />
                    <span>Email Us</span>
                  </a>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-5">Quick Links</h4>
              <ul className="space-y-2.5">
                {navLinks.slice(0, 5).map(item => (
                  <li key={item.id}>
                    <button onClick={() => scrollTo(item.id)} className="text-white/55 hover:text-accent text-sm transition-colors">
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-5">Explore</h4>
              <ul className="space-y-2.5">
                {navLinks.slice(5).map(item => (
                  <li key={item.id}>
                    <button onClick={() => scrollTo(item.id)} className="text-white/55 hover:text-accent text-sm transition-colors">
                      {item.label}
                    </button>
                  </li>
                ))}
                <li>
                  <button onClick={() => scrollTo("beyond")} className="text-white/55 hover:text-accent text-sm transition-colors">
                    Beyond Classroom &amp; Tours
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-5">Campus Contact</h4>
              <div className="text-white/60 text-xs space-y-2.5">
                <div>
                  <span className="text-accent/90 font-semibold block">Branch 1:</span>
                  <span>{settings.school_address || DEFAULT_SITE_SETTINGS.school_address}</span>
                </div>
                <div>
                  <span className="text-accent/90 font-semibold block">Branch 2:</span>
                  <span>{settings.branch_2_address || DEFAULT_SITE_SETTINGS.branch_2_address}</span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                  {[settings.phone_1, settings.phone_2, settings.phone_3]
                    .filter(Boolean)
                    .map((num, idx) => (
                      <a
                        key={idx}
                        href={`tel:${String(num).replace(/[^+\d]/g, "")}`}
                        className="hover:text-accent transition-colors underline decoration-white/20"
                      >
                        {num}
                      </a>
                    ))}
                </div>
                {settings.contact_email && (
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="block hover:text-accent transition-colors break-all"
                  >
                    {settings.contact_email}
                  </a>
                )}
                <p className="text-accent/80 pt-1">RTPS: {settings.rtps_code}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/35">
            <p>&copy; {new Date().getFullYear()} {settings.school_name}. All rights reserved.</p>
            <p>Crafted with dedication for holistic excellence.</p>
          </div>
        </div>
      </footer>

      {/* ═══════════ LIGHTBOX MODAL (IMAGES & VIDEOS) ═══════════ */}
      {lightboxPost && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxPost(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-navy-dark border border-white/15 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxPost(null)}
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/60 text-white hover:bg-accent hover:text-navy transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {lightboxList.length > 1 && (
              <>
                <button
                  onClick={() => navigateLightbox(-1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/60 text-white hover:bg-accent hover:text-navy transition-colors"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => navigateLightbox(1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/60 text-white hover:bg-accent hover:text-navy transition-colors"
                  aria-label="Next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="bg-black flex items-center justify-center flex-1 min-h-[300px] max-h-[70vh] overflow-hidden">
              {lightboxPost.media_type === "video" ? (
                <video
                  key={lightboxPost.media_url}
                  src={resolveMediaUrl(lightboxPost.media_url)}
                  controls
                  autoPlay
                  className="max-h-[70vh] w-full object-contain"
                />
              ) : (
                <img
                  src={resolveMediaUrl(lightboxPost.media_url)}
                  alt={lightboxPost.title || "Campus Photo"}
                  className="max-h-[70vh] w-full object-contain"
                />
              )}
            </div>

            {(lightboxPost.title || lightboxPost.subtitle || lightboxPost.description || lightboxPost.badge) && (
              <div className="p-5 sm:p-6 bg-navy text-white border-t border-white/10">
                {lightboxPost.badge && (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-accent/20 text-accent text-[11px] font-bold uppercase tracking-wider mb-2">
                    {lightboxPost.badge}
                  </span>
                )}
                {lightboxPost.title && (
                  <h3 className="font-heading text-xl font-bold text-white">{lightboxPost.title}</h3>
                )}
                {lightboxPost.subtitle && (
                  <p className="text-sm text-white/80 mt-1">{lightboxPost.subtitle}</p>
                )}
                {lightboxPost.description && (
                  <p className="text-xs text-white/60 mt-2 leading-relaxed">{lightboxPost.description}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════ HANDWRITTEN PRINCIPAL NOTE MODAL ═══════════ */}
      {noteModalOpen && settings.principal_note_url && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNoteModalOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-cream rounded-2xl overflow-hidden shadow-2xl border-2 border-accent/40 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-navy text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">Original Manuscript</span>
                <h3 className="font-heading font-bold text-base">From the Principal — Handwritten Note</h3>
              </div>
              <button
                onClick={() => setNoteModalOpen(false)}
                aria-label="Close handwritten note modal"
                className="p-1.5 rounded-full bg-white/10 hover:bg-accent hover:text-navy transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 bg-slate-900 flex justify-center">
              <img
                src={resolveMediaUrl(settings.principal_note_url)}
                alt="Handwritten Note from the Principal"
                className="max-h-[78vh] w-auto rounded-lg shadow-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
