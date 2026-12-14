import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../prisma";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(100)
});
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

function tokenFor(user: { id: string; role: string }) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");
  return jwt.sign({ role: user.role }, secret, { subject: user.id, expiresIn: "1d" });
}

router.post("/register", asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid registration details", errors: parsed.error.flatten() });
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ message: "Email is already registered" });
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({ data: { name: parsed.data.name, email, passwordHash } });
  return res.status(201).json({ token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));
router.post("/create-admin", asyncHandler(async (req, res) => {
  const setupKey = process.env.ADMIN_SETUP_KEY;

  if (!setupKey || req.headers["x-admin-setup-key"] !== setupKey) {
    return res.status(403).json({ message: "Not authorized" });
  }

  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid registration details" });
  }

  const email = parsed.data.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    return res.status(409).json({ message: "Email is already registered" });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash,
      role: "ADMIN"
    }
  });

  return res.status(201).json({
    message: "Admin account created successfully",
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
}));
router.post("/reset-admin", asyncHandler(async (req, res) => {
  const setupKey = process.env.ADMIN_SETUP_KEY;

  if (!setupKey || req.headers["x-admin-setup-key"] !== setupKey) {
    return res.status(403).json({ message: "Not authorized" });
  }

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid details" });
  }

  const email = parsed.data.email.toLowerCase();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: "ADMIN" },
    create: {
      name: parsed.data.name,
      email,
      passwordHash,
      role: "ADMIN"
    }
  });

  return res.json({
    message: "Admin password reset successfully",
    email: user.email,
    role: user.role
  });
}));
router.post("/login", asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Email and password are required" });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  return res.json({ token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

export default router;
