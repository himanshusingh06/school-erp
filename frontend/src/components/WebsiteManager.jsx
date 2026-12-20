import React, { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import {
  Plus, Upload, Trash2, Edit, RotateCw, Eye, EyeOff, ArrowUp, ArrowDown,
  GripVertical, Globe, Image as ImageIcon, Film, FolderOpen,
  CheckCircle2, AlertCircle, UserCheck, FileText, LayoutGrid, SlidersHorizontal,
  ExternalLink, RotateCcw, Search, Layers
} from "lucide-react";
import { useSession } from "../context/SessionContext";
import {
  API_BASE,
  resolveMediaUrl,
  WEBSITE_SECTIONS,
  POST_POSITIONS,
  CARD_SIZES,
  FOCAL_POINTS,
  getFocalClass,
  CARD_GROUPS,
  ICON_CHOICES,
  SECTION_VISIBILITY_LABELS,
  DEFAULT_SITE_SETTINGS,
} from "../lib/websiteConfig";

const EMPTY_POST_FORM = {
  id: null,
  title: "",
  subtitle: "",
  description: "",
  badge: "",
  event_date: "",
  media_url: "",
  media_type: "image",
  section: "gallery",
  position: "grid",
  card_size: "standard",
  focal_point: "top",
  display_order: 0,
  show_in_gallery: true,
  is_published: true,
};

const EMPTY_CARD_FORM = {
  id: null,
  group: "staff_member",
  title: "",
  subtitle: "",
  description: "",
  badge: "",
  meta: "",
  icon_name: "BookOpen",
  image_url: "",
  focal_point: "top",
  display_order: 0,
  is_published: true,
};

const WebsiteManager = () => {
  const { user, token } = useOutletContext();
  const { getHeaders } = useSession();

  const [activeTab, setActiveTab] = useState("posts"); // posts | principal | cards | settings
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const [posts, setPosts] = useState([]);
  const [cards, setCards] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [mediaLibrary, setMediaLibrary] = useState([]);

  // Posts filtering & drag state
  const [sectionFilter, setSectionFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [draggedPostId, setDraggedPostId] = useState(null);

  // Post Editor Sheet state
  const [postSheetOpen, setPostSheetOpen] = useState(false);
  const [postForm, setPostForm] = useState(EMPTY_POST_FORM);
  const [pendingFile, setPendingFile] = useState(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState("");
  const [pendingRotateDeg, setPendingRotateDeg] = useState(0);

  // Media Library Modal state
  const [libraryModal, setLibraryModal] = useState({ open: false, onSelect: null, filterSource: "all" });

  // Cards Manager state
  const [activeCardGroup, setActiveCardGroup] = useState("staff_member");
  const [cardSheetOpen, setCardSheetOpen] = useState(false);
  const [cardForm, setCardForm] = useState(EMPTY_CARD_FORM);
  const [cardPendingFile, setCardPendingFile] = useState(null);
  const [cardPreviewUrl, setCardPreviewUrl] = useState("");

  // Principal upload states
  const [uploadingField, setUploadingField] = useState("");

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev.text === text ? { type: "", text: "" } : prev));
    }, 5000);
  }, []);

  const authOnlyHeaders = useCallback(() => {
    const h = getHeaders();
    delete h["Content-Type"];
    return h;
  }, [getHeaders]);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/website/overview`, {
        headers: getHeaders(),
      });
      if (!res.ok) throw new Error("Failed to load website manager data.");
      const data = await res.json();
      setPosts(data.posts || []);
      setCards(data.cards || []);
      setSettings({
        ...DEFAULT_SITE_SETTINGS,
        ...(data.settings || {}),
        sections_visible: {
          ...DEFAULT_SITE_SETTINGS.sections_visible,
          ...(data.settings?.sections_visible || {}),
        },
      });
      setMediaLibrary(data.media_library || []);
    } catch (err) {
      showNotice("error", err.message || "Unable to fetch website content.");
    } finally {
      setLoading(false);
    }
  }, [getHeaders, showNotice]);

  useEffect(() => {
    if (user?.role === "admin") {
      let cancelled = false;
      (async () => {
        if (!cancelled) await fetchOverview();
      })();
      return () => { cancelled = true; };
    }
  }, [user?.role, token, fetchOverview]);

  if (user?.role !== "admin") {
    return (
      <div className="p-8 text-center text-slate-600">
        Access Denied. Only Administrators can manage the school website.
      </div>
    );
  }

  // Upload helper (local file -> backend /admin/website/upload)
  const uploadLocalFile = async (file, rotateDeg = 0) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("rotate_deg", String(rotateDeg));
    const res = await fetch(`${API_BASE}/admin/website/upload`, {
      method: "POST",
      headers: authOnlyHeaders(),
      body: fd,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Upload failed");
    }
    return await res.json();
  };

  // ─── Post Handlers ──────────────────────────────────────────────
  const openCreatePost = (defaultSection = "gallery") => {
    setPostForm({
      ...EMPTY_POST_FORM,
      section: defaultSection === "all" ? "gallery" : defaultSection,
      position: defaultSection === "principal" ? "featured" : "grid",
    });
    setPendingFile(null);
    setPendingPreviewUrl("");
    setPendingRotateDeg(0);
    setPostSheetOpen(true);
  };

  const openEditPost = (post) => {
    setPostForm({
      id: post.id,
      title: post.title || "",
      subtitle: post.subtitle || "",
      description: post.description || "",
      badge: post.badge || "",
      event_date: post.event_date || "",
      media_url: post.media_url,
      media_type: post.media_type,
      section: post.section,
      position: post.position,
      card_size: post.card_size,
      focal_point: post.focal_point || "center",
      display_order: post.display_order || 0,
      show_in_gallery: !!post.show_in_gallery,
      is_published: !!post.is_published,
    });
    setPendingFile(null);
    setPendingPreviewUrl("");
    setPendingRotateDeg(0);
    setPostSheetOpen(true);
  };

  const handlePostFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setPendingRotateDeg(0);
    const objUrl = URL.createObjectURL(file);
    setPendingPreviewUrl(objUrl);
    const isVid = file.type.startsWith("video/");
    setPostForm((prev) => ({ ...prev, media_type: isVid ? "video" : "image" }));
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!pendingFile && !postForm.media_url) {
      showNotice("error", "Please upload a photo/video from your computer or select one from the Media Library.");
      return;
    }

    setSaving(true);
    try {
      let finalMediaUrl = postForm.media_url;
      let finalMediaType = postForm.media_type;

      if (pendingFile) {
        const uploaded = await uploadLocalFile(pendingFile, pendingRotateDeg);
        finalMediaUrl = uploaded.media_url;
        finalMediaType = uploaded.media_type;
      }

      const payload = {
        title: postForm.title || null,
        subtitle: postForm.subtitle || null,
        description: postForm.description || null,
        badge: postForm.badge || null,
        event_date: postForm.event_date || null,
        media_url: finalMediaUrl,
        media_type: finalMediaType,
        section: postForm.section,
        position: postForm.position,
        card_size: postForm.card_size,
        focal_point: postForm.focal_point,
        display_order: Number(postForm.display_order) || 0,
        show_in_gallery: postForm.show_in_gallery,
        is_published: postForm.is_published,
      };

      const url = postForm.id
        ? `${API_BASE}/admin/website/posts/${postForm.id}`
        : `${API_BASE}/admin/website/posts`;
      const method = postForm.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to save website post.");
      }

      setPostSheetOpen(false);
      showNotice("success", postForm.id ? "Website post updated!" : "New post published to website!");
      await fetchOverview();
    } catch (err) {
      showNotice("error", err.message || "Error saving post.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdatePost = async (postId, updates) => {
    try {
      const res = await fetch(`${API_BASE}/admin/website/posts/${postId}`, {
        method: "PUT",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update post.");
      const updated = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
      showNotice("success", "Post placement updated.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleRotatePost = async (postId, direction = "cw") => {
    try {
      const res = await fetch(`${API_BASE}/admin/website/posts/${postId}/rotate`, {
        method: "POST",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ direction }),
      });
      if (!res.ok) throw new Error("Could not rotate image.");
      const updated = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
      showNotice("success", "Image rotated cleanly.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Delete this post from the website? This cannot be undone.")) return;
    try {
      const res = await fetch(`${API_BASE}/admin/website/posts/${postId}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      if (!res.ok) throw new Error("Failed to delete post.");
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showNotice("success", "Post deleted from website.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const persistPostOrder = async (orderedSubset) => {
    const payloadItems = orderedSubset.map((p, idx) => ({
      id: p.id,
      display_order: idx + 1,
    }));
    // Optimistically update local state
    const orderMap = new Map(payloadItems.map((i) => [i.id, i.display_order]));
    setPosts((prev) =>
      prev
        .map((p) => (orderMap.has(p.id) ? { ...p, display_order: orderMap.get(p.id) } : p))
        .sort((a, b) => a.display_order - b.display_order || a.id - b.id)
    );
    try {
      const res = await fetch(`${API_BASE}/admin/website/posts/reorder`, {
        method: "PUT",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ items: payloadItems }),
      });
      if (!res.ok) throw new Error("Reorder failed");
      showNotice("success", "Picture arrangement saved.");
    } catch (err) {
      showNotice("error", err.message);
      fetchOverview();
    }
  };

  const filteredPosts = posts.filter((p) => {
    const matchesSection =
      sectionFilter === "all" ||
      p.section === sectionFilter ||
      (sectionFilter === "gallery" && p.show_in_gallery);
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (p.title || "").toLowerCase().includes(q) ||
      (p.subtitle || "").toLowerCase().includes(q) ||
      (p.badge || "").toLowerCase().includes(q) ||
      (p.section || "").toLowerCase().includes(q);
    return matchesSection && matchesQuery;
  });

  const movePostStep = (postId, delta) => {
    const idx = filteredPosts.findIndex((p) => p.id === postId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= filteredPosts.length) return;
    const reordered = [...filteredPosts];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    persistPostOrder(reordered);
  };

  const handleDropOnPost = (targetId) => {
    if (!draggedPostId || draggedPostId === targetId) {
      setDraggedPostId(null);
      return;
    }
    const fromIdx = filteredPosts.findIndex((p) => p.id === draggedPostId);
    const toIdx = filteredPosts.findIndex((p) => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const reordered = [...filteredPosts];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setDraggedPostId(null);
    persistPostOrder(reordered);
  };

  // ─── Settings & Principal Handlers ──────────────────────────────
  const saveSettings = async (partialUpdates, message = "Website settings saved!") => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/admin/website/settings`, {
        method: "PUT",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(partialUpdates),
      });
      if (!res.ok) throw new Error("Failed to save settings.");
      const updated = await res.json();
      setSettings({
        ...DEFAULT_SITE_SETTINGS,
        ...updated,
        sections_visible: {
          ...DEFAULT_SITE_SETTINGS.sections_visible,
          ...(updated.sections_visible || {}),
        },
      });
      showNotice("success", message);
    } catch (err) {
      showNotice("error", err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrincipalMediaUpload = async (fieldKey, file) => {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const uploaded = await uploadLocalFile(file, 0);
      await saveSettings({ [fieldKey]: uploaded.media_url }, "Principal image updated on website!");
    } catch (err) {
      showNotice("error", err.message);
    } finally {
      setUploadingField("");
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm("Restore all website posts, cards, Principal message, and texts back to the original curated defaults?")) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/admin/website/reset-defaults`, {
        method: "POST",
        headers: getHeaders(),
      });
      if (!res.ok) throw new Error("Reset failed.");
      await fetchOverview();
      showNotice("success", "Restored curated default website content.");
    } catch (err) {
      showNotice("error", err.message);
    } finally {
      setSaving(false);
    }
  };

  // ─── Cards Handlers ─────────────────────────────────────────────
  const groupCards = cards.filter((c) => c.group === activeCardGroup);
  const currentGroupMeta = CARD_GROUPS.find((g) => g.id === activeCardGroup) || CARD_GROUPS[0];

  const openCreateCard = () => {
    setCardForm({ ...EMPTY_CARD_FORM, group: activeCardGroup });
    setCardPendingFile(null);
    setCardPreviewUrl("");
    setCardSheetOpen(true);
  };

  const openEditCard = (card) => {
    setCardForm({
      id: card.id,
      group: card.group,
      title: card.title || "",
      subtitle: card.subtitle || "",
      description: card.description || "",
      badge: card.badge || "",
      meta: card.meta || "",
      icon_name: card.icon_name || "BookOpen",
      image_url: card.image_url || "",
      focal_point: card.focal_point || "top",
      display_order: card.display_order || 0,
      is_published: !!card.is_published,
    });
    setCardPendingFile(null);
    setCardPreviewUrl("");
    setCardSheetOpen(true);
  };

  const handleSaveCard = async (e) => {
    e.preventDefault();
    if (!cardForm.title.trim()) {
      showNotice("error", "Title is required.");
      return;
    }
    setSaving(true);
    try {
      let imageUrl = cardForm.image_url || null;
      if (cardPendingFile) {
        const uploaded = await uploadLocalFile(cardPendingFile, 0);
        imageUrl = uploaded.media_url;
      }

      const payload = {
        group: cardForm.group,
        title: cardForm.title.trim(),
        subtitle: cardForm.subtitle?.trim() || null,
        description: cardForm.description?.trim() || null,
        badge: cardForm.badge?.trim() || null,
        meta: cardForm.meta?.trim() || null,
        icon_name: currentGroupMeta.hasIcon ? cardForm.icon_name : null,
        image_url: imageUrl,
        focal_point: cardForm.focal_point,
        display_order: Number(cardForm.display_order) || 0,
        is_published: cardForm.is_published,
      };

      const url = cardForm.id
        ? `${API_BASE}/admin/website/cards/${cardForm.id}`
        : `${API_BASE}/admin/website/cards`;
      const method = cardForm.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to save item.");
      setCardSheetOpen(false);
      showNotice("success", cardForm.id ? "Item updated!" : "New item added to website!");
      await fetchOverview();
    } catch (err) {
      showNotice("error", err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCard = async (cardId) => {
    if (!window.confirm("Remove this item from the website?")) return;
    try {
      const res = await fetch(`${API_BASE}/admin/website/cards/${cardId}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      if (!res.ok) throw new Error("Failed to delete item.");
      setCards((prev) => prev.filter((c) => c.id !== cardId));
      showNotice("success", "Item deleted.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const toggleCardPublished = async (card) => {
    try {
      const res = await fetch(`${API_BASE}/admin/website/cards/${card.id}`, {
        method: "PUT",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ is_published: !card.is_published }),
      });
      if (!res.ok) throw new Error("Failed to toggle visibility.");
      const updated = await res.json();
      setCards((prev) => prev.map((c) => (c.id === card.id ? updated : c)));
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const moveCardStep = async (cardId, delta) => {
    const idx = groupCards.findIndex((c) => c.id === cardId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= groupCards.length) return;
    const reordered = [...groupCards];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    const items = reordered.map((c, i) => ({ id: c.id, display_order: i + 1 }));
    try {
      const res = await fetch(`${API_BASE}/admin/website/cards/reorder`, {
        method: "PUT",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ items }),
      });
      if (!res.ok) throw new Error("Failed to reorder.");
      setCards(await res.json());
      showNotice("success", "Order updated.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const sectionCount = (secId) => {
    if (secId === "all") return posts.length;
    if (secId === "gallery") return posts.filter((p) => p.section === "gallery" || p.show_in_gallery).length;
    return posts.filter((p) => p.section === secId).length;
  };

  return (
    <div className="flex flex-col gap-6 pb-12 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-[#162a45] text-[#d4a22e] flex items-center justify-center shadow-xs">
              <Globe className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Website Studio & Media CMS</h1>
              <p className="text-sm text-slate-500">
                Upload local photos & videos, arrange placements systematically, manage the Principal&apos;s Note, and control all website sections.
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-slate-700 hover:text-amber-800 text-xs font-semibold transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Preview Live Website
          </a>
          <Button
            onClick={() => openCreatePost(sectionFilter)}
            className="bg-[#162a45] hover:bg-[#1e3554] text-white gap-1.5"
          >
            <Plus className="h-4 w-4 text-[#d4a22e]" /> Create New Post
          </Button>
        </div>
      </div>

      {/* Status Toast */}
      {notice.text && (
        <div
          className={`flex items-center justify-between gap-2 p-3.5 rounded-xl border text-sm font-medium ${
            notice.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "error" ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
          <button onClick={() => setNotice({ type: "", text: "" })} className="text-xs opacity-60 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {/* Primary Studio Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "posts", label: "Media Posts & Arrangement", icon: LayoutGrid, count: posts.length },
          { id: "principal", label: "Principal's Desk & Note", icon: UserCheck },
          { id: "cards", label: "Staff, Pillars, Events & Reviews", icon: Layers, count: cards.length },
          { id: "settings", label: "Texts, Visibility & Contact", icon: SlidersHorizontal },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === tab.id
                ? "bg-[#162a45] text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <tab.icon className={`h-4 w-4 ${activeTab === tab.id ? "text-[#d4a22e]" : "text-slate-400"}`} />
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                  activeTab === tab.id ? "bg-white/15 text-[#d4a22e]" : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500 animate-pulse">Loading Website Studio...</div>
      ) : (
        <>
          {/* ═══════════════ TAB 1: MEDIA POSTS & ARRANGEMENT ═══════════════ */}
          {activeTab === "posts" && (
            <div className="space-y-5">
              {/* Filter Bar */}
              <Card className="border-slate-200/80 shadow-xs">
                <CardContent className="p-4 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search posts by title, badge, or section..."
                        className="pl-9"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() =>
                          setLibraryModal({
                            open: true,
                            filterSource: "all",
                            onSelect: (item) => {
                              setPostForm({
                                ...EMPTY_POST_FORM,
                                section: sectionFilter === "all" ? "gallery" : sectionFilter,
                                media_url: item.media_url,
                                media_type: item.media_type,
                              });
                              setPendingFile(null);
                              setPendingPreviewUrl("");
                              setLibraryModal({ open: false, onSelect: null, filterSource: "all" });
                              setPostSheetOpen(true);
                            },
                          })
                        }
                      >
                        <FolderOpen className="h-4 w-4 text-amber-600" />
                        Pick from Backend Media Folder ({mediaLibrary.length})
                      </Button>
                    </div>
                  </div>

                  {/* Section Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => setSectionFilter("all")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        sectionFilter === "all"
                          ? "bg-amber-500 text-slate-950"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      All Sections ({sectionCount("all")})
                    </button>
                    {WEBSITE_SECTIONS.map((sec) => (
                      <button
                        key={sec.id}
                        onClick={() => setSectionFilter(sec.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          sectionFilter === sec.id
                            ? "bg-amber-500 text-slate-950"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {sec.label} ({sectionCount(sec.id)})
                      </button>
                    ))}
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                    <GripVertical className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      <strong>Systematic Arrangement:</strong> Drag cards to reorder (or use ↑ / ↓), choose exact{" "}
                      <strong>Place</strong>, <strong>Position</strong> (Featured / Top / Grid / Side / Reel),{" "}
                      <strong>Span Size</strong>, and <strong>Focal Point</strong>. Rotate sideways photos in 1 click.
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Posts Grid */}
              {filteredPosts.length === 0 ? (
                <Card className="border-dashed border-2 border-slate-200 bg-white">
                  <CardContent className="py-12 text-center space-y-3">
                    <ImageIcon className="h-10 w-10 text-slate-300 mx-auto" />
                    <h3 className="font-semibold text-slate-700">No media posts in this view</h3>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                      Upload photos or videos from your local machine and assign them to any section of your website.
                    </p>
                    <Button onClick={() => openCreatePost(sectionFilter)} className="bg-[#162a45] text-white gap-1.5">
                      <Plus className="h-4 w-4 text-[#d4a22e]" /> Create First Post Here
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredPosts.map((post, idx) => (
                    <div
                      key={post.id}
                      draggable
                      onDragStart={() => setDraggedPostId(post.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOnPost(post.id)}
                      className={`group rounded-2xl border bg-white overflow-hidden shadow-xs transition-all ${
                        draggedPostId === post.id
                          ? "opacity-50 scale-[0.98] border-amber-400"
                          : post.is_published
                          ? "border-slate-200/90 hover:border-amber-300 hover:shadow-md"
                          : "border-slate-200 bg-slate-50/70 opacity-75"
                      }`}
                    >
                      {/* Media Preview */}
                      <div className="relative h-52 bg-slate-900 overflow-hidden">
                        {post.media_type === "video" ? (
                          <video
                            src={resolveMediaUrl(post.media_url)}
                            className="w-full h-full object-cover"
                            controls
                            preload="metadata"
                          />
                        ) : (
                          <img
                            src={resolveMediaUrl(post.media_url)}
                            alt={post.title || "Website media"}
                            className={`w-full h-full object-cover ${getFocalClass(post.focal_point)}`}
                          />
                        )}

                        {/* Top Floating Badges */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                          <div className="flex items-center gap-1.5 pointer-events-auto">
                            <span
                              title="Drag to reorder"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-950/75 text-white text-xs font-bold backdrop-blur-xs cursor-grab active:cursor-grabbing"
                            >
                              <GripVertical className="h-3.5 w-3.5 text-[#d4a22e]" />
                              #{idx + 1}
                            </span>
                            <span className="px-2 py-1 rounded-md bg-white/90 text-slate-900 text-[11px] font-bold uppercase tracking-wide shadow-xs">
                              {post.media_type === "video" ? "Video" : "Photo"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 pointer-events-auto">
                            {post.media_type === "image" && (
                              <button
                                onClick={() => handleRotatePost(post.id, "cw")}
                                title="Rotate 90° clockwise"
                                className="p-1.5 rounded-md bg-slate-950/75 text-white hover:bg-[#d4a22e] hover:text-slate-950 transition-colors"
                              >
                                <RotateCw className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => handleQuickUpdatePost(post.id, { is_published: !post.is_published })}
                              title={post.is_published ? "Hide from website" : "Publish to website"}
                              className={`p-1.5 rounded-md transition-colors ${
                                post.is_published
                                  ? "bg-emerald-600/90 text-white hover:bg-emerald-700"
                                  : "bg-slate-700/90 text-slate-200 hover:bg-slate-600"
                              }`}
                            >
                              {post.is_published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>

                        {post.badge && (
                          <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#162a45]/90 text-[#d4a22e] text-[11px] font-semibold border border-[#d4a22e]/30">
                            {post.badge}
                          </span>
                        )}
                      </div>

                      {/* Details & Systematic Controls */}
                      <div className="p-4 space-y-3">
                        <div className="min-h-[42px]">
                          {post.title ? (
                            <h3 className="font-bold text-slate-900 text-sm line-clamp-1">{post.title}</h3>
                          ) : (
                            <span className="text-xs italic text-slate-400">Photo-only post (no title)</span>
                          )}
                          {post.subtitle && (
                            <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{post.subtitle}</p>
                          )}
                        </div>

                        {/* Quick Placement Grid */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Place (Section)</label>
                            <select
                              value={post.section}
                              onChange={(e) => handleQuickUpdatePost(post.id, { section: e.target.value })}
                              className="w-full h-8 px-2 rounded-md border border-slate-200 bg-slate-50 text-slate-800 text-xs font-medium"
                            >
                              {WEBSITE_SECTIONS.map((s) => (
                                <option key={s.id} value={s.id}>{s.label}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Position</label>
                            <select
                              value={post.position}
                              onChange={(e) => handleQuickUpdatePost(post.id, { position: e.target.value })}
                              className="w-full h-8 px-2 rounded-md border border-slate-200 bg-slate-50 text-slate-800 text-xs font-medium"
                            >
                              {POST_POSITIONS.map((pos) => (
                                <option key={pos.id} value={pos.id}>{pos.label}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Card Size</label>
                            <select
                              value={post.card_size}
                              onChange={(e) => handleQuickUpdatePost(post.id, { card_size: e.target.value })}
                              className="w-full h-8 px-2 rounded-md border border-slate-200 bg-slate-50 text-slate-800 text-xs font-medium"
                            >
                              {CARD_SIZES.map((sz) => (
                                <option key={sz.id} value={sz.id}>{sz.label}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Framing</label>
                            <select
                              value={post.focal_point || "center"}
                              onChange={(e) => handleQuickUpdatePost(post.id, { focal_point: e.target.value })}
                              className="w-full h-8 px-2 rounded-md border border-slate-200 bg-slate-50 text-slate-800 text-xs font-medium"
                            >
                              {FOCAL_POINTS.map((fp) => (
                                <option key={fp.id} value={fp.id}>{fp.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Footer Action Row */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => movePostStep(post.id, -1)}
                              disabled={idx === 0}
                              className="h-7 w-7 p-0"
                              title="Move earlier"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => movePostStep(post.id, 1)}
                              disabled={idx === filteredPosts.length - 1}
                              className="h-7 w-7 p-0"
                              title="Move later"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                            <button
                              type="button"
                              onClick={() => handleQuickUpdatePost(post.id, { show_in_gallery: !post.show_in_gallery })}
                              className={`ml-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                                post.show_in_gallery
                                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                                  : "bg-slate-100 text-slate-500 border border-slate-200"
                              }`}
                              title="Toggle visibility inside main Campus Gallery"
                            >
                              {post.show_in_gallery ? "In Gallery" : "Section Only"}
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditPost(post)}
                              className="h-7 px-2 text-slate-600 hover:text-blue-600 gap-1 text-xs"
                            >
                              <Edit className="h-3.5 w-3.5" /> Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeletePost(post.id)}
                              className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600"
                              title="Delete post"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ═══════════════ TAB 2: PRINCIPAL'S DESK & NOTE ═══════════════ */}
          {activeTab === "principal" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Portrait + Handwritten Note */}
              <div className="lg:col-span-5 space-y-6">
                <Card className="border-slate-200 shadow-xs">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-amber-600" /> Principal Portrait Photo
                    </CardTitle>
                    <CardDescription>Displayed prominently in the From the Principal&apos;s Desk section.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="aspect-[3/4] max-h-[380px] mx-auto rounded-2xl overflow-hidden bg-slate-900 border-2 border-[#d4a22e]/40 shadow-md">
                      {settings.principal_image_url ? (
                        <img
                          src={resolveMediaUrl(settings.principal_image_url)}
                          alt="Principal Portrait"
                          className={`w-full h-full object-cover ${getFocalClass(settings.principal_image_focal || "portrait")}`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                          No portrait selected
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Portrait Framing</label>
                        <select
                          value={settings.principal_image_focal || "portrait"}
                          onChange={(e) => setSettings({ ...settings, principal_image_focal: e.target.value })}
                          className="w-full h-9 px-2.5 rounded-md border border-slate-200 text-sm bg-white"
                        >
                          {FOCAL_POINTS.map((fp) => (
                            <option key={fp.id} value={fp.id}>{fp.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-end">
                        <label className="w-full cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePrincipalMediaUpload("principal_image_url", e.target.files?.[0])}
                          />
                          <span className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#162a45] hover:bg-[#1e3554] text-white text-xs font-semibold px-3">
                            <Upload className="h-3.5 w-3.5 text-[#d4a22e]" />
                            {uploadingField === "principal_image_url" ? "Uploading..." : "Upload New Photo"}
                          </span>
                        </label>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full gap-1.5"
                      onClick={() =>
                        setLibraryModal({
                          open: true,
                          filterSource: "all",
                          onSelect: (item) => {
                            if (item.media_type !== "image") return;
                            setSettings((prev) => ({ ...prev, principal_image_url: item.media_url }));
                            setLibraryModal({ open: false, onSelect: null, filterSource: "all" });
                          },
                        })
                      }
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-amber-600" /> Choose Portrait from Media Folder
                    </Button>
                  </CardContent>
                </Card>

                {/* Handwritten Note Scan */}
                <Card className="border-slate-200 shadow-xs">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileText className="h-4 w-4 text-amber-600" /> Original Handwritten Principal Note
                    </CardTitle>
                    <CardDescription>
                      Visitors can view the authentic handwritten note alongside the extracted message.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {settings.principal_note_url ? (
                      <div className="aspect-[3/4] max-h-[260px] mx-auto rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                        <img
                          src={resolveMediaUrl(settings.principal_note_url)}
                          alt="Original Principal Handwritten Note"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="py-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                        No handwritten note image attached.
                      </div>
                    )}

                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!settings.show_principal_note}
                        onChange={(e) => setSettings({ ...settings, show_principal_note: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      Show &quot;View Original Handwritten Note&quot; card on website
                    </label>

                    <div className="flex flex-wrap gap-2">
                      <label className="flex-1 cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handlePrincipalMediaUpload("principal_note_url", e.target.files?.[0])}
                        />
                        <span className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3">
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingField === "principal_note_url" ? "Uploading..." : "Upload Note Image"}
                        </span>
                      </label>
                      {settings.principal_note_url && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSettings({ ...settings, principal_note_url: "" })}
                          className="text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Extracted Principal Message & Details */}
              <div className="lg:col-span-7">
                <Card className="border-slate-200 shadow-xs">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-lg">Extracted Principal&apos;s Message &amp; Signature</CardTitle>
                        <CardDescription>
                          Pre-populated from the Principal&apos;s handwritten letter. Edit any text or toggle section visibility.
                        </CardDescription>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold bg-slate-100 px-3 py-1.5 rounded-lg cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.sections_visible?.principal !== false}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              sections_visible: { ...settings.sections_visible, principal: e.target.checked },
                            })
                          }
                        />
                        Section Visible
                      </label>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Eyebrow Label</label>
                        <Input
                          value={settings.principal_eyebrow || ""}
                          onChange={(e) => setSettings({ ...settings, principal_eyebrow: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Section Heading</label>
                        <Input
                          value={settings.principal_heading || ""}
                          onChange={(e) => setSettings({ ...settings, principal_heading: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Principal Name / Sign-off</label>
                        <Input
                          value={settings.principal_name || ""}
                          onChange={(e) => setSettings({ ...settings, principal_name: e.target.value })}
                          placeholder="e.g. Principal / Dr. Name"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Designation</label>
                        <Input
                          value={settings.principal_designation || ""}
                          onChange={(e) => setSettings({ ...settings, principal_designation: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Highlighted Quote Callout</label>
                      <textarea
                        rows={2}
                        value={settings.principal_quote || ""}
                        onChange={(e) => setSettings({ ...settings, principal_quote: e.target.value })}
                        className="w-full rounded-md border border-slate-300/60 p-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Full Message Body (separate paragraphs with a blank line)
                      </label>
                      <textarea
                        rows={11}
                        value={settings.principal_message || ""}
                        onChange={(e) => setSettings({ ...settings, principal_message: e.target.value })}
                        className="w-full rounded-md border border-slate-300/60 p-3 text-sm leading-relaxed focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <Button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          saveSettings(
                            {
                              principal_eyebrow: settings.principal_eyebrow,
                              principal_heading: settings.principal_heading,
                              principal_name: settings.principal_name,
                              principal_designation: settings.principal_designation,
                              principal_quote: settings.principal_quote,
                              principal_message: settings.principal_message,
                              principal_image_url: settings.principal_image_url,
                              principal_image_focal: settings.principal_image_focal,
                              principal_note_url: settings.principal_note_url,
                              show_principal_note: settings.show_principal_note,
                              sections_visible: settings.sections_visible,
                            },
                            "Principal's Desk updated on website!"
                          )
                        }
                        className="bg-[#162a45] hover:bg-[#1e3554] text-white"
                      >
                        {saving ? "Saving..." : "Save Principal's Desk"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* ═══════════════ TAB 3: CARDS (STAFF, PILLARS, EVENTS, REVIEWS, ALUMNI) ═══════════════ */}
          {activeTab === "cards" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-wrap gap-1.5">
                  {CARD_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => setActiveCardGroup(g.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        activeCardGroup === g.id
                          ? "bg-[#162a45] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {g.label} ({cards.filter((c) => c.group === g.id).length})
                    </button>
                  ))}
                </div>
                <Button onClick={openCreateCard} size="sm" className="bg-[#162a45] text-white gap-1.5">
                  <Plus className="h-4 w-4 text-[#d4a22e]" /> Add {currentGroupMeta.label} Item
                </Button>
              </div>

              {groupCards.length === 0 ? (
                <Card className="border-dashed border-2 border-slate-200">
                  <CardContent className="py-12 text-center space-y-2">
                    <p className="text-sm text-slate-500">No items in {currentGroupMeta.label}.</p>
                    <Button onClick={openCreateCard} size="sm">Add First Item</Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {groupCards.map((card, idx) => (
                    <Card
                      key={card.id}
                      className={`overflow-hidden border transition-all ${
                        card.is_published ? "border-slate-200 bg-white" : "border-slate-200 bg-slate-50 opacity-70"
                      }`}
                    >
                      {card.image_url && (
                        <div className="h-44 bg-slate-900 overflow-hidden relative">
                          <img
                            src={resolveMediaUrl(card.image_url)}
                            alt={card.title}
                            className={`w-full h-full object-cover ${getFocalClass(card.focal_point)}`}
                          />
                          {card.badge && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#162a45]/90 text-[#d4a22e] text-[11px] font-semibold">
                              {card.badge}
                            </span>
                          )}
                        </div>
                      )}
                      <CardContent className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            {!card.image_url && card.badge && (
                              <Badge className="mb-1 bg-amber-100 text-amber-800 border-0">{card.badge}</Badge>
                            )}
                            <h3 className="font-bold text-slate-900 text-sm">{card.title}</h3>
                            {card.subtitle && <p className="text-xs text-amber-700 font-medium">{card.subtitle}</p>}
                          </div>
                          <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                        </div>
                        {card.description && (
                          <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{card.description}</p>
                        )}
                        {card.meta && (
                          <p className="text-[11px] text-slate-400 font-medium">Meta: {card.meta}</p>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={idx === 0}
                              onClick={() => moveCardStep(card.id, -1)}
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={idx === groupCards.length - 1}
                              onClick={() => moveCardStep(card.id, 1)}
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              onClick={() => toggleCardPublished(card)}
                              title={card.is_published ? "Hide" : "Show"}
                            >
                              {card.is_published ? <Eye className="h-3.5 w-3.5 text-emerald-600" /> : <EyeOff className="h-3.5 w-3.5 text-slate-400" />}
                            </Button>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEditCard(card)} className="h-7 px-2 text-xs gap-1">
                              <Edit className="h-3.5 w-3.5" /> Edit
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteCard(card.id)} className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ═══════════════ TAB 4: TEXTS, VISIBILITY & CONTACT ═══════════════ */}
          {activeTab === "settings" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Section Visibility */}
              <Card className="border-slate-200 shadow-xs">
                <CardHeader>
                  <CardTitle className="text-base">Website Section Visibility</CardTitle>
                  <CardDescription>Toggle any section on or off across the public homepage.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SECTION_VISIBILITY_LABELS.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer hover:bg-slate-100/80"
                    >
                      <span className="text-xs font-semibold text-slate-700">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={settings.sections_visible?.[item.key] !== false}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            sections_visible: {
                              ...settings.sections_visible,
                              [item.key]: e.target.checked,
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </CardContent>
              </Card>

              {/* Hero & Stats */}
              <Card className="border-slate-200 shadow-xs">
                <CardHeader>
                  <CardTitle className="text-base">Hero Banner &amp; Counters</CardTitle>
                  <CardDescription>Customize the opening headline and key milestones.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Top Badge</label>
                    <Input value={settings.hero_badge || ""} onChange={(e) => setSettings({ ...settings, hero_badge: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Headline Prefix</label>
                      <Input value={settings.hero_title || ""} onChange={(e) => setSettings({ ...settings, hero_title: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Gold Accent Phrase</label>
                      <Input value={settings.hero_highlight || ""} onChange={(e) => setSettings({ ...settings, hero_highlight: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Subtitle</label>
                    <textarea
                      rows={2}
                      value={settings.hero_subtitle || ""}
                      onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
                      className="w-full rounded-md border border-slate-300/60 p-2.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                        <Input
                          type="number"
                          value={settings[`hero_stat_${n}_value`] ?? 0}
                          onChange={(e) => setSettings({ ...settings, [`hero_stat_${n}_value`]: Number(e.target.value) })}
                          className="h-8 text-xs font-bold"
                        />
                        <Input
                          value={settings[`hero_stat_${n}_label`] || ""}
                          onChange={(e) => setSettings({ ...settings, [`hero_stat_${n}_label`]: e.target.value })}
                          className="h-7 text-[11px]"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* About & Section Headings */}
              <Card className="border-slate-200 shadow-xs">
                <CardHeader>
                  <CardTitle className="text-base">About Us &amp; Section Headings</CardTitle>
                  <CardDescription>Control section titles and introductory descriptions.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">About Heading</label>
                    <Input value={settings.about_heading || ""} onChange={(e) => setSettings({ ...settings, about_heading: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">About Paragraph 1</label>
                    <textarea rows={2} value={settings.about_para_1 || ""} onChange={(e) => setSettings({ ...settings, about_para_1: e.target.value })} className="w-full rounded-md border border-slate-300/60 p-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">About Paragraph 2</label>
                    <textarea rows={2} value={settings.about_para_2 || ""} onChange={(e) => setSettings({ ...settings, about_para_2: e.target.value })} className="w-full rounded-md border border-slate-300/60 p-2 text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Culture Section Heading</label>
                      <Input value={settings.culture_heading || ""} onChange={(e) => setSettings({ ...settings, culture_heading: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Staff Section Heading</label>
                      <Input value={settings.staff_heading || ""} onChange={(e) => setSettings({ ...settings, staff_heading: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Academics Heading</label>
                      <Input value={settings.academics_heading || ""} onChange={(e) => setSettings({ ...settings, academics_heading: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Gallery Heading</label>
                      <Input value={settings.gallery_heading || ""} onChange={(e) => setSettings({ ...settings, gallery_heading: e.target.value })} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Contact & Reset */}
              <Card className="border-slate-200 shadow-xs">
                <CardHeader>
                  <CardTitle className="text-base">Contact Information &amp; School Details</CardTitle>
                  <CardDescription>Displayed in the Contact section, Admissions WhatsApp link, and Footer.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">School Name</label>
                      <Input value={settings.school_name || ""} onChange={(e) => setSettings({ ...settings, school_name: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">RTPS Code</label>
                      <Input value={settings.rtps_code || ""} onChange={(e) => setSettings({ ...settings, rtps_code: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Branch 1 Address (Primary)</label>
                    <Input value={settings.school_address || ""} onChange={(e) => setSettings({ ...settings, school_address: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Branch 2 Address</label>
                    <Input value={settings.branch_2_address || ""} onChange={(e) => setSettings({ ...settings, branch_2_address: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Email</label>
                      <Input value={settings.contact_email || ""} onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Instagram Handle</label>
                      <Input value={settings.instagram_handle || ""} onChange={(e) => setSettings({ ...settings, instagram_handle: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Instagram URL</label>
                      <Input value={settings.instagram_url || ""} onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Phone 1</label>
                      <Input value={settings.phone_1 || ""} onChange={(e) => setSettings({ ...settings, phone_1: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Phone 2</label>
                      <Input value={settings.phone_2 || ""} onChange={(e) => setSettings({ ...settings, phone_2: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Phone 3</label>
                      <Input value={settings.phone_3 || ""} onChange={(e) => setSettings({ ...settings, phone_3: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp Digits</label>
                      <Input value={settings.whatsapp_number || ""} onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Working Days</label>
                      <Input value={settings.working_days || ""} onChange={(e) => setSettings({ ...settings, working_days: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Hours</label>
                      <Input value={settings.working_hours || ""} onChange={(e) => setSettings({ ...settings, working_hours: e.target.value })} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleResetDefaults}
                      disabled={saving}
                      className="text-rose-600 border-rose-200 hover:bg-rose-50 gap-1.5"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Restore Default Content
                    </Button>
                    <Button
                      type="button"
                      disabled={saving}
                      onClick={() => saveSettings(settings, "All website settings & visibility saved!")}
                      className="bg-[#162a45] hover:bg-[#1e3554] text-white"
                    >
                      {saving ? "Saving..." : "Save All Settings"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}

      {/* ═══════════════ CREATE / EDIT POST SHEET ═══════════════ */}
      <Sheet open={postSheetOpen} onOpenChange={setPostSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto max-h-screen">
          <SheetHeader className="pb-4 border-b">
            <SheetTitle>{postForm.id ? "Edit Website Post" : "Create New Website Post"}</SheetTitle>
            <SheetDescription>
              Upload a photo or video from your local machine, choose its exact place &amp; position, and optionally add text.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSavePost} className="space-y-5 pt-5 pb-8">
            {/* Media Picker */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Media (Photo or Video) *
              </label>

              {(pendingPreviewUrl || postForm.media_url) && (
                <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-200 h-48">
                  {postForm.media_type === "video" ? (
                    <video
                      src={pendingPreviewUrl || resolveMediaUrl(postForm.media_url)}
                      controls
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={pendingPreviewUrl || resolveMediaUrl(postForm.media_url)}
                      alt="Preview"
                      style={pendingFile ? { transform: `rotate(${pendingRotateDeg}deg)` } : undefined}
                      className={`w-full h-full object-contain transition-transform`}
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handlePostFileChange}
                    className="hidden"
                  />
                  <div className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg bg-[#162a45] hover:bg-[#1e3554] text-white text-xs font-semibold transition-colors">
                    <Upload className="h-4 w-4 text-[#d4a22e]" />
                    {pendingFile ? "Change Local File" : "Upload from Computer"}
                  </div>
                </label>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setLibraryModal({
                      open: true,
                      filterSource: "all",
                      onSelect: (item) => {
                        setPendingFile(null);
                        setPendingPreviewUrl("");
                        setPostForm((prev) => ({
                          ...prev,
                          media_url: item.media_url,
                          media_type: item.media_type,
                        }));
                        setLibraryModal({ open: false, onSelect: null, filterSource: "all" });
                      },
                    })
                  }
                  className="h-10 gap-1.5 text-xs"
                >
                  <FolderOpen className="h-4 w-4 text-amber-600" />
                  Pick from Media Folder
                </Button>
              </div>

              {pendingFile && postForm.media_type === "image" && (
                <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 text-xs">
                  <span className="text-slate-600 truncate max-w-[200px]">{pendingFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setPendingRotateDeg((d) => (d + 90) % 360)}
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <RotateCw className="h-3.5 w-3.5" /> Rotate ({pendingRotateDeg}°)
                  </button>
                </div>
              )}
            </div>

            {/* Place & Position */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Place &amp; Position on Website
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Website Section (Place) *</label>
                  <select
                    value={postForm.section}
                    onChange={(e) => setPostForm({ ...postForm, section: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-sm"
                  >
                    {WEBSITE_SECTIONS.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Position in Section *</label>
                  <select
                    value={postForm.position}
                    onChange={(e) => setPostForm({ ...postForm, position: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-sm"
                  >
                    {POST_POSITIONS.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Card Size / Span</label>
                  <select
                    value={postForm.card_size}
                    onChange={(e) => setPostForm({ ...postForm, card_size: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-sm"
                  >
                    {CARD_SIZES.map((sz) => (
                      <option key={sz.id} value={sz.id}>{sz.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Image Focal Framing</label>
                  <select
                    value={postForm.focal_point}
                    onChange={(e) => setPostForm({ ...postForm, focal_point: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-sm"
                  >
                    {FOCAL_POINTS.map((fp) => (
                      <option key={fp.id} value={fp.id}>{fp.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postForm.show_in_gallery}
                    onChange={(e) => setPostForm({ ...postForm, show_in_gallery: e.target.checked })}
                  />
                  Also feature in Campus Gallery
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postForm.is_published}
                    onChange={(e) => setPostForm({ ...postForm, is_published: e.target.checked })}
                  />
                  Publish immediately
                </label>
              </div>
            </div>

            {/* Optional Text Fields */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  3. Optional Texts
                </label>
                <span className="text-[11px] text-slate-400">Leave blank for photo-only card</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Title (Optional)</label>
                  <Input
                    value={postForm.title}
                    onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                    placeholder="e.g. Science Exhibition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Badge / Tag (Optional)</label>
                  <Input
                    value={postForm.badge}
                    onChange={(e) => setPostForm({ ...postForm, badge: e.target.value })}
                    placeholder="e.g. Academics, Culture"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Subtitle / Caption (Optional)</label>
                <Input
                  value={postForm.subtitle}
                  onChange={(e) => setPostForm({ ...postForm, subtitle: e.target.value })}
                  placeholder="Short inspiring caption..."
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Story / Description (Optional)</label>
                <textarea
                  rows={3}
                  value={postForm.description}
                  onChange={(e) => setPostForm({ ...postForm, description: e.target.value })}
                  placeholder="Detailed note shown inside gallery lightbox..."
                  className="w-full rounded-md border border-slate-300/60 p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setPostSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#162a45] hover:bg-[#1e3554] text-white">
                {saving ? "Saving..." : postForm.id ? "Save Changes" : "Publish Post"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* ═══════════════ CREATE / EDIT CARD SHEET ═══════════════ */}
      <Sheet open={cardSheetOpen} onOpenChange={setCardSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto max-h-screen">
          <SheetHeader className="pb-4 border-b">
            <SheetTitle>{cardForm.id ? `Edit ${currentGroupMeta.label}` : `Add ${currentGroupMeta.label}`}</SheetTitle>
            <SheetDescription>Full control to create, edit, or reorder website content blocks.</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSaveCard} className="space-y-4 pt-5 pb-8">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activeCardGroup === "testimonial" || activeCardGroup === "alumni" || activeCardGroup === "staff_member"
                  ? "Name / Title *"
                  : "Title *"}
              </label>
              <Input
                required
                value={cardForm.title}
                onChange={(e) => setCardForm({ ...cardForm, title: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activeCardGroup === "event"
                  ? "Date (e.g. Dec 20)"
                  : activeCardGroup === "testimonial"
                  ? "Parent Info (e.g. Parent, Class VIII)"
                  : activeCardGroup === "alumni"
                  ? "Profession / Achievement"
                  : "Subtitle / Role"}
              </label>
              <Input
                value={cardForm.subtitle}
                onChange={(e) => setCardForm({ ...cardForm, subtitle: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {activeCardGroup === "admission_step" ? "Step Number (01)" : "Badge / Tag"}
                </label>
                <Input
                  value={cardForm.badge}
                  onChange={(e) => setCardForm({ ...cardForm, badge: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {activeCardGroup === "event"
                    ? "Year (2026)"
                    : activeCardGroup === "testimonial"
                    ? "Rating (1-5)"
                    : "Meta / Extra"}
                </label>
                <Input
                  value={cardForm.meta}
                  onChange={(e) => setCardForm({ ...cardForm, meta: e.target.value })}
                />
              </div>
            </div>

            {currentGroupMeta.hasIcon && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Icon</label>
                <select
                  value={cardForm.icon_name || "BookOpen"}
                  onChange={(e) => setCardForm({ ...cardForm, icon_name: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-sm"
                >
                  {ICON_CHOICES.map((ic) => (
                    <option key={ic} value={ic}>{ic}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Quote</label>
              <textarea
                rows={4}
                value={cardForm.description}
                onChange={(e) => setCardForm({ ...cardForm, description: e.target.value })}
                className="w-full rounded-md border border-slate-300/60 p-2.5 text-sm"
              />
            </div>

            {currentGroupMeta.hasImage && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700">Photo (Optional)</label>
                {(cardPreviewUrl || cardForm.image_url) && (
                  <div className="h-36 rounded-xl overflow-hidden bg-slate-900">
                    <img
                      src={cardPreviewUrl || resolveMediaUrl(cardForm.image_url)}
                      alt="Preview"
                      className={`w-full h-full object-cover ${getFocalClass(cardForm.focal_point)}`}
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <label className="flex-1 cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setCardPendingFile(f);
                          setCardPreviewUrl(URL.createObjectURL(f));
                        }
                      }}
                    />
                    <span className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#162a45] text-white text-xs font-semibold px-3">
                      <Upload className="h-3.5 w-3.5 text-[#d4a22e]" /> Upload Photo
                    </span>
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setLibraryModal({
                        open: true,
                        filterSource: "all",
                        onSelect: (item) => {
                          if (item.media_type !== "image") return;
                          setCardPendingFile(null);
                          setCardPreviewUrl("");
                          setCardForm((prev) => ({ ...prev, image_url: item.media_url }));
                          setLibraryModal({ open: false, onSelect: null, filterSource: "all" });
                        },
                      })
                    }
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <select
                  value={cardForm.focal_point}
                  onChange={(e) => setCardForm({ ...cardForm, focal_point: e.target.value })}
                  className="w-full h-8 px-2 rounded-md border border-slate-200 bg-white text-xs"
                >
                  {FOCAL_POINTS.map((fp) => (
                    <option key={fp.id} value={fp.id}>Framing: {fp.label}</option>
                  ))}
                </select>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={cardForm.is_published}
                onChange={(e) => setCardForm({ ...cardForm, is_published: e.target.checked })}
              />
              Visible on Website
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setCardSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#162a45] text-white">
                {saving ? "Saving..." : "Save Item"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* ═══════════════ BACKEND MEDIA LIBRARY MODAL ═══════════════ */}
      {libraryModal.open && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900">Backend Media Folder &amp; Curated Library</h3>
                <p className="text-xs text-slate-500">Pick any existing photo or video from the backend/media folder.</p>
              </div>
              <div className="flex items-center gap-2">
                {["all", "curated", "uploads", "library"].map((src) => (
                  <button
                    key={src}
                    onClick={() => setLibraryModal((m) => ({ ...m, filterSource: src }))}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize ${
                      libraryModal.filterSource === src
                        ? "bg-[#162a45] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {src}
                  </button>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLibraryModal({ open: false, onSelect: null, filterSource: "all" })}
                >
                  Close
                </Button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {mediaLibrary
                .filter((m) => libraryModal.filterSource === "all" || m.source === libraryModal.filterSource)
                .map((item) => (
                  <button
                    key={item.media_url}
                    type="button"
                    onClick={() => libraryModal.onSelect?.(item)}
                    className="group text-left rounded-xl border border-slate-200 overflow-hidden hover:border-amber-400 hover:shadow-md transition-all bg-slate-50"
                  >
                    <div className="h-32 bg-slate-900 relative overflow-hidden">
                      {item.media_type === "video" ? (
                        <div className="w-full h-full flex flex-col items-center justify-center text-white gap-1">
                          <Film className="h-7 w-7 text-[#d4a22e]" />
                          <span className="text-[10px] uppercase tracking-wider">Video</span>
                        </div>
                      ) : (
                        <img
                          src={resolveMediaUrl(item.media_url)}
                          alt={item.filename}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      )}
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] capitalize">
                        {item.source}
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="text-[11px] font-semibold text-slate-800 truncate" title={item.filename}>
                        {item.filename}
                      </p>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WebsiteManager;
