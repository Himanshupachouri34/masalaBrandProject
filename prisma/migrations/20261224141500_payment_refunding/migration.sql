-- Single-shot refunds (2.3 follow-up): a payment moves captured -> refunding
-- before the gateway is called, so only one refund request can go through.
ALTER TYPE "PaymentStatus" ADD VALUE 'refunding' AFTER 'captured';
