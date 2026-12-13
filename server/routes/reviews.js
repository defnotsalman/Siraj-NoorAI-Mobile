import express from 'express';
import { supabaseAdmin } from '../supabaseClient.js';

const router = express.Router();
let reviewsCache = { at: 0, data: null };

// Public route to get APPROVED reviews
router.get('/', async (req, res) => {
  if (reviewsCache.data && Date.now() - reviewsCache.at < 60000) {
    return res.json(reviewsCache.data);
  }
  try {
    const { data, error } = await supabaseAdmin
      .from('reviews')
      .select('name, text, rating, created_at')
      .eq('is_approved', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching reviews:", error);
      return res.status(500).json({ error: "Failed to fetch reviews" });
    }

    reviewsCache = { at: Date.now(), data: data || [] };
    res.json(reviewsCache.data);
  } catch (err) {
    console.error("Reviews GET Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Public route to submit a new review (pending approval)
router.post('/', async (req, res) => {
  const { name, email, rating, text } = req.body;

  if (!name || !email || rating === undefined || !text) {
    return res.status(400).json({ error: "All fields are required (name, email, rating, text)" });
  }
  const ratingNum = Number(rating);
  if (typeof name !== 'string' || name.length > 100 ||
      typeof email !== 'string' || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5 ||
      typeof text !== 'string' || text.length > 1000) {
    return res.status(400).json({ error: "Invalid review fields" });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('reviews')
      .insert([
        {
          name,
          email,
          rating: ratingNum,
          text,
          is_approved: false
        }
      ]);

    if (error) {
      console.error("Error submitting review:", error);
      return res.status(500).json({ error: "Failed to submit review" });
    }

    res.status(201).json({ message: "Review submitted successfully and is pending approval." });
  } catch (err) {
    console.error("Reviews POST Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
