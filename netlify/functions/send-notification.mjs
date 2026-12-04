import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT environment variable is missing");
  const serviceAccount = JSON.parse(raw);
  return initializeApp({ credential: cert(serviceAccount) });
}

export default async (request) => {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { "Content-Type": "application/json", "Allow": "POST" }
    });
  }

  try {
    const authHeader = request.headers.get("authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) {
      return new Response(JSON.stringify({ error: "Missing Firebase login token" }), {
        status: 401, headers: { "Content-Type": "application/json" }
      });
    }

    const app = getAdminApp();
    await getAuth(app).verifyIdToken(idToken);

    const item = await request.json();
    const name = String(item.name || "").trim().slice(0, 70);
    const quantity = String(item.quantity || "").trim().slice(0, 20);
    const unit = String(item.unit || "").trim().slice(0, 30);
    const category = String(item.category || "normal").slice(0, 20);
    const sourceDeviceId = String(item.sourceDeviceId || "").slice(0, 150);

    if (!name || !quantity || !unit || !sourceDeviceId) {
      return new Response(JSON.stringify({ error: "Missing item details" }), {
        status: 400, headers: { "Content-Type": "application/json" }
      });
    }

    const db = getFirestore(app);
    const snapshot = await db.collection("pushDevices").get();
    const recipients = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((device) => device.token && device.id !== sourceDeviceId);

    if (!recipients.length) {
      return new Response(JSON.stringify({ ok: true, sent: 0, message: "No other registered devices" }), {
        status: 200, headers: { "Content-Type": "application/json" }
      });
    }

    let sent = 0;
    const staleDeviceIds = [];
    for (let i = 0; i < recipients.length; i += 500) {
      const chunk = recipients.slice(i, i + 500);
      const result = await getMessaging(app).sendEachForMulticast({
        tokens: chunk.map((device) => device.token),
        notification: {
          title: "🛒 নতুন বাজারের পণ্য",
          body: `${name} — ${quantity} ${unit}`.trim()
        },
        data: { itemName: name, category, url: "/" },
        webpush: {
          notification: {
            icon: "/icon-192.svg",
            badge: "/icon-192.svg",
            renotify: true
          },
          fcmOptions: { link: "/" }
        }
      });

      result.responses.forEach((response, index) => {
        if (response.success) {
          sent += 1;
        } else {
          const code = response.error?.code || "";
          if (code.includes("registration-token-not-registered") ||
              code.includes("invalid-registration-token")) {
            staleDeviceIds.push(chunk[index].id);
          }
          console.error("FCM send failed:", code, response.error?.message);
        }
      });
    }

    await Promise.all(staleDeviceIds.map((id) => db.collection("pushDevices").doc(id).delete()));
    return new Response(JSON.stringify({ ok: true, sent }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    console.error("send-notification error:", error);
    return new Response(JSON.stringify({ error: error.message || "Notification failed" }), {
      status: 500, headers: { "Content-Type": "application/json" }
    });
  }
};

export const config = { path: "/.netlify/functions/send-notification" };
