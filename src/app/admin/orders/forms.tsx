"use client";

import { useActionState } from "react";
import { createTestOrderAction, dispatchOrderAction, refundOrderAction, type ActionState } from "./actions";

const initial: ActionState = { error: null };

export function RefundButton({ orderId, reference }: { orderId: string; reference: string }) {
  const [state, action, pending] = useActionState(refundOrderAction, initial);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`Refund ${reference} in full? (test mode, no real money)`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-md border border-foreground/30 px-4 font-medium disabled:opacity-60"
      >
        {pending ? "Refunding…" : "Refund"}
      </button>
      {state.error ? (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function CreateTestOrderForm({ defaultRupees }: { defaultRupees: number }) {
  const [state, action, pending] = useActionState(createTestOrderAction, initial);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col text-sm">
        Amount (₹)
        <input
          name="amountRupees"
          type="number"
          min="1"
          max="100000"
          step="0.01"
          defaultValue={defaultRupees}
          className="min-h-12 w-32 rounded-md border border-foreground/30 px-3 text-base"
        />
      </label>
      <label className="flex flex-col text-sm">
        Customer email (for the failed-payment reminder)
        <input
          name="customerEmail"
          type="email"
          defaultValue="SAMPLE-test@sample.invalid"
          className="min-h-12 w-72 max-w-full rounded-md border border-foreground/30 px-3 text-base"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-md bg-accent px-4 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create a test order"}
      </button>
      {state.error ? (
        <p role="alert" className="w-full text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function DispatchButton({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(dispatchOrderAction, initial);
  return (
    <form action={action}>
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-md border border-foreground/30 px-4 font-medium disabled:opacity-60"
      >
        {pending ? "Dispatching…" : "Dispatch (mock courier)"}
      </button>
      {state.error ? (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
