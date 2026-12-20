import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LogIn, Menu, X, ArrowLeft, Mail, Lock, Eye, EyeOff,
  AlertCircle, Shield, Star, Phone, MapPin, Clock, Home
} from "lucide-react";
import { InstagramIcon } from "./SocialIcons";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeRolePreset, setActiveRolePreset] = useState(null);
  const navigate = useNavigate();

  const rolePresets = [
    { label: "Admin", email: "admin@school.com", password: "admin123", color: "bg-blue-50 text-blue-700 border-blue-200" },
    { label: "Teacher", email: "teacher1@school.com", password: "teacher123", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    { label: "Student", email: "student1@school.com", password: "student123", color: "bg-purple-50 text-purple-700 border-purple-200" },
    { label: "Parent", email: "parent1@school.com", password: "parent123", color: "bg-amber-50 text-amber-700 border-amber-200" },
    { label: "Accountant", email: "accountant@school.com", password: "accountant123", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  ];

  const applyPreset = (preset) => {
    setEmail(preset.email);
    setPassword(preset.password);
    setActiveRolePreset(preset.label);
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const formData = new URLSearchParams();
    formData.append("username", email);
    formData.append("password", password);

    try {
      const response = await fetch("https://school-erp-7xl9.onrender.com/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString()
      });

      if (!response.ok) {
        throw new Error("Invalid institutional credentials. Please verify your email and password.");
      }

      const data = await response.json();
      localStorage.setItem("token", data.access_token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "About", href: "/#about" },
    { label: "Principal", href: "/#principal" },
    { label: "Academics", href: "/#academics" },
    { label: "Culture", href: "/#culture" },
    { label: "Faculty", href: "/#staff" },
    { label: "Gallery", href: "/#gallery" },
    { label: "Admissions", href: "/#admissions" },
    { label: "Contact", href: "/#contact" }
  ];

  return (
    <div className="min-h-screen bg-navy flex flex-col font-sans selection:bg-accent/30 selection:text-navy text-navy">

      {/* ───────────── NAVBAR ───────────── */}
      <header className="sticky top-0 w-full z-50 bg-navy-dark/95 backdrop-blur-md shadow-xl py-3 border-b border-accent/20">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* School Crest Logo & Title */}
            <Link to="/" className="flex items-center gap-3 cursor-pointer group shrink-0" title="Return to Home">
              <img
                src="/Savarkar vidyamandir_logo.png"
                alt="Savarkar Vidya Mandir Crest"
                className="h-11 w-11 rounded-full object-cover border-2 border-accent/60 shadow-md group-hover:scale-105 transition-transform"
              />
              <div>
                <h1 className="font-heading text-lg lg:text-xl font-bold text-white leading-tight group-hover:text-accent-light transition-colors">
                  Savarkar Vidya Mandir
                </h1>
                <p className="text-[10px] tracking-[0.2em] uppercase text-accent/90">
                  Mahendru, Patna &bull; RTPS 3025/17
                </p>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden xl:flex items-center gap-1.5">
              {navLinks.map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  className="px-3 py-1.5 rounded-md text-[13px] font-medium text-white/80 hover:text-accent hover:bg-white/5 transition-all"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Back to Website CTA */}
            <div className="hidden sm:flex items-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-accent/50 text-accent font-semibold text-xs tracking-wider uppercase hover:bg-accent/10 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Website
              </Link>
            </div>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-lg text-white hover:bg-white/10 transition-colors"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* ───────────── MOBILE DRAWER MENU ───────────── */}
      <div
        className={`fixed inset-0 bg-navy-dark/98 backdrop-blur-xl z-40 transition-all duration-300 xl:hidden ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        style={{ paddingTop: "5rem" }}
      >
        <div className="flex flex-col h-full overflow-y-auto px-6 pb-20">
          <div className="flex items-center gap-3 mb-8 pt-2">
            <img src="/Savarkar vidyamandir_logo.png" alt="Logo" className="h-12 w-12 rounded-full border-2 border-accent/50" />
            <div>
              <h2 className="font-heading text-lg font-bold text-white">Savarkar Vidya Mandir</h2>
              <p className="text-[10px] tracking-widest text-accent/80 uppercase">Mahendru, Patna</p>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-left text-lg text-white/90 hover:text-accent py-3 px-3 rounded-lg hover:bg-white/5 transition-all font-medium"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-8 pt-6 border-t border-white/10">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-accent text-navy font-bold text-base"
            >
              <Home className="h-5 w-5" />
              Visit Public Website
            </Link>
          </div>
        </div>
      </div>

      {/* ───────────── MAIN LOGIN HERO AREA ───────────── */}
      <main className="flex-1 relative flex items-center justify-center px-4 py-16 sm:px-6 lg:px-8 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-navy-dark via-navy to-navy-light" />
          <div className="absolute top-1/4 -right-24 w-[500px] h-[500px] bg-accent/[0.08] rounded-full blur-[120px] animate-gentle-pulse" />
          <div className="absolute -bottom-20 -left-20 w-[500px] h-[500px] bg-blue-700/15 rounded-full blur-[100px]" />
          {/* Subtle Grid Pattern Overlay */}
          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
              backgroundSize: "60px 60px",
            }}
          />
        </div>

        <div className="relative z-10 w-full max-w-md my-auto animate-fade-in-up">
          {/* School Crest Floating Above Card */}
          <div className="text-center mb-6">
            <div className="inline-block relative animate-float">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-accent to-amber-300 blur-sm opacity-50"></div>
              <img
                src="/Savarkar vidyamandir_logo.png"
                alt="Savarkar Vidya Mandir Crest"
                className="relative h-20 w-20 rounded-full mx-auto object-cover border-2 border-accent shadow-2xl bg-navy-dark"
              />
            </div>
            <h2 className="mt-3 font-heading text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Savarkar Vidya Mandir
            </h2>
            <div className="inline-flex items-center gap-1.5 mt-1 px-3 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-accent-light text-xs font-medium">
              <Star className="h-3 w-3 text-accent fill-accent" />
              <span>Academic ERP Portal</span>
            </div>
          </div>

          {/* Login Card */}
          <div className="bg-warm-white/[0.98] backdrop-blur-xl p-8 sm:p-9 rounded-2xl shadow-2xl border border-accent/30 space-y-6">
            <div>
              <h3 className="text-xl font-heading font-bold text-navy text-center">
                Institutional Sign In
              </h3>
              <p className="mt-1 text-center text-xs text-navy/60">
                Enter your credentials to access your session records
              </p>
            </div>

            {/* Quick Role Fill Pills */}
            <div>
              <p className="text-[11px] font-bold text-navy/50 uppercase tracking-wider mb-2 text-center">
                Demo Quick Fill
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {rolePresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border transition-all ${
                      activeRolePreset === preset.label
                        ? "bg-accent text-navy border-accent shadow-xs font-bold"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form className="space-y-4" onSubmit={handleLogin}>
              <div>
                <label className="block text-xs font-bold text-navy/70 uppercase tracking-wider mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-navy/40">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="email-address"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. admin@school.com"
                    className="w-full pl-9 pr-3 py-2.5 border border-navy/15 rounded-xl text-navy text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all bg-cream/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-navy/70 uppercase tracking-wider mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-navy/40">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-10 py-2.5 border border-navy/15 rounded-xl text-navy text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all bg-cream/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-navy/40 hover:text-navy/70 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-accent hover:bg-accent-hover text-navy font-bold rounded-xl text-sm uppercase tracking-wider transition-all duration-200 shadow-lg shadow-accent/20 hover:shadow-accent/30 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></div>
                      <span>Verifying...</span>
                    </div>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      <span>Sign In to ERP Portal</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* School affiliation footer tag */}
            <div className="pt-4 border-t border-navy/10 flex items-center justify-center gap-2 text-center text-[11px] text-navy/55">
              <Shield className="h-3.5 w-3.5 text-accent shrink-0" />
              <span>Affiliated to CBSE &amp; Bihar Board &bull; RTPS 3025/17</span>
            </div>
          </div>

          <div className="text-center mt-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 hover:text-accent transition-colors"
            >
              <span>← Back to Savarkar Vidya Mandir Main Website</span>
            </Link>
          </div>
        </div>
      </main>

      {/* ───────────── FOOTER ───────────── */}
      <footer className="bg-navy-dark border-t border-accent/20 pt-12 pb-8 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
            {/* School Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img src="/Savarkar vidyamandir_logo.png" alt="Logo" className="h-10 w-10 rounded-full border border-accent/40" />
                <h3 className="font-heading text-lg font-bold text-white">
                  Savarkar<br />Vidya Mandir
                </h3>
              </div>
              <p className="text-white/60 text-xs leading-relaxed">
                Shaping character and inspiring excellence since inception. Affiliated to CBSE &amp; Bihar Board (RTPS 3025/17), Mahendru, Patna.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-4">Quick Links</h4>
              <ul className="space-y-2">
                {navLinks.slice(0, 4).map((item) => (
                  <li key={item.label}>
                    <Link to={item.href} className="text-white/60 hover:text-accent text-xs transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Academic Information */}
            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-4">Academic Portal</h4>
              <ul className="space-y-2 text-xs text-white/60">
                <li>Nursery to Class Xth</li>
                <li>Zero Private Tuition Policy</li>
                <li>Panchamukhi Holistic Curriculum</li>
                <li>Bal-Sansad Student Governance</li>
              </ul>
            </div>

            {/* Contact & Hours */}
            <div>
              <h4 className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-4">Campus Helpdesk</h4>
              <div className="space-y-2 text-xs text-white/60">
                <p className="flex items-start gap-2">
                  <Phone className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                  <span className="flex flex-wrap gap-x-2 gap-y-0.5">
                    <a href="tel:9939477699" className="hover:text-accent transition-colors">9939477699</a>
                    <a href="tel:9798993006" className="hover:text-accent transition-colors">9798993006</a>
                    <a href="tel:9234182288" className="hover:text-accent transition-colors">9234182288</a>
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-accent shrink-0" />
                  <a href="mailto:Savarkarvidyamandir2@gmail.com" className="hover:text-accent transition-colors break-all">
                    Savarkarvidyamandir2@gmail.com
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <InstagramIcon className="h-3.5 w-3.5 text-accent shrink-0" />
                  <a href="https://instagram.com/Savarkar_vidya_mandir" target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
                    @Savarkar_vidya_mandir
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-accent shrink-0" />
                  <span>8:00 AM – 2:00 PM (Mon–Sat)</span>
                </p>
                <div className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p><strong>Branch 1:</strong> Mahendru, Patna, Bihar — 800006</p>
                    <p><strong>Branch 2:</strong> Ghagha Ghat, Malaria Office, Dr. Manjubala Lane, Patna 800006</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
            <p>&copy; {new Date().getFullYear()} Savarkar Vidya Mandir. All rights reserved.</p>
            <p>Designed with dedication for academic excellence.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Login;
