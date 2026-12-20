export const API_BASE = import.meta.env.VITE_API_URL || "https://school-erp-7xl9.onrender.com";

export const resolveMediaUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
};

export const WEBSITE_SECTIONS = [
  { id: "hero", label: "Hero Spotlight", desc: "Top banner highlights at the very entrance of the website" },
  { id: "principal", label: "Principal's Desk", desc: "Principal portrait, handwritten note, and leadership message" },
  { id: "about", label: "About Us", desc: "School heritage, values, and daily campus culture" },
  { id: "academics", label: "Academics & Labs", desc: "Classroom learning, science practicals, and academic rigor" },
  { id: "culture", label: "Culture & Celebrations", desc: "Annual Function, stage performances, and traditional festivals" },
  { id: "staff", label: "Staff & Teachers", desc: "Faculty spotlights, classroom mentorship, and teacher teamwork" },
  { id: "beyond", label: "Beyond Classroom & Tours", desc: "Summer camps, art & craft, educational tours, and excursion videos" },
  { id: "gallery", label: "Main Gallery", desc: "Dedicated visual stories shown directly in the Campus Gallery" },
];

export const POST_POSITIONS = [
  { id: "featured", label: "Featured Spotlight", desc: "Primary large hero/lead frame in this section" },
  { id: "top", label: "Top Showcase", desc: "Secondary prominent card near the top of the section" },
  { id: "grid", label: "Balanced Grid", desc: "Systematic photo/video grid within the section" },
  { id: "side", label: "Side Panel", desc: "Paired beside editorial text or callouts" },
  { id: "carousel", label: "Story Reel / Videos", desc: "Featured strip or video stories showcase" },
];

export const CARD_SIZES = [
  { id: "standard", label: "Standard (1x1)" },
  { id: "wide", label: "Wide Banner (2 Cols)" },
  { id: "tall", label: "Tall Portrait" },
];

export const FOCAL_POINTS = [
  { id: "top", label: "Top (Faces Safe)", cls: "object-top" },
  { id: "center", label: "Center", cls: "object-center" },
  { id: "portrait", label: "Lower-Center (Seated Portrait)", cls: "object-[50%_62%]" },
  { id: "bottom", label: "Bottom", cls: "object-bottom" },
  { id: "left", label: "Left", cls: "object-left" },
  { id: "right", label: "Right", cls: "object-right" },
];

export const getFocalClass = (focal) => {
  const found = FOCAL_POINTS.find((f) => f.id === focal);
  return found ? found.cls : "object-center";
};

export const CARD_GROUPS = [
  { id: "staff_member", label: "Staff & Teachers", hasImage: true, hasIcon: false },
  { id: "academic_pillar", label: "Academic Pillars", hasImage: false, hasIcon: true },
  { id: "activity", label: "Beyond Classroom", hasImage: false, hasIcon: true },
  { id: "event", label: "Events", hasImage: true, hasIcon: false },
  { id: "testimonial", label: "Testimonials", hasImage: false, hasIcon: false },
  { id: "alumni", label: "Alumni", hasImage: true, hasIcon: false },
  { id: "admission_step", label: "Admission Steps", hasImage: false, hasIcon: false },
];

export const ICON_CHOICES = [
  "BookOpen", "Heart", "Target", "Monitor", "Flag", "Users",
  "Trophy", "FlaskConical", "Book", "Leaf", "Award", "Sparkles", "Star", "GraduationCap"
];

export const SECTION_VISIBILITY_LABELS = [
  { key: "hero", label: "Hero Banner" },
  { key: "about", label: "About Us" },
  { key: "principal", label: "From the Principal's Desk" },
  { key: "academics", label: "Academics & Science" },
  { key: "culture", label: "Culture & Celebrations" },
  { key: "staff", label: "Dedicated Teachers & Staff" },
  { key: "beyond", label: "Beyond Classroom & Tours" },
  { key: "gallery", label: "Campus Photo & Video Gallery" },
  { key: "admissions", label: "Admissions & Inquiry Form" },
  { key: "events", label: "Events & Publications" },
  { key: "testimonials", label: "Parent Testimonials" },
  { key: "alumni", label: "Proud Alumni" },
  { key: "contact", label: "Contact Us" },
];

export const DEFAULT_SITE_SETTINGS = {
  school_name: "Savarkar Vidya Mandir",
  school_location: "Mahendru & Ghagha Ghat, Patna",
  school_address: "Mahendru, Patna, Bihar — 800006",
  branch_2_address: "Ghagha Ghat, Malaria Office, Dr. Manjubala Lane, Patna 800006",
  affiliation: "CBSE & Bihar Board",
  grades_range: "Nursery to Class X",
  rtps_code: "3025/17",
  motto: "Shaping Tomorrow's Leaders Today",
  hero_badge: "CBSE & Bihar Board • Nursery to Class X",
  hero_title: "Shaping Tomorrow's",
  hero_highlight: "Leaders Today",
  hero_subtitle:
    "An institution dedicated to academic brilliance, character formation, and holistic development — nurturing every child into a confident, compassionate, and responsible citizen.",
  hero_primary_cta: "Explore Our School",
  hero_secondary_cta: "Apply for Admission",
  hero_stat_1_value: 25,
  hero_stat_1_suffix: "+",
  hero_stat_1_label: "Years of Excellence",
  hero_stat_2_value: 1000,
  hero_stat_2_suffix: "+",
  hero_stat_2_label: "Proud Alumni",
  hero_stat_3_value: 50,
  hero_stat_3_suffix: "+",
  hero_stat_3_label: "Dedicated Faculty",
  about_eyebrow: "About Us",
  about_heading: "Welcome to Savarkar Vidya Mandir",
  about_para_1:
    "We believe in an environment where timeless values meet forward-thinking innovation. Our mission extends beyond textbooks — cultivating independent thinkers, ethical leaders, and lifelong learners.",
  about_para_2:
    "Through rigorous academics, vibrant cultural traditions, experiential science labs, and dedicated mentorship, we empower every student to discover their unique potential and contribute meaningfully to society.",
  about_quote: "Education is not the learning of facts, but the training of the mind to think.",
  about_badge_title: "A Legacy of Excellence",
  principal_eyebrow: "Leadership Message",
  principal_heading: "From the Principal's Desk",
  principal_name: "The Principal",
  principal_designation: "Savarkar Vidya Mandir • Mahendru, Patna",
  principal_quote:
    "We deeply value the trust parents place in us and view education as a shared partnership between the institute, teachers, and families.",
  principal_message:
    "A warm welcome to Savarkar Vidya Mandir. We strive to provide an empowering educational environment that inspires every learner to reach their highest potential. Our focus extends beyond academic results — our educational philosophy is rooted in blending modern academic excellence with deep-seated cultural and moral values.\n\nEquipped with experienced faculty, modern infrastructure, and student-centric learning methods, we prepare our students to excel academically and contribute meaningfully to society. We believe that every learner is unique. Our dedicated faculty focuses not only on academic excellence, but also on discipline, critical thinking, and holistic development.\n\nWe deeply value the trust parents place in us and view education as a shared partnership between the institute, teachers, and families. I invite you to be a part of our journey towards excellence and wish all our students a fulfilling and successful academic year ahead.",
  principal_image_url: "/media/website/principal-portrait.jpg",
  principal_image_focal: "portrait",
  principal_note_url: "/media/website/principal-note.jpg",
  show_principal_note: true,
  academics_eyebrow: "Our Pedagogy",
  academics_heading: "Academic Excellence & Discovery",
  academics_intro:
    "Our five-pillar model balances academic rigor with experiential science labs, character formation, and modern digital fluency.",
  academics_commitment_title: "Commitment to Quality",
  academics_commitment_text:
    "Our curriculum integrates CBSE & Bihar Board guidelines. Computer Education begins from Nursery, and a strict zero private tuition policy ensures every doubt is resolved attentively on campus.",
  culture_eyebrow: "Heritage & Stage",
  culture_heading: "Culture, Arts & Annual Celebrations",
  culture_intro:
    "From our Annual Function stage to vibrant traditional festivals, students express creativity, teamwork, and cultural pride.",
  staff_eyebrow: "Faculty & Mentors",
  staff_heading: "Dedicated Teachers & Mentors",
  staff_intro:
    "Experienced educators who combine subject mastery with personal care, nurturing curiosity and discipline inside and outside the classroom.",
  beyond_eyebrow: "Extracurriculars & Excursions",
  beyond_heading: "Beyond the Classroom",
  beyond_intro:
    "Education comes alive through summer camps, fine arts, teamwork, educational tours, and joyful outdoor experiences.",
  gallery_eyebrow: "Visual Chronicles",
  gallery_heading: "Campus Photo & Video Gallery",
  gallery_intro:
    "Explore curated moments across academics, cultural celebrations, faculty mentorship, summer workshops, and school excursions.",
  events_eyebrow: "Happenings",
  events_heading: "Life at Savarkar Vidya Mandir",
  admissions_eyebrow: "Join Us",
  admissions_heading: "Begin Your Journey",
  admissions_intro: "Our admissions process is designed to be transparent, fair, and welcoming for every family.",
  testimonials_eyebrow: "Testimonials",
  testimonials_heading: "What Parents Say",
  alumni_eyebrow: "Our Pride",
  alumni_heading: "Our Proud Alumni",
  alumni_intro: "Our graduates carry the light of knowledge across the globe, excelling in diverse fields.",
  contact_eyebrow: "Reach Out",
  contact_heading: "Get in Touch",
  contact_email: "Savarkarvidyamandir2@gmail.com",
  instagram_handle: "@Savarkar_vidya_mandir",
  instagram_url: "https://instagram.com/Savarkar_vidya_mandir",
  phone_1: "9939477699",
  phone_2: "9798993006",
  phone_3: "9234182288",
  whatsapp_number: "919939477699",
  working_days: "Monday — Saturday",
  working_hours: "8:00 AM — 2:00 PM",
  footer_tagline:
    "Shaping character and inspiring excellence. A premier institution dedicated to holistic education in Mahendru, Patna.",
  sections_visible: {
    hero: true,
    about: true,
    principal: true,
    academics: true,
    culture: true,
    staff: true,
    beyond: true,
    gallery: true,
    admissions: true,
    events: true,
    testimonials: true,
    alumni: true,
    contact: true,
  },
};

export const DEFAULT_WEBSITE_POSTS = [
  { id: -1, title: "Joyful & Curious Learners", subtitle: "Students of Savarkar Vidya Mandir embracing learning with energy and confidence.", badge: "Campus Spirit", media_url: "/media/website/students-excitement.jpg", media_type: "image", section: "hero", position: "featured", card_size: "wide", focal_point: "top", display_order: 1, show_in_gallery: true, is_published: true },
  { id: -2, title: "25th Annual Celebration Stage", subtitle: "Cultural brilliance and stage confidence on our Annual Function.", badge: "Annual Day", media_url: "/media/website/annual-function-stage.jpg", media_type: "image", section: "hero", position: "carousel", card_size: "standard", focal_point: "center", display_order: 2, show_in_gallery: false, is_published: true },
  { id: -3, title: "Morning Prayer & Mindfulness", subtitle: "Grounding every school day in focus, gratitude, and calm discipline.", badge: "Daily Values", media_url: "/media/website/classroom-prayer.jpg", media_type: "image", section: "about", position: "featured", card_size: "wide", focal_point: "center", display_order: 1, show_in_gallery: true, is_published: true },
  { id: -4, title: "Natural Indicators & Chemistry Discovery", subtitle: "Faculty demonstrating real-world acid-base indicators with botanical extracts.", badge: "Science Lab", media_url: "/media/website/science-practical-1.jpg", media_type: "image", section: "academics", position: "featured", card_size: "tall", focal_point: "center", display_order: 1, show_in_gallery: true, is_published: true },
  { id: -5, title: "Interactive Indicator Experiment", subtitle: "Students closely observing pH color transformations in guided lab activities.", badge: "STEM Practical", media_url: "/media/website/science-practical-2.jpg", media_type: "image", section: "academics", position: "grid", card_size: "wide", focal_point: "center", display_order: 2, show_in_gallery: true, is_published: true },
  { id: -6, title: "Annual Function Grand Stage", subtitle: "Vibrant choreographed performances celebrating Indian culture and artistry.", badge: "Annual Function", media_url: "/media/website/annual-function-1.jpg", media_type: "image", section: "culture", position: "featured", card_size: "wide", focal_point: "center", display_order: 1, show_in_gallery: true, is_published: true },
  { id: -7, title: "Teaching With Passion & Purpose", subtitle: "Inspiring scientific curiosity through demonstrations, dialogues, and mentorship.", badge: "Faculty Spotlight", media_url: "/media/website/science-faculty-collage.jpg", media_type: "image", section: "staff", position: "featured", card_size: "tall", focal_point: "top", display_order: 1, show_in_gallery: true, is_published: true },
  { id: -8, title: "Personal Mentorship in Workshops", subtitle: "Teachers guiding students side-by-side through creative art and paper craft.", badge: "Mentorship", media_url: "/media/website/summer-camp-teachers.jpg", media_type: "image", section: "staff", position: "grid", card_size: "wide", focal_point: "top", display_order: 2, show_in_gallery: true, is_published: true },
  { id: -9, title: "Educational Heritage Excursion", subtitle: "Students and teachers exploring history and culture beyond the school walls.", badge: "Educational Tour", media_url: "/media/website/educational-tour-girls.jpg", media_type: "image", section: "beyond", position: "featured", card_size: "wide", focal_point: "top", display_order: 1, show_in_gallery: true, is_published: true },
  { id: -10, title: "Playground Joy & Excursion", subtitle: "Young students laughing together on the merry-go-round and slides.", badge: "Campus Video", media_url: "/media/website/campus-excursion-play.mp4", media_type: "video", section: "beyond", position: "carousel", card_size: "standard", focal_point: "center", display_order: 6, show_in_gallery: true, is_published: true },
];

export const DEFAULT_WEBSITE_CARDS = [
  { id: -1, group: "staff_member", title: "The Principal", subtitle: "Principal & Academic Head", description: "Guiding Savarkar Vidya Mandir with a vision rooted in academic rigor, discipline, and parent partnership.", badge: "Leadership", meta: "25+ Years in Education", image_url: "/media/website/principal-portrait.jpg", focal_point: "portrait", display_order: 1, is_published: true },
  { id: -2, group: "staff_member", title: "Science & STEM Faculty", subtitle: "Practical Science & Mathematics", description: "Dedicated mentors turning complex concepts into hands-on laboratory experiments and curiosity.", badge: "STEM Team", meta: "Experiential Pedagogy", image_url: "/media/website/science-faculty-collage.jpg", focal_point: "top", display_order: 2, is_published: true },
  { id: -3, group: "staff_member", title: "Arts & Cultural Mentors", subtitle: "Fine Arts, Craft & Performing Arts", description: "Nurturing creativity, poise, and cultural confidence through guided workshops and annual stage events.", badge: "Creative Arts", meta: "Holistic Expression", image_url: "/media/website/summer-camp-teachers.jpg", focal_point: "top", display_order: 3, is_published: true },
  { id: -4, group: "staff_member", title: "Student Guidance & Excursion Team", subtitle: "Discipline, Tours & Pastoral Care", description: "Ensuring safe, joyful study excursions and personalized guidance for every child's growth.", badge: "Mentorship", meta: "Student-Centric Care", image_url: "/media/website/educational-tour-girls.jpg", focal_point: "top", display_order: 4, is_published: true },
  { id: -5, group: "academic_pillar", title: "Physical Development", description: "Building fitness through sports, yoga, outdoor excursions, and a disciplined daily routine.", icon_name: "Heart", display_order: 1, is_published: true },
  { id: -6, group: "academic_pillar", title: "Intellectual Growth", description: "A rigorous curriculum fostering analytical clarity, experimentation, and critical thinking.", icon_name: "BookOpen", display_order: 2, is_published: true },
  { id: -7, group: "academic_pillar", title: "Character Building", description: "Instilling integrity, empathy, gratitude, and ethical values from an early age.", icon_name: "Target", display_order: 3, is_published: true },
  { id: -8, group: "academic_pillar", title: "Technical Skills", description: "Structured computer education from Nursery onwards with practical hands-on sessions.", icon_name: "Monitor", display_order: 4, is_published: true },
  { id: -9, group: "academic_pillar", title: "Civic Leadership", description: "Cultivating community responsibility, patriotism, and leadership through action.", icon_name: "Flag", display_order: 5, is_published: true },
  { id: -10, group: "activity", title: "Student Parliament", description: "Democratic leadership and responsibility cultivated through student-run ministries.", icon_name: "Users", display_order: 1, is_published: true },
  { id: -11, group: "activity", title: "Sports & Yoga", description: "Competitive sports, morning yoga, and active inter-house tournaments.", icon_name: "Trophy", display_order: 2, is_published: true },
  { id: -12, group: "activity", title: "Science Labs", description: "Interactive demonstrations in Physics, Chemistry & Biology fostering real discovery.", icon_name: "FlaskConical", display_order: 3, is_published: true },
  { id: -13, group: "activity", title: "Computer Lab", description: "Modern computer instruction building practical technology fluency early on.", icon_name: "Monitor", display_order: 4, is_published: true },
  { id: -14, group: "activity", title: "Library & Reading", description: "Rich collection spanning literature, science, biographies, and competitive references.", icon_name: "Book", display_order: 5, is_published: true },
  { id: -15, group: "activity", title: "Nature & Educational Tours", description: "Guided educational tours, summer camps, and cultural explorations beyond campus.", icon_name: "Leaf", display_order: 6, is_published: true },
  { id: -16, group: "admission_step", title: "Submit Inquiry", badge: "01", description: "Fill out the online form or visit our campus offices at Mahendru or Ghagha Ghat, Patna.", display_order: 1, is_published: true },
  { id: -17, group: "admission_step", title: "Assessment", badge: "02", description: "A brief, friendly interaction to understand the student's foundational level.", display_order: 2, is_published: true },
  { id: -18, group: "admission_step", title: "Counseling", badge: "03", description: "A transparent interaction with parents and student to align goals.", display_order: 3, is_published: true },
  { id: -19, group: "admission_step", title: "Enrollment", badge: "04", description: "Complete documentation and welcome your child into the Savarkar Vidya Mandir family.", display_order: 4, is_published: true },
];
