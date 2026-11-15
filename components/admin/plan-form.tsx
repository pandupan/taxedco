"use client";

import { useActionState } from "react";
import { savePremiumPlan } from "@/lib/actions/pricing";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PlanForm({
  plan,
}: {
  plan: {
    id: string;
    name: string;
    months: number;
    price: number;
    active: boolean;
  };
}) {
  const [state, action, pending] = useActionState(savePremiumPlan, null);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="planId" value={plan.id} />
      <div className="space-y-2">
        <Label htmlFor={`plan-name-${plan.id}`}>Nama paket</Label>
        <Input
          id={`plan-name-${plan.id}`}
          name="name"
          defaultValue={plan.name}
          minLength={3}
          maxLength={100}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`plan-price-${plan.id}`}>
          Harga {plan.months} bulan (Rp)
        </Label>
        <Input
          id={`plan-price-${plan.id}`}
          name="price"
          type="number"
          min={1}
          max={100000000}
          step={1}
          defaultValue={plan.price}
          required
        />
      </div>
      <div className="flex items-center gap-3">
        <Checkbox
          id={`plan-active-${plan.id}`}
          name="active"
          defaultChecked={plan.active}
        />
        <Label htmlFor={`plan-active-${plan.id}`}>Tawarkan paket ini</Label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FormFeedback state={state} />
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan paket"}
        </Button>
      </div>
    </form>
  );
}
