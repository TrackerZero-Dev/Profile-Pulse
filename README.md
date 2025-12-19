# Profile Pulse

**Profile Pulse** is a privacy-first, free-to-use toolkit designed to supercharge your Anilist profile. No logins, no passwords, no tracking—just powerful tools to make your profile stand out.

## 🚀 Features

### 1. The Pulse (Hit Counter)
A privacy-centric profile view counter.
- **Dynamic SVGs:** Embed a live view counter directly into your Anilist 'About Me' using a simple markdown image link.
- **Privacy First:** We don't store your data. Unique visitor tracking relies on IP hashes that are **automatically deleted after 24 hours**. Only the total view count is preserved.
- **Customizable:** Choose from various styles to match your profile theme (Minimal, Badge, Text-only).

### 2. Ani-Markdown Studio
A dedicated editor for crafting the perfect Anilist profile.
- **Live Preview:** See exactly how your markdown will render on Anilist before you save it.
- **Styling Match:** Our preview engine mimics Anilist's CSS (fonts, colors, spacing) 1:1.
- **Layout Helpers:** Easy widgets to generate complex markdown for grids, image layouts, and spoilers.
- **Copy & Go:** Since we don't ask for your password, simply craft your bio and hit "Copy" to update your profile manually.

### 3. AniWrapped (Year in Review)
Generate a beautiful infographic summary of your anime and manga journey.
- **Instant Generation:** Just enter your username.
- **Deep Stats:** Visualizes total minutes watched, top genres, favorite studios, and seasonal activity.
- **Shareable:** Exports high-quality images ready for social media or your profile bio.

### 4. Profile Badges
Create custom achievement badges that update dynamically.
- **Live Stats:** Display your "Total Chapters Read" or "Days Watched" in a sleek badge format.
- **Custom Design:** Customize colors, icons, and borders to fit your aesthetic.

## 🛠 Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Vercel Serverless Functions
- **Data:** Supabase (PostgreSQL + Edge Functions)
- **API:** Anilist GraphQL API

## 🌐 Project Link

Visit us at [https://profilepulse-ani.vercel.app/](https://profilepulse-ani.vercel.app/)

## 🔒 Privacy Policy

Profile Pulse is built on the principle of minimal data retention.
1.  **No Auth Required:** We never ask for your Anilist credentials for core tools.
2.  **Ephemeral Logs:** Visitor data used for "Unique View" calculation is handled via secure hashing.