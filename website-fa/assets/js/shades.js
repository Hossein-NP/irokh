/* Try-on data. ONE place to edit when you have real products.
   BRANCY_SHADES[productId] = { type, shades: [...] }
   type   – "lips" | "blush" | "eyeshadow" | "eyeliner" | "brow"   (which part of the face the product is applied to)
   shade  – name     : shown to the customer
            hex      : the colour of the product ON the skin (best: sample from a real swatch photo)
            finish   : lips/blush "matte" | "satin" | "gloss" ; eyeshadow "matte" | "shimmer"
            coverage : 0.2–1.0, how opaque (sheer tint ≈ 0.4, full-pigment ≈ 0.85)
   The values below are DEMO values, not real products. */
window.BRANCY_SHADES = {
  3: { type: "lips", shades: [
    { name: "قرمز کلاسیک", hex: "#B1122A", finish: "matte", coverage: 0.85 },
    { name: "آجری",         hex: "#A5442F", finish: "matte", coverage: 0.82 },
    { name: "رز چوبی",      hex: "#B4535F", finish: "matte", coverage: 0.8 },
    { name: "عنابی",        hex: "#6E1630", finish: "matte", coverage: 0.88 },
    { name: "قهوه‌ای گرم",  hex: "#8A4B3C", finish: "matte", coverage: 0.8 } ] },
  11: { type: "lips", shades: [
    { name: "صورتی شاپرکی", hex: "#E0527F", finish: "satin", coverage: 0.7 },
    { name: "مرجانی",       hex: "#E8675A", finish: "satin", coverage: 0.7 },
    { name: "فوشیا",        hex: "#C2185B", finish: "gloss", coverage: 0.65 },
    { name: "گلبهی",        hex: "#D9808F", finish: "gloss", coverage: 0.55 },
    { name: "بنفش‌صورتی",   hex: "#A8326F", finish: "satin", coverage: 0.72 } ] },
  14: { type: "blush", shades: [
    { name: "هلویی",        hex: "#F2A08A", finish: "matte", coverage: 0.6 },
    { name: "صورتی گلبهی",  hex: "#E88AA0", finish: "matte", coverage: 0.6 },
    { name: "مرجانی",       hex: "#E86F5E", finish: "satin", coverage: 0.62 },
    { name: "رز تیره",      hex: "#B4506A", finish: "matte", coverage: 0.65 },
    { name: "برنزه‌ی گرم",  hex: "#B36A4A", finish: "matte", coverage: 0.6 } ] },
  15: { type: "eyeshadow", shades: [
    { name: "شمپاین",       hex: "#D9B48A", finish: "shimmer", coverage: 0.6 },
    { name: "مس",           hex: "#B5683C", finish: "shimmer", coverage: 0.65 },
    { name: "قهوه‌ای کاکائو", hex: "#6B4330", finish: "matte", coverage: 0.7 },
    { name: "بنفش دودی",    hex: "#6D4B7D", finish: "shimmer", coverage: 0.65 },
    { name: "سبز زیتونی",   hex: "#6B7A45", finish: "matte", coverage: 0.65 } ] },
  16: { type: "eyeliner", shades: [
    { name: "مشکی",         hex: "#14121A", finish: "matte", coverage: 0.95 },
    { name: "قهوه‌ای",       hex: "#4A2C1E", finish: "matte", coverage: 0.9 },
    { name: "سرمه‌ای",      hex: "#1E2A5A", finish: "matte", coverage: 0.9 },
    { name: "سبز بطری",     hex: "#1F4A3A", finish: "matte", coverage: 0.9 } ] },
  17: { type: "brow", shades: [
    { name: "قهوه‌ای روشن", hex: "#8A6A4A", finish: "matte", coverage: 0.6 },
    { name: "قهوه‌ای تیره", hex: "#4E3626", finish: "matte", coverage: 0.65 },
    { name: "مشکی ملایم",   hex: "#2A2422", finish: "matte", coverage: 0.6 },
    { name: "بلوند",        hex: "#B59A72", finish: "matte", coverage: 0.55 } ] }
};
/* A lip product without its own entry above falls back to these. */
window.BRANCY_SHADES_DEFAULT = { type: "lips", shades: [
  { name: "قرمز", hex: "#B1122A", finish: "matte", coverage: 0.8 },
  { name: "صورتی", hex: "#E0527F", finish: "satin", coverage: 0.7 },
  { name: "مرجانی", hex: "#E8675A", finish: "satin", coverage: 0.7 },
  { name: "عنابی", hex: "#6E1630", finish: "matte", coverage: 0.85 } ] };
