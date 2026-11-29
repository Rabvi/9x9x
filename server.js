const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// यहाँ अपनी वैलिड कीज़ और ड्यूरेशन (सेकंड्स में) रखें
// उदाहरण: 3600 = 1 घंटा, 86400 = 1 दिन
const KEYS_DB = {
  "NX-6JH9-WS8A": {
    active: true,
    durationSec: 3600,
    modname: "9X MIG",
    boundSerial: null
  }
};

function md5(value) {
  return crypto.createHash("md5").update(String(value)).digest("hex");
}

app.get("/", (req, res) => {
  res.status(200).json({
    status: true,
    service: "9X MIG Connect API",
    endpoint: "/connect"
  });
});

app.post("/connect", (req, res) => {
  const game = String(req.body.game || "9X MIG").trim();
  const userKey = String(req.body.user_key || req.body.key || "").trim().toUpperCase();
  const serial = String(req.body.serial || req.body.device_id || "DEFAULT_DEVICE").trim();

  if (!userKey) {
    return res.status(200).json({
      status: false,
      reason: "Please enter license key"
    });
  }

  const keyRecord = KEYS_DB[userKey];
  if (!keyRecord) {
    return res.status(200).json({
      status: false,
      reason: "Invalid key"
    });
  }

  if (!keyRecord.active) {
    return res.status(200).json({
      status: false,
      reason: "Key disabled or expired"
    });
  }

  // यदि किसी एक डिवाइस पर लॉक करना हो तो boundSerial सेट कर सकते हैं
  if (keyRecord.boundSerial && keyRecord.boundSerial !== serial) {
    return res.status(200).json({
      status: false,
      reason: "Key bound to another device"
    });
  }

  if (!keyRecord.boundSerial) {
    keyRecord.boundSerial = serial;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const durationSec = Number(keyRecord.durationSec || 3600);
  const expirySec = nowSec + durationSec;

  const real = `${game}|${userKey}|${serial}|${nowSec}|${expirySec}`;
  const token = md5(real);

  return res.status(200).json({
    status: true,
    message: "Login successful",
    data: {
      real: real,
      token: token,
      duration: durationSec,
      duration_ms: durationSec * 1000,
      expiry: expirySec,
      modname: keyRecord.modname || "9X MIG",
      serial: serial
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Connect API running on port ${PORT}`);
});
