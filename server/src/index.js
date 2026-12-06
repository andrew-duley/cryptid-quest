import "dotenv/config"; // Load environment variables
// require("dotenv").config(); // Load environment variables

import express from "express";
// const express = require("express");

import cors from "cors";
// const cors = require("cors");

import pg from "pg";
const { Pool } = pg;
// const { Pool } = require('pg'); // Use pool for most applications

import bcrypt from "bcrypt";

import { checkAdminKey, requireAdminSession } from "../middleware/requireAdmin.js";
import { createSessionMiddleware } from "../middleware/session.js";

import { rateLimit } from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 3001;
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
	limit: 5, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
	standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
	legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skipSuccessfulRequests: true
})

app.set("trust proxy", 1);  


const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://cryptid.quest",
  "https://www.cryptid.quest",
  "https://still-mode-3d71.duleyalaska.workers.dev"
];

// Configure the pool with SSL settings required for Render connections
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Middleware
app.use(express.json());
app.use(createSessionMiddleware(pool)); 
app.use(cors({ 
  origin: allowedOrigins,
  credentials: true
}));

// Check if there is a valid admin session
// TODO: Revisit authentication when adding user accounts
// Currently isAuthed and isAdmin both reflect the admin session
// Future users will need authentication without admin privileges
app.get("/admin/me", (req, res) => {
  if (req.session?.isAdmin === true) {
    return res.json({ isAuthed: true, isAdmin: true});
  }
  return res.json({ isAuthed: false, isAdmin: false });
});

app.post("/admin/login", loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof(email) !== 'string' || typeof(password) !== 'string' || !email.trim() || password.length === 0) {
      return res.status(400).json({ error: { status: 400, code: "INVALID_CREDENTIALS_FORMAT", message: "Email and password must be strings" } });
    }

    const baseSql = "SELECT id, email, password_hash, role FROM users WHERE email = $1"

    const result = await pool.query(baseSql, [email.trim().toLowerCase()]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: { status: 401, code: "DENIED", message: "Login denied" } }); 
    }

    if (result.rows[0].role !== "admin") {
      return res.status(401).json({ error: { status: 401, code: "DENIED", message: "Login denied" } })
    }

    const passwordMatch = await bcrypt.compare(password, result.rows[0].password_hash);

    if (!passwordMatch) {
       return res.status(401).json({ error: { status: 401, code: "DENIED", message: "Login denied" } }); 
    }

    req.session.regenerate(err => {
      if (err) return next(err);

      req.session.isAdmin = true;
      req.session.userId = result.rows[0].id;
      req.session.role = result.rows[0].role;
      req.session.save(err => {
        if (err) return next(err);
        return res.status(200).json({ data: {message: "Login Successful"} });
      });
    });
  }
  catch (err) {
      return next(err);
  }
});

app.post("/admin/logout", (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie("cq.sid", {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "none"
    });

    return res.status(200).json({ data: {message: "Logout successful"} });
  });
});

app.get("/admin/drafts", requireAdminSession, async (req, res, next) => {

  const status = 'draft';

  try {
    const baseSql = `SELECT * FROM posts WHERE status = $1 ORDER BY created_at ASC LIMIT 10`;

    const result = await pool.query(baseSql, [status]);
    return res.status(200).json({ data: result.rows });
  } catch (err) {
      return next(err);
  }
});

// Security: admin post data must never be accessible without authentication.
app.get("/admin/posts", requireAdminSession, async (req, res, next) => {

  const status = 'published';

  try {
    const baseSql = `SELECT * FROM posts WHERE status = $1 ORDER BY created_at DESC LIMIT 10`;

    const result = await pool.query(baseSql, [status]);
    return res.status(200).json({ data: result.rows });
  } catch (err) {
      return next(err);
  }
});

app.get("/admin/posts/:id", requireAdminSession, async (req, res, next) => {

  const postId = Number(req.params.id);

  if (!Number.isSafeInteger(postId) || postId < 1) {
     return res.status(400).json({ error: { status: 400,
      code: "INVALID_POST_ID", message: "Invalid post ID" }
    });
  }

  try {
    const baseSql = `SELECT id, title, slug, body, category, status, hero_image_url, hero_image_alt FROM posts WHERE id = $1`;

    const result = await pool.query(baseSql, [postId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { status: 404,
        code: "POST_NOT_FOUND", message: "Post not found" }
      });
    }

    return res.status(200).json({ data: result.rows[0] });
  } catch (err) {
      return next(err);
  }
});

app.get("/lore", async (req, res, next) => {

  let pageNumber = Number(req.query.page);
  let postLimit = Number(req.query.limit);

  if (req.query.page === undefined) {
    pageNumber = 1;
  }

  if (req.query.limit === undefined) {
    postLimit = 10;
  }

  if (!Number.isSafeInteger(pageNumber) || pageNumber < 1) {
    return res.status(400).json({ error: { status: 400,
    code: "INVALID_PAGE_NUMBER", message: "Invalid page number" }
    });
  }

  if (!Number.isSafeInteger(postLimit) || postLimit < 1 || postLimit > 50) {
      return res.status(400).json({ error: { status: 400,
      code: "INVALID_POST_LIMIT", message: "Invalid post limit" }
    });
  }

  const postOffset = (pageNumber - 1) * postLimit;

  if(!Number.isSafeInteger(postOffset)) {
    return res.status(400).json({ error: { status: 400,
    code: "INVALID_OFFSET", message: "Invalid offset" }
    });
  }

  try {
    const baseSql = "SELECT id, title, slug, category, excerpt, created_at, hero_image_url, hero_image_alt FROM posts WHERE status = 'published' AND content_type = 'lore' ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2";

    const lorePostCountSql = "SELECT COUNT(*) FROM posts WHERE status = 'published' AND content_type = 'lore'";

    const result = await pool.query(baseSql, [postLimit, postOffset]);
    const countResult = await pool.query(lorePostCountSql);
    const totalPosts = Number(countResult.rows[0].count);
    const totalPages = Math.ceil(totalPosts / postLimit);
    
    return res.status(200).json({ 
      data: result.rows,
      meta: {
        page: pageNumber, 
        limit: postLimit,
        totalPosts,
        totalPages
      } });

  } catch (err) {
      return next(err)
  }
});

app.get("/lore/:slug", async (req, res, next) => {
  try {

    const urlSlug = req.params.slug;

    const baseSql = "SELECT id, title, slug, category, body, created_at, hero_image_url, hero_image_alt FROM posts WHERE slug = $1 AND status = 'published' AND content_type = 'lore'";

    const result = await pool.query(baseSql, [urlSlug]);

    if (result.rows.length === 0) {
      return res.status(404).json( { error: { status: 404, code: "POST_NOT_FOUND", message: "Post not found" } });
    }
    return res.status(200).json({ data: result.rows[0]});
  } catch (err) {
      return next(err);
  } 
});

app.get("/dev-log", async (req, res, next) => {

  let pageNumber = Number(req.query.page);
  let postLimit = Number(req.query.limit);

  if (req.query.page === undefined) {
    pageNumber = 1;
  }

  if (req.query.limit === undefined) {
    postLimit = 10;
  }

  if (!Number.isSafeInteger(pageNumber) || pageNumber < 1) {
    return res.status(400).json({ error: { status: 400,
    code: "INVALID_PAGE_NUMBER", message: "Invalid page number" }
    });
  }

  if (!Number.isSafeInteger(postLimit) || postLimit < 1 || postLimit > 50) {
      return res.status(400).json({ error: { status: 400,
      code: "INVALID_POST_LIMIT", message: "Invalid post limit" }
    });
  }

  const postOffset = (pageNumber - 1) * postLimit;

  if(!Number.isSafeInteger(postOffset)) {
    return res.status(400).json({ error: { status: 400,
    code: "INVALID_OFFSET", message: "Invalid offset" }
    });
  }

  try {
    const baseSql = "SELECT id, title, slug, category, excerpt, created_at, hero_image_url, hero_image_alt FROM posts WHERE status = 'published' AND content_type = 'dev_log' ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2";

    const devLogPostCountSql = "SELECT COUNT(*) FROM posts WHERE status = 'published' AND content_type = 'dev_log'";

    const result = await pool.query(baseSql, [postLimit, postOffset]);
    const countResult = await pool.query(devLogPostCountSql);
    const totalPosts = Number(countResult.rows[0].count);
    const totalPages = Math.ceil(totalPosts / postLimit);
    
    return res.status(200).json({ 
      data: result.rows,
      meta: {
        page: pageNumber, 
        limit: postLimit,
        totalPosts,
        totalPages
      } });

  } catch (err) {
      return next(err)
  }
});

app.get("/dev-log/:slug", async (req, res, next) => {
  try {

    const urlSlug = req.params.slug;

    const baseSql = "SELECT id, title, slug, category, body, created_at, hero_image_url, hero_image_alt FROM posts WHERE slug = $1 AND status = 'published' AND content_type = 'dev_log'";

    const result = await pool.query(baseSql, [urlSlug]);

    if (result.rows.length === 0) {
      return res.status(404).json( { error: { status: 404, code: "POST_NOT_FOUND", message: "Post not found" } });
    }
    return res.status(200).json({ data: result.rows[0]});
  } catch (err) {
      return next(err);
  } 
});

app.post("/admin/posts", requireAdminSession,  async (req, res, next) => {
  let { title, slug, body, category, status="draft", content_type, hero_image_url, hero_image_alt } = req.body ?? {};

  function normalizeString(input) {
    return String(input ?? "")
      .trim()
      .toLowerCase()
      .replace(/[\s_]+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  // TODO: Define content types and category structure
  // before changing category normalization or defaults.
  // Keep existing category handling until database changes are planned.

  title = String(title ?? "").trim();
  slug = normalizeString(slug);
  body = (body ?? "").trim();
  category = (category ?? "").trim() || null;
  // category = normalizeString(category);

  hero_image_url = (hero_image_url ?? "").trim() || null;
  hero_image_alt = (hero_image_alt ?? "").trim() || null;

  if(status !== "draft" && status !== "published") {
    return res.status(400).json({
      error: {
        status: 400,
        code: "INVALID_STATUS",
        message: "Status must be 'draft' or 'published'"
      }
    });
  }

  if (content_type !== 'lore' && content_type !== 'dev_log') {
    return res.status(400).json({
      error: {
        status: 400,
        code: "INVALID_CONTENT_TYPE",
        message: "Content type must be 'lore' or 'dev_log'"
      }
    });
  }

  // Auto generate excerpts here
  const cleanedBody = body.replace(/\s+/g, ' ').trim();

  let autoExcerpt;

  if (cleanedBody.length <= 160) {
    autoExcerpt = cleanedBody;
  } else {
    autoExcerpt = cleanedBody.slice(0, 160) + "...";
  }
   
  const missingFields = [];
  if (!title) missingFields.push("title");
  if (!slug) slug = normalizeString(title);
  if (!slug) missingFields.push("slug");
  if (!body) missingFields.push("body");
  if (missingFields.length > 0) {
    return res.status(400).json({ error: { status: 400, code: "MISSING_FIELDS", message: `Missing required fields: ${missingFields.join(", ")}` } });
  } 
  try {
    const result = await pool.query(`INSERT INTO posts (title, slug, body, category, status, content_type, excerpt, hero_image_url, hero_image_alt) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`, [title, slug, body, category, status, content_type, autoExcerpt, hero_image_url, hero_image_alt]);
  
    return res.status(201).set("Location", `/posts/${slug}`).json({ data: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") {
        return res.status(409).json({ error: { status: 409, code: "SLUG_ALREADY_EXISTS", message: "A post with this title already exists. Try a slightly different title." } });
      }
    return next(err);
  }
});

// TODO: Remove obsolete admin-key authentication code
// after confirming all active routes use session authentication.
// TODO: Regenerate excerpt when updating a post,
// using the same logic as the POST route.
app.put('/admin/posts/:id', requireAdminSession, async (req, res, next) => {
  const urlId = req.params.id;
  let { title, body, category, status, content_type, hero_image_url, hero_image_alt } = req.body;
  const safeCategory = category?.trim() || "Field-notes";
  const fields = [title, body, status];

  hero_image_url = (hero_image_url ?? "").trim() || null;
  hero_image_alt = (hero_image_alt ?? "").trim() || null;
  
  if(status !== "draft" && status !== "published") {
    return res.status(400).json({
      error: {
        status: 400,
        code: "INVALID_STATUS",
        message: "Status must be 'draft' or 'published'"
      }
    });
  }

  if (content_type !== 'lore' && content_type !== 'dev_log') {
    return res.status(400).json({
      error: {
        status: 400,
        code: "INVALID_CONTENT_TYPE",
        message: "Content type must be 'lore' or 'dev_log'"
      }
    });
  }

  if (
    !fields.every(field => typeof(field) === 'string' && field.trim()  !== "")
  ) {
    return res.status(400).json({ error: { status: 400, code: "MISSING_FIELDS", message: "One or more fields missing"} })
  }

  // Auto generate excerpts here
  const cleanedBody = body.replace(/\s+/g, ' ').trim();

  let autoExcerpt;

  if (cleanedBody.length <= 160) {
    autoExcerpt = cleanedBody;
  } else {
    autoExcerpt = cleanedBody.slice(0, 160) + "...";
  }

  try {
    const didUpdate = await pool.query(`UPDATE posts SET title = $1, body = $2, category = $3, hero_image_url = $4, hero_image_alt = $5, status = $6, content_type = $7, excerpt = $8 WHERE id = $9`, [ title, body, safeCategory, hero_image_url, hero_image_alt, status, content_type, autoExcerpt, urlId ]);

    if (didUpdate.rowCount === 1) {
      return res.status(200).json({ data: {message: "Update successful"} });
    }
    if (didUpdate.rowCount === 0) {
      return res.status(404).json({ error: { status: 404, code: "POST_NOT_FOUND", message: "Post could not be found" } });
    }
  } 

  catch (err) {
      return next(err);
  }
});

// app.put('/posts/:slug', checkAdminKey, async (req, res, next) => {
//   const urlSlug = req.params.slug;
//   const { title, body, category, excerpt } = req.body;
//   const fields = [title, body, category, excerpt];

//   if (
//     !fields.every(field => typeof(field) === 'string' && field.trim()  !== "")
//   ) {
//     return res.status(400).json({ error: { status: 400, code: "MISSING_FIELDS", message: "One or more fields missing"} })
//   }

//   try {
//     const didUpdate = await pool.query(`UPDATE posts SET title = $1, body = $3, category = $4, excerpt = $5 WHERE slug = $2`, [ title, urlSlug, body, category, excerpt ]);

//     if (didUpdate.rowCount === 1) {
//       return res.status(200).json({ data: {message: "Post updated successfully"} });
//     }
//     if (didUpdate.rowCount === 0) {
//       return res.status(404).json({ error: { status: 404, code: "POST_NOT_FOUND", message: "Post could not be found" } });
//     }
//   } 
  
//   catch (err) {
//       return next(err);
//   }
// });

// TODO: Validate URL ID as a positive integer before querying PostgreSQL.
app.delete('/admin/posts/:id', requireAdminSession, async (req, res, next) => {
  const urlId = req.params.id;

  try{
    const didRemove = await pool.query(`DELETE FROM posts WHERE id = $1`, [urlId]);

    if (didRemove.rowCount === 1) {
      return res.status(200).json({ data: { message: "Post deleted successfully" } });
     
    } 

    if (didRemove.rowCount === 0) {
      return res.status(404).json({ error: { status: 404, code: "POST_NOT_FOUND", message: "Nothing matched that slug" } });
    }
  } catch (err) {
      return next(err);
  }
});

////////////////////////////////////////////////////////////////////////// For production, we might eventually want to return a generic message for unexpected 500 errors while logging the actual error on the server
app.use((err, req, res, next) => {
  const status = err.status || 500;
  const code = err.code || "INTERNAL_ERROR";
  const message = err.message || "Something went wrong";

  res.status(status).json({ error: { message, code, status }});
});
////////////////////////////////////////////////////////////////////////

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});