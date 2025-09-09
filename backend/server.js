import express from "express";
import multer from "multer";
import path from "path";
import mysql from "mysql2";
import dotenv from "dotenv";
import cors from "cors";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

const app = express();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/"); // Update  -the destination path
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Please upload only images."));
    }
  },
});
var corsOptions = {
  origin: "http://localhost:5500",
  optionsSuccessStatus: 200, // some legacy browsers (IE11, various SmartTVs) choke on 204
};
app.use(cors(corsOptions));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.post("/books", upload.single("bookImage"), (req, res) => {
  if (!req.file) {
    return res.status(400).send("No file uploaded.");
  }

  const { title, author, genre } = req.body;
  const imagePath = "uploads/" + req.file.filename;

  // Connect to MySQL and insert book details (please modify the connection details as needed)
  const connection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  connection.connect((err) => {
    if (err) {
      console.error("Error connecting to MySQL: " + err.stack);
      return res.status(500).send("Error connecting to MySQL");
    }

    console.log("Connected to MySQL");

    const createTableQuery = `
  CREATE TABLE IF NOT EXISTS books (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    genre VARCHAR(100),
    image_path VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`;

    // Inserting book details into the database (Sample query, modify as needed)
    const insertQuery = `INSERT INTO books (title, author, genre, image_path) VALUES (?, ?, ?, ?)`;

    connection.query(createTableQuery, (err) => {
      if (err) {
        console.error("Error creating table:", err);
        return res.status(500).send("Error creating books table");
      }
    });

    connection.query(
      insertQuery,
      [title, author, genre, imagePath],
      (error, results) => {
        if (error) {
          console.error("Error inserting into MySQL: " + error);
          return res.status(500).send("Error inserting data into MySQL");
        } else {
          return res.json({ success: true });
        }
      }
    );

    connection.end();
  });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend", "index.html"));
});
const PORT = process.env.PORT;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
