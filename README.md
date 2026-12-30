# Ekshvak Malladi — Portfolio

An interactive 3D web portfolio built around the idea of a single phone call, paired with a calm, printable Quick View page.

## Stack

- Next.js 15 (App Router), React 19, TypeScript (strict)
- Three.js, `@react-three/fiber` v9, `@react-three/drei` v10, `@react-three/postprocessing` v3
- Lenis smooth scrolling, Zustand state management, Tailwind CSS v3
- Web Audio API for procedural ambient sound and dial clicks (off by default)
- EmailJS for the contact form

## Editing content

All text, timeline stops, projects, skills, certificates, links, and the scripted demo live in:

```
app/constants/content.ts
```

You can update any copy or link there without touching the 3D scenes.

## Running locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## EmailJS contact form setup

1. Create an EmailJS account and add an email service and template.
2. Copy `.env.local.example` to `.env.local`.
3. Fill in:
   - `NEXT_PUBLIC_SITE_URL` (your deployed URL, e.g. `https://yourdomain.com`)
   - `NEXT_PUBLIC_EMAILJS_SERVICE_ID`
   - `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`
   - `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`

When keys are missing or sending fails, the form displays a clear error message with a direct email link and a copy button rather than reporting false success.

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the project in Vercel.
3. Add the four `NEXT_PUBLIC_*` environment variables in Project Settings.
4. Deploy.
