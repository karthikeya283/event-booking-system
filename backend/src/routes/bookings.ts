import { Router } from "express";
import { prisma } from "../prisma";
import { authenticate } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
router.use(authenticate);

router.get("/me", asyncHandler(async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.user!.id },
    include: { event: true },
    orderBy: { bookedAt: "desc" }
  });
  res.json(bookings);
}));

router.post("/:id/cancel", asyncHandler(async (req, res) => {
  const result = await prisma.$transaction(async tx => {
    const booking = await tx.booking.findUnique({ where: { id: String(req.params.id) }, include: { event: true } });
    if (!booking) throw Object.assign(new Error("Booking not found"), { status: 404 });
    if (booking.userId !== req.user!.id) throw Object.assign(new Error("You cannot cancel another user's booking"), { status: 403 });
    if (booking.status === "CANCELLED") throw Object.assign(new Error("Booking is already cancelled"), { status: 409 });
    if (booking.event.startsAt <= new Date()) throw Object.assign(new Error("Booking cannot be cancelled after the event starts"), { status: 400 });
    const changed = await tx.booking.updateMany({ where: { id: booking.id, status: "CONFIRMED" }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    if (changed.count !== 1) throw Object.assign(new Error("Booking is already cancelled"), { status: 409 });
    await tx.event.update({ where: { id: booking.eventId }, data: { seats: { increment: booking.tickets } } });
    return tx.booking.findUnique({ where: { id: booking.id }, include: { event: true } });
  });
  res.json(result);
}));

export default router;
