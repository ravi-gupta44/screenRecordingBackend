import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

// Temporary storage
const upload = multer({ dest: "temp/" });

let recordings = [];

// Upload route
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const filePath = req.file.path;
    const result = await cloudinary.uploader.upload(filePath, {
      resource_type: "video",
    });
    fs.unlinkSync(filePath);

    const newRec = {
      id: Date.now().toString(),
      filename: req.file.originalname,
      createdAt: new Date().toISOString(),
      filesize: req.file.size,
      url: result.secure_url,
    };
    recordings.unshift(newRec);
    res.json(newRec);
  } catch (err) {
    console.error("Upload failed", err);
    res.status(500).json({ error: "Upload failed" });
  }
});

// List recordings
app.get("/recordings", (req, res) => {
  res.json(recordings);
});

// Delete recording
app.delete("/recordings/:id", async (req, res) => {
  const { id } = req.params;
  const rec = recordings.find((r) => r.id === id);
  if (!rec) return res.status(404).json({ error: "Not found" });

  try {
    const publicId = rec.url.split("/").pop().split(".")[0];
    await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
    recordings = recordings.filter((r) => r.id !== id);
    res.json({ success: true });
  } catch (err) {
    console.error("Delete failed", err);
    res.status(500).json({ error: "Delete failed" });
  }
});

app.listen(process.env.PORT || 5000, () =>
  console.log(`✅ Server running on port ${process.env.PORT || 5000}`)
);
