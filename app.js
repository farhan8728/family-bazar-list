// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBvG3fKN_b3no11a4DHQmQD9LUrzwtn5J8",
  authDomain: "family-bazar-list.firebaseapp.com",
  projectId: "family-bazar-list",
  storageBucket: "family-bazar-list.firebasestorage.app",
  messagingSenderId: "663543401692",
  appId: "1:663543401692:web:41c3e05f19a0d72d987819",
  measurementId: "G-S0158QK26D"
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, collection, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, query, orderBy, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const $ = (id) => document.getElementById(id);

const loginPanel = $("loginPanel");
const listPanel = $("listPanel");
const loginForm = $("loginForm");
const itemForm = $("itemForm");
const itemsList = $("itemsList");
const toast = $("toast");
const categoryNav = $("categoryNav");

const categories = {
  normal: { label: "সাধারণ বাজার", empty: "সাধারণ বাজারের তালিকায় এখনো কোনো পণ্য নেই" },
  grocery: { label: "মুদি বাজার", empty: "মুদি বাজারের তালিকায় এখনো কোনো পণ্য নেই" },
  medicine: { label: "ঔষধের তালিকা", empty: "ঔষধের তালিকায় এখনো কোনো পণ্য নেই" }
};

let auth, db, unsubscribeItems = null;
let allItems = [];
let currentItems = [];
let activeCategory = "normal";

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2400);
}

function setMessage(id, message) {
  $(id).textContent = message;
}

function itemsCollection() {
  return collection(db, "familyShoppingList", "shared", "items");
}

function itemDocument(itemId) {
  return doc(db, "familyShoppingList", "shared", "items", itemId);
}

function setActiveCategory(category) {
  if (!categories[category]) return;

  // ক্যাটাগরি বদলালে অসম্পূর্ণ এডিট ফর্ম পরিষ্কার হবে
  if ($("editingId").value) resetItemForm();

  activeCategory = category;

  document.querySelectorAll(".category-btn").forEach(button => {
    const selected = button.dataset.category === category;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  $("listTitle").textContent = categories[category].label + " — তালিকা";
  $("formTitle").textContent = categories[category].label + " যোগ করুন";
  renderItems();
}

document.querySelectorAll(".category-btn").forEach(button => {
  button.addEventListener("click", () => setActiveCategory(button.dataset.category));
});

function firebaseConfigured() {
  return firebaseConfig.apiKey !== "PASTE_YOUR_API_KEY" &&
         firebaseConfig.projectId !== "PASTE_YOUR_PROJECT_ID";
}

if (!firebaseConfigured()) {
  setMessage("loginMessage", "প্রথমে app.js ফাইলে Firebase Config বসান।");
  $("email").disabled = true;
  $("password").disabled = true;
  loginForm.querySelector("button").disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  onAuthStateChanged(auth, user => {
    if (user) {
      loginPanel.classList.add("hidden");
      listPanel.classList.remove("hidden");
      categoryNav.classList.remove("hidden");
      $("logoutBtn").classList.remove("hidden");
      listenToItems();
      setActiveCategory(activeCategory);
    } else {
      if (unsubscribeItems) unsubscribeItems();
      unsubscribeItems = null;
      allItems = [];
      currentItems = [];
      loginPanel.classList.remove("hidden");
      listPanel.classList.add("hidden");
      categoryNav.classList.add("hidden");
      $("logoutBtn").classList.add("hidden");
    }
  });
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) return;

  const button = loginForm.querySelector("button");
  button.disabled = true;
  setMessage("loginMessage", "লগইন হচ্ছে...");

  try {
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    setMessage("loginMessage", "");
    loginForm.reset();
  } catch (error) {
    setMessage("loginMessage", friendlyError(error));
  } finally {
    button.disabled = false;
  }
});

$("logoutBtn").addEventListener("click", async () => {
  if (auth && confirm("আপনি কি লগ আউট করতে চান?")) {
    await signOut(auth);
  }
});

function listenToItems() {
  if (unsubscribeItems) unsubscribeItems();

  const q = query(itemsCollection(), orderBy("createdAt", "asc"));

  unsubscribeItems = onSnapshot(q, snapshot => {
    allItems = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderItems();
  }, error => {
    showToast("তালিকা লোড করা যায়নি: " + error.message);
  });
}

function renderItems() {
  // আগের ডেটায় category না থাকলে সেটিকে সাধারণ বাজার হিসেবে ধরা হবে
  currentItems = allItems.filter(item => (item.category || "normal") === activeCategory);

  const total = currentItems.length;
  const done = currentItems.filter(item => item.purchased).length;
  const left = total - done;

  $("totalCount").textContent = total;
  $("doneCount").textContent = done;
  $("leftCount").textContent = left;

  const percent = total ? Math.round(done / total * 100) : 0;
  $("progressText").textContent = percent + "%";
  $("progressBar").style.width = percent + "%";

  if (!total) {
    itemsList.innerHTML = `
      <div class="empty-state">
        <span>🧺</span>
        <strong>${categories[activeCategory].empty}</strong>
        <p>উপরের ফর্ম থেকে পণ্য যোগ করুন।</p>
      </div>`;
    return;
  }

  itemsList.innerHTML = "";

  currentItems.forEach(item => {
    const row = document.createElement("div");
    row.className = "item" + (item.purchased ? " purchased" : "");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "check";
    checkbox.checked = !!item.purchased;
    checkbox.setAttribute("aria-label", item.name + " কেনা হয়েছে");
    checkbox.addEventListener("change", () => togglePurchased(item));

    const main = document.createElement("div");
    main.className = "item-main";

    const name = document.createElement("div");
    name.className = "item-name";
    name.textContent = item.name;

    const qty = document.createElement("div");
    qty.className = "item-qty";
    qty.textContent = `${item.quantity} ${item.unit || ""}`.trim();

    main.append(name, qty);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const edit = document.createElement("button");
    edit.className = "icon-btn";
    edit.type = "button";
    edit.title = "এডিট";
    edit.setAttribute("aria-label", "এডিট " + item.name);
    edit.textContent = "✏️";
    edit.addEventListener("click", () => startEdit(item));

    const remove = document.createElement("button");
    remove.className = "icon-btn delete";
    remove.type = "button";
    remove.title = "ডিলিট";
    remove.setAttribute("aria-label", "মুছে ফেলুন " + item.name);
    remove.textContent = "🗑";
    remove.addEventListener("click", () => removeItem(item));

    actions.append(edit, remove);
    row.append(checkbox, main, actions);
    itemsList.append(row);
  });
}

itemForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("itemName").value.trim();
  const quantity = $("itemQty").value.trim();
  const unit = $("itemUnit").value;

  if (!name || !quantity || !unit) {
    showToast("পণ্যের নাম, পরিমাণ ও একক নির্বাচন করুন");
    return;
  }

  const editingId = $("editingId").value;
  const saveBtn = $("saveBtn");
  saveBtn.disabled = true;

  try {
    if (editingId) {
      await updateDoc(itemDocument(editingId), {
        name, quantity, unit, updatedAt: serverTimestamp()
      });
      showToast("পণ্য আপডেট হয়েছে");
    } else {
      await addDoc(itemsCollection(), {
        name,
        quantity,
        unit,
        category: activeCategory,
        purchased: false,
        createdAt: serverTimestamp()
      });
      showToast("তালিকায় পণ্য যোগ হয়েছে");
    }
    resetItemForm();
  } catch (error) {
    showToast("সেভ করা যায়নি: " + error.message);
  } finally {
    saveBtn.disabled = false;
  }
});

function startEdit(item) {
  $("editingId").value = item.id;
  $("itemName").value = item.name;
  $("itemQty").value = item.quantity;
  $("itemUnit").value = item.unit || "";

  $("formTitle").textContent = "পণ্য এডিট করুন";
  $("saveBtn").textContent = "পরিবর্তন সেভ করুন";
  $("cancelEditBtn").classList.remove("hidden");

  $("itemName").focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetItemForm() {
  itemForm.reset();
  $("editingId").value = "";
  $("itemQty").value = "";
  $("itemUnit").value = "";

  $("formTitle").textContent = categories[activeCategory].label + " যোগ করুন";
  $("saveBtn").textContent = "＋ তালিকায় যোগ করুন";
  $("cancelEditBtn").classList.add("hidden");
}

$("cancelEditBtn").addEventListener("click", resetItemForm);

async function togglePurchased(item) {
  try {
    await updateDoc(itemDocument(item.id), {
      purchased: !item.purchased,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    showToast("আপডেট করা যায়নি: " + error.message);
  }
}

async function removeItem(item) {
  if (!confirm(`"${item.name}" তালিকা থেকে মুছে ফেলবেন?`)) return;

  try {
    await deleteDoc(itemDocument(item.id));
    if ($("editingId").value === item.id) resetItemForm();
    showToast("পণ্যটি মুছে ফেলা হয়েছে");
  } catch (error) {
    showToast("মুছতে সমস্যা হয়েছে: " + error.message);
  }
}

$("clearAllBtn").addEventListener("click", async () => {
  if (!currentItems.length) return showToast("এই তালিকায় কোনো পণ্য নেই");

  if (!confirm(`সতর্কতা: ${categories[activeCategory].label}-এর সব পণ্য স্থায়ীভাবে মুছে যাবে। নিশ্চিত?`)) {
    return;
  }

  $("clearAllBtn").disabled = true;

  try {
    // শুধু বর্তমানে নির্বাচিত ক্যাটাগরির পণ্য মুছবে
    for (let i = 0; i < currentItems.length; i += 450) {
      const batch = writeBatch(db);
      currentItems.slice(i, i + 450).forEach(item => {
        batch.delete(itemDocument(item.id));
      });
      await batch.commit();
    }

    resetItemForm();
    showToast("এই ক্যাটাগরির সব পণ্য মুছে ফেলা হয়েছে");
  } catch (error) {
    showToast("সব মুছতে সমস্যা হয়েছে: " + error.message);
  } finally {
    $("clearAllBtn").disabled = false;
  }
});

function friendlyError(error) {
  const code = error.code || "";

  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
    return "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।";
  }
  if (code.includes("too-many-requests")) return "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।";
  if (code.includes("network-request-failed")) return "ইন্টারনেট সংযোগ পরীক্ষা করুন।";
  return error.message || "লগইন করা যায়নি।";
}
