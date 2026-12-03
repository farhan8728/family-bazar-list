FAMILY BAZAR LIST — SETUP GUIDE (বাংলা)

এই প্রজেক্টে আছে:
- স্ত্রী ও স্বামী একই তালিকা দেখতে পারবেন (Firebase Realtime listener)
- নতুন পণ্য যোগ
- পণ্য এডিট
- একটি পণ্য ডিলিট
- সব পণ্য একসাথে ডিলিট (confirmation সহ)
- কেনা হয়েছে টিক দেওয়া
- মোবাইল-ফ্রেন্ডলি ডিজাইন
- Login / Logout

A. Firebase Project তৈরি
1. https://console.firebase.google.com/ খুলুন।
2. Add project চাপুন, একটি নাম দিন (যেমন family-bazar-list)।
3. Project তৈরি হলে Build > Authentication > Get started এ যান।
4. Sign-in method থেকে Email/Password enable করুন।
5. Authentication > Users থেকে Add user দিয়ে একটি email ও password তৈরি করুন।
   একই login email/password আপনার ও আপনার স্ত্রীর দুই মোবাইলেই ব্যবহার করবেন।
   চাইলে দুজনের আলাদা account ব্যবহারের জন্য পরে security rules উন্নত করা যাবে।
6. Build > Firestore Database > Create database চাপুন।
7. Production mode নির্বাচন করুন, region হিসেবে কাছের উপযুক্ত region নির্বাচন করুন।
8. Firestore > Rules-এ নিচের rules বসিয়ে Publish করুন:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /familyShoppingList/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}

গুরুত্বপূর্ণ: এই নিয়মে Firebase Authentication-এ লগইন করা যেকোনো user database access করতে পারবে।
এই প্রজেক্টের জন্য Authentication-এ শুধু আপনারা নিজেরা user তৈরি রাখুন; public sign-up চালু করবেন না।
আরও শক্ত নিরাপত্তার জন্য পরবর্তীতে আলাদা household membership rules ব্যবহার করা উচিত।

B. Firebase Config বসানো
1. Firebase Console > Project settings (⚙️) > General-এ যান।
2. Your apps থেকে Web app (</>) add করুন।
3. App nickname দিন, Register app চাপুন।
4. Firebase SDK setup-এর config object থেকে apiKey, authDomain, projectId, storageBucket,
   messagingSenderId, appId কপি করুন।
5. এই ZIP-এর app.js ফাইলে একদম উপরে firebaseConfig-এর placeholder value-গুলো বদলে দিন।
   Config-এর key নামগুলো পরিবর্তন করবেন না।

C. নিজের কম্পিউটারে পরীক্ষা
1. index.html সরাসরি file হিসেবে খোলার বদলে VS Code Live Server অথবা অন্য local web server দিয়ে চালান।
2. Firebase config বসানোর পর login email/password দিয়ে প্রবেশ করুন।
3. দুইটি browser/device-এ একই account দিয়ে login করে পরীক্ষা করুন।

D. Netlify-তে ফ্রি Hosting
1. https://app.netlify.com/ এ login করুন।
2. Add new site > Deploy manually নির্বাচন করুন।
3. ZIP extract করে index.html, style.css, app.js ফাইল তিনটি একসাথে deploy করুন।
   (ফোল্ডারটি drag-and-drop করলেও হবে, যদি index.html root-এ থাকে।)
4. Netlify একটি free *.netlify.app address দেবে।
5. সেই link আপনার স্ত্রী ও নিজের মোবাইলে খুলে একই login দিয়ে ব্যবহার করুন।

নোট:
- আলাদা domain/hosting কেনা বাধ্যতামূলক নয়।
- Firebase config browser-এ দেখা যায়; এটি password নয়। Database security Firestore Rules ও Authentication দিয়ে নিয়ন্ত্রণ করতে হবে।
- Login password কাউকে দেবেন না।
- Free quota ও provider plan পরিবর্তন হতে পারে; Firebase/Netlify usage dashboard দেখে নেবেন।
