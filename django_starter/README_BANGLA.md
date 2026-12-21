# JerseyCraft BD — Django + PostgreSQL + Raw HTML/CSS/JS Starter

এই ফোল্ডারে আপনার অনুরোধ অনুযায়ী **Raw HTML, CSS, JavaScript + Django Backend + PostgreSQL** স্ট্রাকচার দেওয়া হয়েছে, যাতে আপনি সরাসরি GitHub-এ পুশ করে যেকোনো সার্ভারে (Railway, Render, VPS, Docker) ডিপ্লয় ও সহজে এডিট করতে পারেন।

> **নোট:** AI Studio-এর লাইভ প্রিভিউ রানটাইমে Node.js/Express + React + Cloud SQL PostgreSQL চলছে। আপনি চাইলে ভবিষ্যতে এই `django_starter` ফোল্ডারটি আলাদা রিপোজিটরি হিসেবে ব্যবহার করে Django দিয়ে চালাতে পারবেন।

## দ্রুত চালানোর নিয়ম

```bash
cd django_starter
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

`.env` ফাইল তৈরি করে PostgreSQL ও SMTP তথ্য দিন:

```env
SECRET_KEY=your-strong-secret-key
DEBUG=False
DB_NAME=jerseycraft
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_HOST_USER=your_email@gmail.com
EMAIL_HOST_PASSWORD=your_app_password
```

মাইগ্রেশন ও সার্ভার চালু করুন:

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

## মূল ফাইলসমূহ
- `store/models.py` — Product, RegistrationField, CustomerProfile, EmailOTP, StoreSetting, Order মডেলসমূহ
- `store/views.py` — হোমপেজ, ইমেইল OTP রেজিস্ট্রেশন, কাস্টম অর্ডার, MOQ চেক, বিকাশ/নগদ/DBBL ও PDF ইনভয়েস ভিউ
- `store/admin.py` — আলাদা Django এডমিন প্যানেল কনফিগারেশন (প্রোডাক্ট, দাম, MOQ, ডাইনামিক ফর্ম ফিল্ড, অর্ডার ম্যানেজমেন্ট)
- `templates/base.html` — Raw HTML টেমপ্লেট
- `static/css/style.css` — Raw CSS স্টাইলশিট
- `static/js/app.js` — Raw JavaScript লাইভ প্রাইস ও MOQ ক্যালকুলেটর
