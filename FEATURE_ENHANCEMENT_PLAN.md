# 🚀 Milkify — Future Feature Enhancement Plan & Backlog

This document records upcoming features, system modernization proposals, and technical architecture plans that have been vetted and placed in the project backlog for future rollout.

---

## 📌 Status Legend
- 🟡 **[ON HOLD]**: Architecture and implementation plan finalized; deferred until credentials/business readiness.
- 🔵 **[PLANNED]**: Scoped for next release cycle.
- 🟢 **[IN PROGRESS]**: Actively being implemented.
- ✅ **[COMPLETED]**: Shipped to production.

---

## 1. 📱 Multi-Channel WhatsApp Notification System 🟡 [ON HOLD]

### 💡 Objective
Enable automated, real-time WhatsApp notifications to farmers using their registered mobile numbers for daily milk collections and 10-day sprint billing statements. Operates simultaneously with the existing Nodemailer email pipeline, with granular Master Admin controls to toggle, pause, or configure channels globally or per-dairy-admin.

### 👥 Target Audience
Rural dairy farmers who may not actively check email or have high digital literacy, but regularly use WhatsApp on smartphone devices.

---

### 🏛️ Architecture & System Design

```
                     Milk Collection Event / Billing Settlement
                                        │
                                        ▼
                   Notification Dispatcher (Multi-Channel)
                                        │
         ┌──────────────────────────────┴──────────────────────────────┐
         ▼                                                             ▼
 📧 Email Channel (Nodemailer)                                📱 WhatsApp Channel (Meta Cloud API)
 - Status: Active                                             - Status: [ON HOLD - Pending Meta WABA]
 - Recipient: Farmer / Dairy Admin Email                      - Recipient: Farmer WhatsApp Mobile (91+10 digits)
 - Formats: Rich HTML + Thermal PDF Slip                      - Formats: Approved Utility Templates
 - Controls: Email Master & Tenant Toggles                    - Controls: WhatsApp Master & Tenant Toggles
```

---

### 🔑 Required Credentials & Setup Prerequisites

Before activating this feature, the following Meta WhatsApp Business API credentials must be provisioned:

1. **Meta for Developers Account:**
   - Create a Business App under [developers.facebook.com](https://developers.facebook.com).
   - Add the **WhatsApp** product.
2. **Business Manager System User:**
   - Generate a permanent access token with permissions:
     - `whatsapp_business_messaging`
     - `whatsapp_business_management`
3. **Dedicated Sender Phone Number:**
   - Registered and verified Indian phone number (+91) assigned to WhatsApp Business Account (WABA).
4. **Environment Variables to add to `Backend/.env`:**
   ```env
   WHATSAPP_API_URL=https://graph.facebook.com/v18.0
   WHATSAPP_PHONE_NUMBER_ID=your_meta_phone_number_id
   WHATSAPP_ACCESS_TOKEN=your_permanent_system_user_token
   WHATSAPP_BUSINESS_ACCOUNT_ID=your_waba_account_id
   WHATSAPP_ENABLED=false
   ```

---

### 📝 Approved WhatsApp Message Templates

#### 1. Daily Milk Entry Notification (`milk_entry_notification`)
- **Category:** `UTILITY`
- **Trigger:** Immediate upon saving morning/evening milk entry in `AddMilk.jsx` / `milk.controller.js`.
- **Template Content:**
  > Hello **{{1}}**,  
  > Your milk collection has been recorded ✅  
  > 🗓 **Date:** {{2}}  
  > ⏰ **Shift:** {{3}}  
  > 🐄 **Category:** {{4}}  
  > 🥛 **Volume:** {{5}} L  
  > 🌡 **FAT / SNF:** {{6}}% / {{7}}  
  > 💰 **Amount:** ₹{{8}}  
  >  
  > Thank you for your quality milk supply!  
  > ***{{9}}*** · *Powered by Milkify* 🌿

#### 2. Sprint Billing Statement Summary (`billing_summary`)
- **Category:** `UTILITY`
- **Trigger:** On generating 10-day cycle statement or settlement payout.
- **Template Content:**
  > Hello **{{1}}**,  
  > Your Milk Collection Bill for **{{2}}** is ready 📄  
  > 📅 **Period:** {{3}} to {{4}}  
  > 🥛 **Total Volume:** {{5}} L  
  > 💰 **Net Payable:** ₹{{6}}  
  > 📊 **Quality Avg:** {{7}}% FAT / {{8}} SNF  
  >  
  > Please visit the dairy desk or view your detailed statement online.  
  > *Milkify — Make Dairy Digital* 🌿

#### 3. Payment Confirmation (`payment_received`)
- **Category:** `UTILITY`
- **Trigger:** When entry payment status transitions to `paid`.
- **Template Content:**
  > Hello **{{1}}**,  
  > Payment confirmed ✅  
  > 💰 **Amount Paid:** ₹{{2}}  
  > 📅 **Date:** {{3}}  
  > 🏪 **Dairy:** {{4}}  
  >  
  > *Milkify — Make Dairy Digital* 🌿

#### 4. Zero Collection Notice (`zero_collection_alert`)
- **Category:** `UTILITY`
- **Trigger:** End-of-sprint automated reconciliation for inactive farmers.
- **Template Content:**
  > Hello **{{1}}**,  
  > Zero milk entries were recorded for your profile during the cycle **{{2}}** to **{{3}}** at ***{{4}}***.  
  > If you supplied milk, please contact: 📞 **{{5}}**.  
  > *Milkify Support* 🌿

---

### 🗄️ Database Model Updates (`Backend/src/MasterAdmin/notificationSettings.model.js`)

Add parallel channel configuration to the existing schema:
```javascript
whatsappNotifications: {
  enabled: { type: Boolean, default: false },
  pausedUntil: { type: Date, default: null },
},
whatsappTypes: {
  milkEntry: { type: Boolean, default: true },
  billingCycle: { type: Boolean, default: true },
  paymentAlert: { type: Boolean, default: true },
  zeroCollection: { type: Boolean, default: true },
  systemAlert: { type: Boolean, default: false },
}
```

---

### 🖥️ Master Admin & Dairy Admin Control Matrix

1. **Global Master Kill Switch:** Master Admin can toggle or pause WhatsApp across all dairy accounts instantly.
2. **Per-Tenant Configuration:** Individual dairy admins can pause or resume WhatsApp messaging (e.g., during off-season or maintenance).
3. **Simultaneous Multi-Channel Support:** System dispatches both Email and WhatsApp in parallel without blocking HTTP response times.
4. **Number Normalization:** Automatic formatting to standard E.164 (`91XXXXXXXXXX`) with regex validation.

---

### ⏱️ Estimated Activation Time (When Unheld)
- **Backend Service & Template Mapper:** ~3–4 hours
- **Master Admin UI Toggles:** ~2 hours
- **Meta Verification & Template Approval:** ~12–24 hours (Meta turnaround)
- **End-to-End Verification:** ~1–2 hours

---

*Document created and added to enhancement tracking on: 2026-11-30*
