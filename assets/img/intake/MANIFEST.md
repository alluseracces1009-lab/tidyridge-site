# Image intake: ChatGPT-generated assets

Drop the originals here with these exact file names (PNG, JPG or WebP; the largest size ChatGPT gives you). Then run `python build/images.py && npm run build`. The originals stay out of Git; only the optimised WebP files in `assets/img/generated/` are published. A slot whose file is missing simply doesn't render, so the site never shows a broken image.

**Provenance (applies to every file):** generated with ChatGPT image generation (OpenAI), subject to OpenAI's terms. No exclusive copyright is claimed. No real people, businesses, logos or endorsements are depicted.

**Rules for every prompt:** no text, letters, numbers, logos, watermarks, UI or readable screens anywhere in the image. No recognisable real brands. No people looking at the camera. Real website and chat screens are added by the site in HTML, on top of or beside the photo.

| File | Placement | Ratio / size | Desktop crop | Mobile crop | Alt text | Disclosure |
|---|---|---|---|---|---|---|
| `tidyridge-hero.png` | Home hero, behind the CSS laptop and phone | 16:10, ≥ 2400×1500 | Right 60% of the hero; left 26% fades into green | Full width under the copy, centred on the desk | Decorative (empty alt) | Not needed: no product claims, devices are added by HTML |
| `industry-salon.png` | Home "Industries" card 1 | 4:5, ≥ 1200×1500 | object-fit cover, centre | Same | Decorative; the card heading names the industry | Section note: "Photos are illustrative, not Tidyridge clients" |
| `industry-clinic.png` | Industries card 2 | 4:5 | centre | centre | Decorative | as above |
| `industry-cafe.png` | Industries card 3 | 4:5 | centre | centre | Decorative | as above |
| `industry-gym.png` | Industries card 4 | 4:5 | centre | centre | Decorative | as above |
| `local-businesses.png` | About page header and the final CTA background (optional) | 21:9, ≥ 2520×1080 | Right half, dark left | Centre | Decorative | Not needed |

Not needed as generated images: `website-design`, `whatsapp-assistant`, `review-care` and `business-bundle`. Those sections use **real template screenshots and HTML conversations** instead, which are more truthful and readable. I don't recommend generated phones or laptops with "screens" for them.

---

## Prompts (paste one at a time into ChatGPT)

### 1. tidyridge-hero.png
Photorealistic interior photograph for a premium website hero. **Subject:** an empty, warm walnut-wood desk surface in the foreground running the full width of the frame, a softly blurred upscale boutique interior behind it (deep forest-green painted wall, a large leafy monstera plant on the right edge, a brass wall lamp glowing warm), late-afternoon golden window light coming from the right. **Composition:** desk top edge sits at about 78% of the frame height; the centre-right of the desk is completely clear (this is where a laptop and phone will be composited later); the left 35% of the frame falls off into deep shadow (#071A17). **Camera:** eye level with the desk surface, 50mm lens, f/2.8, shallow depth of field, background bokeh. **Lighting:** warm key light from the right, gentle rim light on the desk edge, deep but not crushed shadows. **Palette:** deep forest green #092B25, near-black green #071A17, warm walnut brown, soft gold highlights #C6A36A. **Aspect ratio:** 16:10, landscape. **Negative space:** left third dark and empty; desk centre-right clear. **Cropping:** nothing important within 8% of the top and right edges. **Do not include:** laptops, phones, screens, people, hands, text, logos, signage, cups with branding, clutter, neon, glowing orbs, lens flares.

### 2. industry-salon.png
Photorealistic photograph of an elegant, empty Indian boutique hair and beauty salon interior. **Subject:** one styling chair in warm cream leather facing an arched mirror with soft brass vanity lights, potted palms, marble counter with a few unbranded bottles. **Composition:** subject in the upper two-thirds; the bottom 35% is calm floor and counter (a text overlay goes there). **Camera:** eye level, 35mm, f/4. **Lighting:** warm golden ambient light, soft window light from the left. **Palette:** ivory, warm beige, brass, a touch of deep green from the plants. **Aspect ratio:** 4:5 portrait. **Do not include:** people, faces, readable text, logos, price boards, brand names, mirrors reflecting a photographer.

### 3. industry-clinic.png
Photorealistic photograph of a clean, modern, empty dental clinic treatment room in India. **Subject:** one dental chair in soft teal-blue, an overhead lamp switched off, light wooden cabinetry, a small plant on the counter, large window with daylight. **Composition:** chair slightly right of centre in the upper two-thirds; bottom 35% is uncluttered floor. **Camera:** eye level, 35mm, f/4. **Lighting:** bright natural daylight, calm and reassuring, no harsh clinical glare. **Palette:** white, pale wood, soft teal #177D70 accents. **Aspect ratio:** 4:5 portrait. **Do not include:** people, instruments close-up, blood, needles, screens with content, text, logos, certificates on walls.

### 4. industry-cafe.png
Photorealistic photograph of a warm, empty neighbourhood café in India in the early evening. **Subject:** wooden tables and rattan chairs, pendant lights glowing amber, a counter with an unbranded glass pastry case in the background, large windows. **Composition:** pendant lights and counter in the upper half; bottom 35% is tabletop and floor, calm. **Camera:** eye level, 28–35mm, f/3.5. **Lighting:** warm amber interior light mixed with dusk blue from the windows. **Palette:** warm wood, amber, deep green tiles, cream. **Aspect ratio:** 4:5 portrait. **Do not include:** people, menus or chalkboards with text, logos, brand cups, neon signs, readable labels.

### 5. industry-gym.png
Photorealistic photograph of an empty, premium boutique fitness studio. **Subject:** a neat rack of dark dumbbells and a bench, rubber floor, large industrial windows with soft daylight, a plant in the corner. **Composition:** equipment in the upper two-thirds, slightly right; bottom 35% clean floor. **Camera:** low eye level, 35mm, f/4. **Lighting:** moody daylight from the windows, deep shadows, subtle warm highlights. **Palette:** charcoal, deep green, black, soft gold highlights. **Aspect ratio:** 4:5 portrait. **Do not include:** people, mirrors with reflections of people, text, logos, branded equipment, posters, neon.

### 6. local-businesses.png (optional)
Photorealistic dusk photograph of a calm Indian neighbourhood street lined with small independent shopfronts (a salon, a café, a clinic, a fitness studio), warm interior lights glowing, light rain-washed pavement reflecting the lights. **Composition:** shopfronts along the right half receding into the distance; left 45% is dark sky and street (negative space for a headline). **Camera:** eye level, 35mm, f/2.8, gentle bokeh. **Lighting:** blue hour, warm windows. **Palette:** deep forest-green night tones, warm amber and gold lights. **Aspect ratio:** 21:9 ultra-wide. **Do not include:** readable signs, shop names, logos, number plates, identifiable people (distant blurred silhouettes at most), text.
