"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { giftCardQuoteSchema } from "@/lib/validations/gift-card-quote";

// Same brands as gift-cards/data.ts. Replace with the supported-cards API when it exists.
const cardTypes = ["Amazon", "Apple", "Google Play", "Steam", "eBay", "Walmart"].map(
  (brand) => `${brand} Card`,
);

/**
 * "Sell Gift Card" quote panel (Figma 53:5222 dark / 53:5302 light, 408 x 399). Fields are 56px
 * tall with an 8px radius. Light fields are plain white; dark fields add a 1px brand border.
 * Below md it is a card of its own (mobile frame 65:459, 372 x 364, 51px fields on the page
 * colour, solid brand border).
 */
export function GiftCardQuoteForm() {
  const id = useId();
  const [cardType, setCardType] = useState("Apple Card");
  const [amount, setAmount] = useState("100");
  const [errors, setErrors] = useState<{ cardType?: string; amount?: string }>({});
  const amountRef = useRef<HTMLInputElement>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = giftCardQuoteSchema.safeParse({ cardType, amount });
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      setErrors({ cardType: fieldErrors.cardType?.[0], amount: fieldErrors.amount?.[0] });
      if (fieldErrors.amount) amountRef.current?.focus();
      return;
    }
    setErrors({});
    // TODO: request a rate from services/gift-cards.ts once the API exists.
    toast.info("Live quotes are coming soon.");
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-labelledby={`${id}-title`}
      className="service-panel-frame rounded-[29px] px-[22px] pt-[39px] pb-[46px] shadow-[10px_10px_5px_0_rgba(98,164,250,0.05)] max-md:dark:[--service-panel-border:linear-gradient(var(--color-brand),var(--color-brand))] md:rounded-[32px] md:pt-[42px] md:pb-[49px]"
    >
      <h4 id={`${id}-title`} className="text-base leading-[18px] font-semibold md:text-lg">
        Sell Gift Card
      </h4>

      <Label htmlFor={`${id}-type`} className="mt-[18px] block leading-5 text-heading">
        Card Type
      </Label>
      <div className="relative mt-2">
        <Image
          src="/images/landing/how-it-works/gift-card.svg"
          alt=""
          width={24}
          height={24}
          className="pointer-events-none absolute top-4 left-[13px] dark:hidden"
        />
        <Image
          src="/images/landing/how-it-works/gift-card-dark.svg"
          alt=""
          width={24}
          height={24}
          className="pointer-events-none absolute top-4 left-[13px] hidden dark:block"
        />
        <select
          id={`${id}-type`}
          value={cardType}
          onChange={(event) => setCardType(event.target.value)}
          aria-invalid={errors.cardType ? true : undefined}
          aria-describedby={errors.cardType ? `${id}-type-error` : undefined}
          className="h-[51px] w-full appearance-none rounded-lg border border-service-field-line bg-service-select pr-12 pl-[53px] text-base leading-4 text-heading/60 max-md:dark:bg-service-card md:h-14 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          {cardTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-[18px] right-4 size-5 text-cta"
        />
      </div>
      <FieldError id={`${id}-type-error`} message={errors.cardType} />

      <Label htmlFor={`${id}-amount`} className="mt-[11px] block text-heading">
        Card Value
      </Label>
      <Input
        ref={amountRef}
        id={`${id}-amount`}
        inputMode="decimal"
        autoComplete="off"
        placeholder="$0"
        value={amount ? `$${amount}` : ""}
        onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, ""))}
        aria-invalid={errors.amount ? true : undefined}
        aria-describedby={errors.amount ? `${id}-amount-error` : undefined}
        className={cn(
          "mt-2 h-[51px] rounded-lg border-service-field-line bg-service-field px-[9px] font-menu font-semibold text-heading/80 placeholder:text-heading/40 max-md:dark:bg-service-card md:h-14",
        )}
      />
      <FieldError id={`${id}-amount-error`} message={errors.amount} />

      <Button type="submit" className="mt-[39px] h-[51px] w-full rounded-full md:h-14">
        Get Quote
      </Button>
    </form>
  );
}
