# Family Bazar List — Netlify Push Notification

আপনার আগের Family Bazar List (Firebase Authentication + Firestore live sync, edit/delete/category) রাখা হয়েছে। Firebase Cloud Functions বাদ দিয়ে Netlify Function ব্যবহার করা হয়েছে।

## গুরুত্বপূর্ণ
- Website Netlify-তেই host হবে।
- Firebase Authentication, Firestore এবং Firebase Cloud Messaging (FCM) আগের মতো থাকবে।
- Notification পাঠানোর server code চলবে Netlify Functions-এ।
- Firebase Cloud Functions deploy করতে হবে না; `firebase deploy --only functions` চালাবেন না।
- Netlify Function-এর জন্য Netlify account-এর usage/limits প্রযোজ্য।
- FCM Web Push-এর VAPID public key Firebase Console থেকে নিতে হবে।
- Netlify-তে Firebase Admin service-account JSON secret হিসেবে দিতে হবে। এই private key কখনো GitHub-এ commit করবেন না।

## 1. VAPID Public Key বসান
Firebase Console → Project settings → Cloud Messaging → Web Push certificates → Generate key pair।
Public key কপি করে `app.js`-এর `VAPID_PUBLIC_KEY`-এ বসান। Private key এখানে লাগবে না।

## 2. Firebase Admin service account key তৈরি করুন
Firebase Console → Project settings → Service accounts → Firebase Admin SDK → Generate new private key।
JSON ফাইলটি নিরাপদে রাখুন। এটি কাউকে পাঠাবেন না, GitHub-এ দেবেন না।

## 3. Netlify Environment Variable সেট করুন
Netlify Dashboard → আপনার Site → Site configuration (বা Project configuration) → Environment variables → Add a variable।

Key:
`FIREBASE_SERVICE_ACCOUNT`

Value:
ডাউনলোড করা service-account JSON ফাইলের সম্পূর্ণ content এক লাইনে paste করুন (JSON valid থাকতে হবে)। Save করুন।

এরপর Netlify-তে নতুন deploy trigger করুন। Function deploy হওয়ার সময় environment variable পাবে।

## 4. GitHub-এ project push করুন
এই ZIP extract করে project-এর সব ফাইল আপনার GitHub repository-তে upload/push করুন। Root folder-এ `netlify.toml`, `package.json`, `index.html`, `app.js` থাকতে হবে।
Netlify-তে ওই GitHub repository connected থাকলে নতুন commit push করার পর Netlify auto-deploy করবে।

## 5. দুই ডিভাইসে Notification চালু করুন
1. Netlify HTTPS website আপনার ফোনে এবং স্ত্রীর ফোনে Chrome-এ খুলুন।
2. দুজনেই একই Firebase account দিয়ে login করুন (এই app-এর আগের shared-login পদ্ধতি)।
3. দুজনের ডিভাইসেই `নোটিফিকেশন → চালু করুন` চাপুন এবং browser permission Allow দিন।
4. স্ত্রী নতুন পণ্য Add করলে অন্য registered device-এ push notification যাবে। যে ডিভাইস থেকে পণ্য Add হবে, সেটি নিজে notification পাবে না।

## 6. Firebase setup
- Firebase Authentication-এ Email/Password provider enabled থাকতে হবে।
- Firestore database চালু থাকতে হবে।
- Cloud Messaging Web Push certificates-এ VAPID public key তৈরি থাকতে হবে।
- `pushDevices` collection-এ client device token save করার জন্য Firestore rules-এ authenticated read/write অনুমতি থাকতে হবে। এই project-এর `firestore.rules`-এ সেই rule আছে। আপনার existing rules custom হলে পুরো rules overwrite না করে `pushDevices` match block merge করুন।

## Troubleshooting
- `FIREBASE_SERVICE_ACCOUNT environment variable is missing`: Netlify environment variable যোগ হয়নি বা deploy-এর পর সেটি redeploy হয়নি।
- `401 Missing Firebase login token`: Login session refresh করে আবার চেষ্টা করুন।
- `VAPID public key সেট করা হয়নি`: `app.js`-এ Public Key বসান।
- Notification না এলে দুই ডিভাইসেই notification permission Allow এবং notification button enabled আছে কি না দেখুন।
- iPhone/iPad-এ iOS 16.4+ হলে Home Screen-এ Add to Home Screen করে installed web app থেকে permission দিন।
- Background notification-এর জন্য HTTPS এবং supported browser দরকার।

## নিরাপত্তা
`FIREBASE_SERVICE_ACCOUNT` হলো private server credential। এটি `app.js`, HTML, GitHub repository বা public file-এ রাখবেন না। শুধু Netlify Environment Variables-এ রাখবেন।
