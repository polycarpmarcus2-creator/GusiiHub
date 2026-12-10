# 🏠 GusiiHub — Kisii Rental & Housing Platform

**GusiiHub** is a full-stack web application built to help Kisii University students, Kisii Polytechnic students, and Kisii Town residents find verified rooms, apartments, and commercial shops—without middleman stress or online payment scams.

🔗 **Live Demo:** [gusiihub-frontend.vercel.app](https://vercel.app)

---

## ✨ Key Features

- **AI-Powered Home Finder:** Describe your ideal home in plain English (budget, area, house type, must-have features) and let AI filter matching rentals.
- **Smart Manual Search & Filters:** Filter properties by neighborhood (e.g., *Mwembe, Nyamage, Daraja Mbili, Town*), house type, rent range (KSh), and vacancy status.
- **Role-Based Dashboards:** Dedicated flows for **Tenants** (browse and save homes), **Landlords** (list and manage properties with photo uploads), and **Admins** (verify listings).
- **Secure Authentication:** Supports standard email/password authentication with password resets (via Resend) and Google OAuth login.
- **Scam-Safe Policy:** Built-in safeguards reminding users that payments are always made in person after viewing, never through the platform.

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (Hosted on **Vercel**)
- **Backend:** Node.js, Express.js (Hosted on **Render**)
- **Database:** PostgreSQL (Hosted on **Neon**)
- **Media Storage:** Cloudinary (Property image uploads)
- **Auth & Services:** Google OAuth, Resend (transactional emails), AI Search integration

---

## 🚀 Local Setup & Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd Gusiihub
   ```

2. **Install backend dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in your backend directory and add your credentials:
   ```env
   PORT=5000
   DATABASE_URL=your_neon_postgresql_connection_string
   JWT_SECRET=your_jwt_secret
   GOOGLE_CLIENT_ID=your_google_client_id
   RESEND_API_KEY=your_resend_api_key
   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

---

## 👨‍💻 Author & Creator

**Built by Polycarp Magati**  
Software Engineering Student & Full-Stack Developer based in Kisii, Kenya.

- **Portfolio:** [polycarp-portofolio.vercel.app](https://vercel.app)
- **GitHub:** [@polycarpmarcus2-creator](https://github.com)
- **LinkedIn:** [Add your LinkedIn URL here]

---

## 📄 License

This project is proprietary / open for educational review. Contact the author for collaboration or inquiries.
