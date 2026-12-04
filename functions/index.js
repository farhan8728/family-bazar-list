const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

initializeApp();

exports.notifyFamilyOnNewItem = onDocumentCreated(
  {
    document: "familyShoppingList/shared/items/{itemId}",
    region: "asia-south1"
  },
  async event => {
    const item = event.data?.data();
    if (!item) return;

    const db = getFirestore();
    const snapshot = await db.collection("pushDevices").get();
    const sourceDeviceId = item.sourceDeviceId || "";

    const recipients = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter(device => device.token && device.id !== sourceDeviceId);

    if (!recipients.length) {
      console.log("No other registered devices to notify.");
      return;
    }

    const title = "Family Bazar List";
    const categoryNames = {
      normal: "সাধারণ বাজার",
      grocery: "মুদি বাজার",
      medicine: "ঔষধের তালিকা"
    };
    const category = categoryNames[item.category] || "বাজারের তালিকা";
    const body = `${item.name || "নতুন পণ্য"} — ${item.quantity || ""} ${item.unit || ""} (${category})`.trim();

    // FCM multicast accepts at most 500 registration tokens per request.
    for (let i = 0; i < recipients.length; i += 500) {
      const batch = recipients.slice(i, i + 500);
      const response = await getMessaging().sendEachForMulticast({
        tokens: batch.map(device => device.token),
        notification: { title, body },
        data: { title, body, itemId: event.params.itemId }
      });

      const invalidTokenDeletes = [];
      response.responses.forEach((result, index) => {
        if (!result.success) {
          const code = result.error?.code || "";
          if (
            code.includes("registration-token-not-registered") ||
            code.includes("invalid-registration-token")
          ) {
            invalidTokenDeletes.push(
              db.collection("pushDevices").doc(batch[index].id).delete()
            );
          }
          console.error("FCM send failed:", code);
        }
      });
      await Promise.all(invalidTokenDeletes);
    }
  }
);
