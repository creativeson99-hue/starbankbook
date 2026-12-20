"use client";

import { useActionState, useState } from "react";
import { saveProduct, saveRule } from "@/app/actions/catalog";
import { PLACES, PRODUCT_ICONS } from "@/lib/catalog";
import { FormMessage, SubmitButton, inputClass } from "./ui";

type Rule = { id: string; title: string; place: string; stars: number };
type Product = {
  id: string;
  name: string;
  price: number;
  icon: string;
  description: string | null;
  stock: number | null;
};

const small = `${inputClass} min-h-11 text-base`;

export function RuleForm({ rule, submitLabel = "규칙 만들기" }: { rule?: Rule; submitLabel?: string }) {
  const [state, action] = useActionState(saveRule, undefined);
  return (
    <form action={action} className="flex flex-col gap-3" key={rule ? undefined : state?.ok}>
      {rule && <input type="hidden" name="id" value={rule.id} />}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-slate-600">무엇을 하면</span>
        <input
          name="title"
          defaultValue={rule?.title}
          placeholder="예: 영어 단어 쪽지시험 100점"
          maxLength={30}
          required
          className={small}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-slate-600">어디서</span>
          <select name="place" defaultValue={rule?.place ?? "school"} className={small}>
            {PLACES.map((p) => (
              <option key={p.key} value={p.key}>
                {p.icon} {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-slate-600">별 개수</span>
          <input
            name="stars"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            defaultValue={rule?.stars ?? 10}
            required
            className={small}
          />
        </label>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="min-h-11 text-base">{submitLabel}</SubmitButton>
    </form>
  );
}

export function ProductForm({ product, submitLabel = "상품 올리기" }: { product?: Product; submitLabel?: string }) {
  const [state, action] = useActionState(saveProduct, undefined);
  const [icon, setIcon] = useState(product?.icon ?? "gift");
  return (
    <form action={action} className="flex flex-col gap-3" key={product ? undefined : state?.ok}>
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="icon" value={icon} />
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-semibold text-slate-600">아이콘</legend>
        <div className="grid grid-cols-10 gap-1">
          {PRODUCT_ICONS.map((i) => (
            <button
              key={i.key}
              type="button"
              title={i.label}
              aria-label={i.label}
              aria-pressed={icon === i.key}
              onClick={() => setIcon(i.key)}
              className={`flex aspect-square items-center justify-center rounded-lg text-xl ${
                icon === i.key ? "bg-amber-100 ring-2 ring-amber-500" : "bg-slate-50"
              }`}
            >
              {i.emoji}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-slate-600">상품 이름</span>
        <input
          name="name"
          defaultValue={product?.name}
          placeholder="예: 연필 세트"
          maxLength={30}
          required
          className={small}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-slate-600">가격 (별)</span>
          <input
            name="price"
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            defaultValue={product?.price ?? 30}
            required
            className={small}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-slate-600">수량</span>
          <input
            name="stock"
            type="number"
            inputMode="numeric"
            min={0}
            max={999}
            defaultValue={product?.stock ?? ""}
            placeholder="빈칸 = 무제한"
            className={small}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-slate-600">설명 (선택)</span>
        <input
          name="description"
          defaultValue={product?.description ?? ""}
          placeholder="예: 학교 앞 문구점에서 같이 고르기"
          maxLength={100}
          className={small}
        />
      </label>
      <FormMessage state={state} />
      <SubmitButton className="min-h-11 text-base">{submitLabel}</SubmitButton>
    </form>
  );
}
