# Family Bazar List

আপনার আগের HTML/CSS ডিজাইন রেখে Firebase Authentication, Firestore Live Sync, এবং Firebase Cloud Messaging Web Push যুক্ত করা হয়েছে।

## Project files

- `index.html` — ওয়েব অ্যাপ
- `style.css` — ডিজাইন
- `app.js` — Login, Firestore CRUD, Push token registration
- `firebase-messaging-sw.js` — Background push notification service worker (classic script)
- `firestore.rules` — Firestore security rules
- `functions/` — নতুন পণ্য যোগ হলে অন্য registered device-এ push পাঠানোর Cloud Function

## 1. Firebase Console প্রস্তুতি

Firebase Console-এ `family-bazar-list` project খুলে:

1. Authentication → Sign-in method → Email/Password Enable করুন।
2. Authentication → Users থেকে আপনার ব্যবহারের account তৈরি করুন।
3. Firestore Database তৈরি করুন।
4. Project settings → Cloud Messaging → Web Push certificates থেকে আপনার দেওয়া VAPID public key ব্যবহার করুন।
5. Firestore Rules-এ এই project-এর `firestore.rules` deploy করুন (ধাপ 3 নিচে)।

আপনার স্ত্রী ও আপনার ডিভাইসে একই Firebase login ব্যবহার করলে একই তালিকা দেখতে পারবেন। আলাদা account চাইলে rules-এ family access policy আলাদাভাবে নির্ধারণ করতে হবে।

## 2. Local test

Service Worker localhost বা HTTPS secure context-এ কাজ করে। `index.html`-এ double-click করে `file://` দিয়ে খুলবেন না।

VS Code Live Server ব্যবহার করুন অথবা project folder-এ terminal খুলে:

```bash
npx serve .
```

তারপর দেখানো localhost URL Chrome-এ খুলুন। Push test-এর জন্য Chrome site settings থেকে Notifications Allow করুন।

## 3. Firestore rules deploy

Firebase CLI ইনস্টল ও login:

```bash
npm install -g firebase-tools
firebase login
```

এই project folder-এ:

```bash
firebase use family-bazar-list
firebase deploy --only firestore:rules
```

## 4. Push notification backend deploy

শুধু browser-এ FCM token save করলেই অন্য ফোনে notification পাঠানো হয় না। `functions/index.js` Cloud Function নতুন item তৈরি হলে item যোগ করা device বাদ দিয়ে অন্য registered device-গুলোতে notification পাঠায়।

Cloud Functions deploy করতে Firebase project-টি সাধারণত Blaze (pay-as-you-go) billing plan-এ থাকতে হবে। Billing enable করার আগে Firebase-এর বর্তমান pricing/limits দেখে নিন।

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

## 5. Hosting deploy (optional)

```bash
firebase deploy --only hosting
```

Firebase Hosting URL-এ অ্যাপ চালান। Notification click করলে Service Worker বর্তমান website tab-এ ফিরে আসবে; আলাদা Hosting URL hardcode করার প্রয়োজন নেই।

## 6. Notification enable

1. আপনার ফোনে hosted website Chrome দিয়ে খুলুন।
2. Login করুন।
3. “নোটিফিকেশন → চালু করুন” চাপুন।
4. Browser permission Allow করুন।
5. একইভাবে স্ত্রীর ফোনেও Login করে Notification চালু করুন।
6. এরপর স্ত্রী নতুন পণ্য Add করলে আপনার registered device-এ push notification পাঠানো হবে।

## Service Worker error troubleshooting

এই ZIP-এর `firebase-messaging-sw.js` হলো **Native JavaScript Service Worker**। এতে Firebase SDK import, `importScripts()`, `import`, বা `export` নেই। Firebase page SDK একই Service Worker registration ব্যবহার করে FCM token তৈরি করে; worker-এর `push` event background notification দেখায়।

আগের failed worker cache থেকে থাকলে অবশ্যই:
- Chrome DevTools → Application → Service Workers → Unregister
- Application → Storage → Clear site data
- DevTools বন্ধ করে পেজ hard reload করুন (Ctrl + Shift + R)
- আবার Login করে Notification চালু করুন।

যদি এরপরও registration fail হয়, Chrome DevTools → Console-এর লাল error line এবং Network tab-এ `firebase-messaging-sw.js` request-এর Status/Response দেখুন। শুধু UI-এর সংক্ষিপ্ত error থেকে browser-এর exact root cause জানা যায় না।

Browser console-এ নতুন error থাকলে সেই exact error দেখে পরবর্তী fix করতে হবে।

## Security notes

- `apiKey` এবং VAPID public key browser config-এ থাকা স্বাভাবিক; এগুলো server secret নয়।
- Firebase Admin credentials/service-account JSON কখনো website folder বা GitHub-এ commit করবেন না।
- Firestore rules অবশ্যই deploy করবেন। এখানে signed-in users-দের shared list ও push-device collection access দেওয়া হয়েছে।
- Cloud Function Admin SDK ব্যবহার করে, তাই client-side Firestore rules তাকে block করে না.


## জরুরি: "Missing or insufficient permissions" সমাধান

এই error যদি notification enable করার সময় আসে, প্রথমে Firestore Rules publish করুন।

Firebase Console → Build → Firestore Database → Rules tab-এ নিচের rules সম্পূর্ণ replace করে **Publish** চাপুন:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }
    match /familyShoppingList/shared/items/{itemId} {
      allow read, create, update, delete: if signedIn();
    }
    match /pushDevices/{deviceId} {
      allow read, create, update, delete: if signedIn();
    }
  }
}
```

অথবা Firebase CLI দিয়ে project folder থেকে:

```bash
firebase deploy --only firestore:rules
```

এরপর ওয়েবসাইটে logout করে আবার login করুন এবং notification enable করুন।

**নিরাপত্তা:** এই rules-এ যেকোনো authenticated user shared shopping list এবং pushDevices পড়তে/লিখতে পারবে। পরিবারের নির্দিষ্ট দুই account-এ সীমাবদ্ধ করতে চাইলে তাদের Firebase Authentication UID দিয়ে আরও restrictive rules করতে হবে।

### এখনো error হলে

এই version UI-তে failure stage দেখাবে:
- `Service Worker registration`
- `FCM token generation`
- `Firestore token save (pushDevices)`

যে stage দেখাবে সেটি এবং Chrome DevTools → Console-এর সম্পূর্ণ লাল error line পাঠান। এতে কোন Firebase permission/API-তে সমস্যা তা আলাদা করা যাবে।
