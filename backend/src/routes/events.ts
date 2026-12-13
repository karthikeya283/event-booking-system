import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { authenticate, adminOnly } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
const eventSchema = z.object({
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(120),
  venue: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(50),
  startsAt: z.string().datetime(),
  price: z.number().finite().nonnegative(),
  seats: z.number().int().nonnegative()
});

router.use(authenticate);

router.get("/search", asyncHandler(async (req, res) => {
  const { q, category, venue, from, to, minPrice, maxPrice } = req.query;
  const where: any = { startsAt: { gt: new Date() } };
  if (q) where.OR = [{ name: { contains: String(q) } }, { code: { contains: String(q) } }];
  if (category) where.category = { equals: String(category) };
  if (venue) where.venue = { contains: String(venue) };
  if (from || to) where.startsAt = { gt: new Date(), ...(from ? { gte: new Date(String(from)) } : {}), ...(to ? { lte: new Date(String(to)) } : {}) };
  if (minPrice || maxPrice) where.price = { ...(minPrice ? { gte: Number(minPrice) } : {}), ...(maxPrice ? { lte: Number(maxPrice) } : {}) };
  const events = await prisma.event.findMany({ where, orderBy: { startsAt: "asc" } });
  res.json(events);
}));

router.get("/", asyncHandler(async (_req, res) => {
  const events = await prisma.event.findMany({ where: { startsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" } });
  res.json(events);
}));

router.post("/", adminOnly, asyncHandler(async (req, res) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid event details", errors: parsed.error.flatten() });
  try {
    const event = await prisma.event.create({ data: { ...parsed.data, startsAt: new Date(parsed.data.startsAt), code: parsed.data.code.toUpperCase() } });
    res.status(201).json(event);
  } catch (error: any) {
    if (error.code === "P2002") return res.status(409).json({ message: "Event code already exists" });
    throw error;
  }
}));

router.put("/:id", adminOnly, asyncHandler(async (req, res) => {
  const parsed = eventSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid event details", errors: parsed.error.flatten() });
  try {
    const data: any = { ...parsed.data };
    if (data.startsAt) data.startsAt = new Date(data.startsAt);
    if (data.code) data.code = data.code.toUpperCase();
    const event = await prisma.event.update({ where: { id: String(req.params.id) }, data });
    res.json(event);
  } catch (error: any) {
    if (error.code === "P2002") return res.status(409).json({ message: "Event code already exists" });
    if (error.code === "P2025") return res.status(404).json({ message: "Event not found" });
    throw error;
  }
}));

router.delete("/:id", adminOnly, asyncHandler(async (req, res) => {
  try {
    await prisma.event.delete({ where: { id: String(req.params.id) } });
    res.json({ message: "Event deleted" });
  } catch (error: any) {
    if (error.code === "P2025") return res.status(404).json({ message: "Event not found" });
    if (error.code === "P2003") return res.status(409).json({ message: "Event with bookings cannot be deleted" });
    throw error;
  }
}));

router.post("/:id/add-seats", adminOnly, asyncHandler(async (req, res) => {
  const seats = z.number().int().positive().safeParse(req.body.seats);
  if (!seats.success) return res.status(400).json({ message: "Seats must be a positive whole number" });
  try {
    const event = await prisma.event.update({ where: { id: String(req.params.id) }, data: { seats: { increment: seats.data } } });
    res.json(event);
  } catch (error: any) {
    if (error.code === "P2025") return res.status(404).json({ message: "Event not found" });
    throw error;
  }
}));

router.post("/:id/book", asyncHandler(async (req, res) => {
  const tickets = z.number().int().positive().safeParse(req.body.tickets);
  if (!tickets.success) return res.status(400).json({ message: "Tickets must be a positive whole number" });
  const booking = await prisma.$transaction(async tx => {
    const event = await tx.event.findUnique({ where: { id: String(req.params.id) } });
    if (!event) throw Object.assign(new Error("Event not found"), { status: 404 });
    if (event.startsAt <= new Date()) throw Object.assign(new Error("Past events cannot be booked"), { status: 400 });
    if (event.seats < tickets.data) throw Object.assign(new Error("Not enough seats available"), { status: 409 });
    const updated = await tx.event.updateMany({ where: { id: event.id, seats: { gte: tickets.data } }, data: { seats: { decrement: tickets.data } } });
    if (updated.count !== 1) throw Object.assign(new Error("Not enough seats available"), { status: 409 });
    return tx.booking.create({ data: { userId: req.user!.id, eventId: event.id, tickets: tickets.data, totalPrice: event.price * tickets.data } });
  });
  res.status(201).json(booking);
}));

export default router;
